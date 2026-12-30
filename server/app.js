import sharp from "sharp";
import { makeCode, sendUpdate } from "./brevo.js";
import express from "express";
import mongoose from "mongoose";
import { accounts, allow, User } from "./auth.js";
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
      photo: { type: Buffer, select: false },
      hasPhoto: Boolean,
      photos: { type: [Buffer], select: false, default: undefined },
      photoCount: Number,
      photoVersion: Number,
      owner: String,
      diet: { type: String, enum: ["Veg", "Non-Veg", "Unspecified"] },
      collectedAt: Date,
      collector: String,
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

export function createApp(notify = sendUpdate) {
  const app = express();
  app.post(
    ["/api/donations", "/api/donations/:id/edit"],
    express.json({ limit: "4mb" }),
  );
  app.use(express.json({ limit: "8kb" }));
  app.use(express.static("dist"));
  accounts(app);
  app.get("/api/donations", async (req, res) => {
    const donor = req.user.role === "Donor";
    const now = new Date();
    const personal = donor
      ? { owner: req.user.id }
      : { collector: req.user.id };
    const active = await Donation.find({
      ...(donor ? personal : {}),
      status: { $ne: "Collected" },
      deadline: { $gt: now },
    })
      .sort({ deadline: 1 })
      .limit(200)
      .select("+claim")
      .lean();
    const past = await Donation.find({
      $or: [
        { ...personal, status: "Collected" },
        {
          ...(donor ? personal : { claim: req.user.id }),
          deadline: { $lte: now },
          status: { $ne: "Collected" },
        },
      ],
    })
      .select(
        "title location diet description portions deadline collectedAt status",
      )
      .lean();
    for (const item of past)
      if (item.status !== "Collected") item.status = "Expired";
    past.sort(
      (a, b) => (b.collectedAt || b.deadline) - (a.collectedAt || a.deadline),
    );
    const records = [...active, ...past];
    const items = records.map(
      ({ claim, owner, collector, pickup, tries, volunteer, ...item }) => ({
        ...(owner === req.user.id && claim ? { pickup, volunteer } : {}),
        ...item,
        mine: claim === req.user.id,
      }),
    );
    const { fullName, city, phone, kind, organization, username } = req.user;
    res.json({
      items,
      profile: { fullName, city, phone, kind, organization, email: username },
      ai: Boolean(process.env.GEMINI_API_KEY),
    });
  });
  app.get("/api/donations/:id/photo", async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id))
      return fail(res, 400, "Invalid ID.");
    const record = await Donation.findOne({
      _id: req.params.id,
      status: { $ne: "Collected" },
      deadline: { $gt: new Date() },
      ...(req.user.role === "Donor" ? { owner: req.user.id } : {}),
    }).select("+photo +photos");
    const index = Number(req.query.index ?? 0);
    const image = Number.isInteger(index) && index >= 0
      ? record?.photos?.[index] ?? (index === 0 && record?.photo)
      : null;
    if (!image) return fail(res, 404, "Photo unavailable.");
    res
      .set("Cache-Control", "private, no-store")
      .type("image/jpeg")
      .send(image);
  });
  function editable(req) {
    return {
      _id: req.params.id,
      owner: req.user.id,
      status: "Available",
      deadline: { $gt: new Date() },
    };
  }
  app.post("/api/donations/:id/delete", allow("Donor"), async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id))
      return fail(res, 400, "Invalid ID.");
    const result = await Donation.deleteOne(editable(req));
    if (!result.deletedCount)
      return fail(res, 409, "Only your available listings can be deleted.");
    res.json({ ok: true });
  });
  app.post(
    ["/api/donations", "/api/donations/:id/edit"],
    allow("Donor"),
    async (req, res) => {
      const {
        title,
        description = "",
        diet = "Unspecified",
        location,
        portions,
        deadline,
      } = req.body || {};
      if (
        !["Veg", "Non-Veg", "Unspecified"].includes(diet) ||
        ![title, description, location, deadline].every(
          (v) => typeof v === "string",
        ) ||
        !Number.isInteger(portions) ||
        !(Date.parse(deadline) > Date.now())
      ) {
        return fail(res, 400, "Enter whole portions and a future pickup time.");
      }
      const inputs = req.body.photos ?? (req.body.photo !== undefined
        ? [req.body.photo] : req.body.removePhoto ? [] : undefined);
      if (inputs !== undefined && (!Array.isArray(inputs) || inputs.length > 4))
        return fail(res, 400, "Choose up to four photos.");
      if (req.params.id && !mongoose.isObjectIdOrHexString(req.params.id))
        return fail(res, 400, "Invalid ID.");
      const photos = [];
      let existing;
      for (const value of inputs || []) {
        if (Number.isInteger(value) && req.params.id) {
          existing ??= await Donation.findOne(editable(req)).select("+photo +photos");
          const saved = existing?.photos?.[value] ?? (value === 0 && existing?.photo);
          if (!saved) return fail(res, 409, "Photos changed. Reopen the listing.");
          photos.push(saved);
          continue;
        }
        if (
          typeof value !== "string" ||
          !value.startsWith("data:image/jpeg;base64,")
        )
          return fail(res, 400, "Expected a JPEG photo.");
        try {
          const source = sharp(Buffer.from(value.split(",")[1], "base64"), {
            limitInputPixels: 2000000,
          });
          if ((await source.metadata()).format !== "jpeg") throw Error();
          const photo = await source
            .resize(800, 800, { fit: "inside", withoutEnlargement: true })
            .jpeg({ quality: 80 })
            .toBuffer();
          photos.push(photo);
        } catch {
          return fail(res, 400, "Invalid photo. Choose another image.");
        }
      }
      const values = {
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        portions,
        deadline,
        diet,
      };
      if (inputs !== undefined) {
        values.photos = photos;
        values.photoCount = photos.length;
        values.hasPhoto = photos.length > 0;
        values.photoVersion = Date.now();
      }
      if (req.params.id) {
        const update = { $set: values };
        if (inputs !== undefined) update.$unset = { photo: 1 };
        const edited = await Donation.findOneAndUpdate(editable(req), update, {
          runValidators: true,
          returnDocument: "after",
        });
        if (!edited)
          return fail(res, 409, "Only your available listings can be edited.");
        return res.json(edited);
      }
      const item = await Donation.create({ ...values, owner: req.user.id });
      const result = item.toObject();
      delete result.photos;
      res.status(201).json(result);
    },
  );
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
          $set:
            action === "collect"
              ? {
                  status: "Collected",
                  collector: req.user.id,
                  collectedAt: new Date(),
                }
              : { status: "Available" },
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
      if (action !== "release") {
        try {
          const donor = await User.findById(item.owner).select(
            "username verified",
          );
          const recipients = req.user.verified ? [req.user.username] : [];
          if (donor?.verified) recipients.push(donor.username);
          await Promise.all(recipients.map((email) => notify(email, item)));
        } catch {
          console.warn("Pickup saved but email notification failed.");
        }
      }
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
    } catch (error) {
      const status = error.status;
      if (status === 429) return fail(res, 429, "Gemini usage limit reached. Try again later.");
      if ([400, 403, 404].includes(status))
        return fail(res, 502, "Gemini rejected the request. Check the server key and model.");
      if (error.name === "TimeoutError") return fail(res, 504, "Gemini timed out. Try again.");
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
