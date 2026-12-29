import { makeCode } from "./brevo.js";
import express from "express";
import mongoose from "mongoose";
import { accounts, allow } from "./auth.js";
import { draft } from "./gemini.js";

const Donation = mongoose.model(
  "Donation",
  new mongoose.Schema(
    {
      title: { type: String, required: true, maxlength: 70 },
      description: { type: String, maxlength: 240 },
      location: { type: String, required: true, maxlength: 100 },
      portions: { type: Number, min: 1, max: 1000, required: true },
      deadline: { type: Date, required: true, index: true },
      status: {
        type: String,
        enum: ["Available", "Reserved", "Collected"],
        default: "Available",
      },
      owner: String,
      pickup: String,
      tries: Number,
      volunteer: {
        fullName: String,
        phone: String,
        city: String,
        kind: String,
        organization: String,
      },
      claim: { type: String, select: false },
    },
    { versionKey: false },
  ),
);

const fail = (res, code, error) => res.status(code).json({ error });

export function createApp(deliver) {
  const app = express();
  app.use(express.json({ limit: "8kb" }));
  app.use(express.static("dist"));
  accounts(app, deliver);
  app.get("/api/donations", async (req, res) => {
    const records = await Donation.find({
      ...(req.user.role === "Donor" ? { owner: req.user.id } : {}),
      deadline: { $gt: new Date() },
    })
      .sort({ deadline: 1 })
      .limit(200)
      .select("+claim")
      .lean();
    const items = records.map(
      ({ claim, owner, pickup, tries, volunteer, ...item }) => ({
        ...(owner === req.user.id && claim ? { pickup, volunteer } : {}),
        ...item,
        mine: claim === req.user.id,
      }),
    );
    res.json({ items, ai: Boolean(process.env.GEMINI_API_KEY) });
  });
  app.post("/api/donations", allow("Donor"), async (req, res) => {
    const {
      title,
      description = "",
      location,
      portions,
      deadline,
    } = req.body || {};
    if (
      ![title, description, location, deadline].every(
        (v) => typeof v === "string",
      ) ||
      !Number.isInteger(portions) ||
      !(Date.parse(deadline) > Date.now())
    ) {
      return fail(res, 400, "Enter whole portions and a future pickup time.");
    }
    const item = await Donation.create({
      owner: req.user.id,
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      portions,
      deadline,
    });
    res.status(201).json(item);
  });
  app.post(
    "/api/donations/:id/:action",
    allow("Volunteer"),
    async (req, res) => {
      const { id, action } = req.params;
      if (
        !mongoose.isObjectIdOrHexString(id) ||
        !["reserve", "release", "collect"].includes(action)
      )
        return fail(res, 400, "Invalid listing or action.");
      const filter = { _id: id, deadline: { $gt: new Date() } };

      let update;
      if (action === "reserve") {
        filter.status = "Available";
        const { fullName, phone, city, kind, organization } = req.user;
        update = {
          status: "Reserved",
          claim: req.user.id,
          pickup: makeCode(),
          tries: 0,
          volunteer: { fullName, phone, city, kind, organization },
        };
      } else {
        filter.status = "Reserved";
        filter.claim = req.user.id;
        if (action === "collect") {
          const code = req.body?.code;
          if (typeof code !== "string" || !/^\d{6}$/.test(code))
            return fail(res, 400, "Enter the six-digit pickup code.");
          filter.tries = { $lt: 5 };
          const wrong = await Donation.findOneAndUpdate(
            { ...filter, pickup: { $ne: code } },
            { $inc: { tries: 1 } },
            { returnDocument: "after" },
          );
          if (wrong)
            return fail(
              res,
              400,
              wrong.tries >= 5
                ? "Too many attempts. Release and reserve again."
                : "Incorrect pickup code.",
            );
          filter.pickup = code;
        }
        update = {
          $set: { status: action === "collect" ? "Collected" : "Available" },
          $unset: { claim: 1, pickup: 1, tries: 1, volunteer: 1 },
        };
      }
      // The state check and change happen in one database operation.
      const item = await Donation.findOneAndUpdate(filter, update, {
        returnDocument: "after",
      });
      if (!item)
        return fail(
          res,
          409,
          "Listing expired, changed or reserved by another volunteer.",
        );
      res.json({ item: { status: item.status } });
    },
  );
  let windowStart = 0,
    count = 0;
  app.post("/api/draft", allow("Donor"), async (req, res) => {
    const notes = req.body?.notes;
    if (typeof notes !== "string" || !notes.trim() || notes.length > 500)
      return fail(res, 400, "Enter up to 500 characters.");
    if (!process.env.GEMINI_API_KEY)
      return fail(res, 503, "AI is not configured.");
    if (Date.now() - windowStart > 60000) {
      windowStart = Date.now();
      count = 0;
    }
    if (++count > 6)
      return fail(res, 429, "Draft limit reached. Try in a minute.");
    try {
      res.json(await draft(notes));
    } catch {
      fail(
        res,
        502,
        "Gemini could not draft this listing. Enter details manually.",
      );
    }
  });
  app.use((err, req, res, next) => {
    if (err.name === "ValidationError" || err.status === 400)
      return fail(
        res,
        400,
        "Check the food, pickup point and portions (1–1000).",
      );
    if (err.status === 413) return fail(res, 413, "Request too large.");
    fail(res, 500, "Database unavailable. Try again shortly.");
  });
  return app;
}
