import { sendCode, makeCode } from "./brevo.js";
import mongoose from "mongoose";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
export const User = mongoose.model(
  "User",
  new mongoose.Schema({
    username: { type: String, unique: true },
    role: { type: String, enum: ["Donor", "Volunteer"] },
    fullName: String,
    phone: String,
    city: String,
    kind: String,
    organization: String,
    verified: Boolean,
    salt: String,
    passwordHash: Buffer,
    sessionHash: String,
    expires: Date,
  }),
);
const digest = (value) => createHash("sha256").update(value).digest("hex");

export function accounts(app, deliver = sendCode) {
  const pending = new Map(),
    cooldown = new Map();
  let reset = 0,
    attempts = 0;
  app.post("/api/auth/:mode", async (req, res) => {
    if (Date.now() > reset) {
      attempts = 0;
      reset = Date.now() + 60000;
    }
    if (++attempts > 40)
      return res.status(429).json({ error: "Try again in a minute." });

    const fail = (status, error) => res.status(status).json({ error });
    const { mode } = req.params;
    const {
      email,
      password,
      role,
      fullName,
      phone,
      city,
      kind,
      organization,
      code,
      challenge,
    } = req.body || {};
    const now = Date.now();
    for (const [key, value] of pending)
      if (value.expires <= now) pending.delete(key);
    for (const [key, value] of cooldown) if (value <= now) cooldown.delete(key);
    let user;
    if (mode === "verify") {
      const entry = pending.get(challenge);
      if (!entry) return fail(400, "Code expired. Request another code.");
      if (typeof code !== "string" || code !== entry.code) {
        if (--entry.left <= 0) pending.delete(challenge);
        return fail(400, "Incorrect code. " + entry.left + " attempts left.");
      }
      pending.delete(challenge);
      try {
        user = await User.create(entry.profile);
      } catch (e) {
        if (e.code === 11000)
          return fail(409, "Account already exists. Sign in.");
        throw e;
      }
    } else {
      if (
        typeof email !== "string" ||
        email.length > 254 ||
        !/^\S+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== "string" ||
        password.length < 10 ||
        password.length > 128 ||
        !["Donor", "Volunteer"].includes(role)
      )
        return fail(400, "Check email, role and password length (10–128).");
      const username = email.trim().toLowerCase();
      if (mode === "register") {
        const kinds =
          role === "Donor"
            ? ["Individual", "Restaurant", "Hotel"]
            : ["Individual", "NGO"];
        const valid = (v) =>
          typeof v === "string" && v.trim().length >= 2 && v.length <= 80;
        if (
          !valid(fullName) ||
          !valid(city) ||
          typeof phone !== "string" ||
          !/^\+?[0-9]{8,15}$/.test(phone) ||
          !kinds.includes(kind) ||
          (kind === "NGO" && !valid(organization))
        )
          return fail(
            400,
            "Check your name, city, phone (8–15 digits) and affiliation.",
          );
        if (cooldown.has(username))
          return fail(429, "Wait 60 seconds before requesting a new code.");
        cooldown.set(username, now + 60000);
        if (await User.exists({ username }))
          return fail(409, "Account already exists. Sign in.");
        const salt = randomBytes(16).toString("hex");
        const profile = {
          username,
          role,
          fullName: fullName.trim(),
          phone,
          city: city.trim(),
          kind,
          organization: kind === "NGO" ? organization.trim() : "",
          verified: true,
          salt,
          passwordHash: await derive(password, salt, 64),
        };
        const otp = makeCode();
        try {
          await deliver(username, otp);
        } catch {
          cooldown.delete(username);
          return fail(
            503,
            "Email delivery unavailable. Check Brevo settings or try later.",
          );
        }
        for (const [key, value] of pending)
          if (value.profile.username === username) pending.delete(key);
        const id = randomBytes(24).toString("hex");
        pending.set(id, {
          profile,
          code: otp,
          left: 5,
          expires: Date.now() + 600000,
        });
        return res.status(202).json({ challenge: id });
      }
      if (mode !== "login") return fail(404, "Unknown action.");
      user = await User.findOne({ username, verified: true, role });
      if (
        !user ||
        !timingSafeEqual(
          user.passwordHash,
          await derive(password, user.salt, 64),
        )
      )
        return fail(401, "Check email, password and role.");
    }
    const session = randomBytes(32).toString("hex");
    user.sessionHash = digest(session);
    user.expires = new Date(Date.now() + 86400000);
    await user.save();
    res.json({ session, role: user.role, name: user.fullName });
  });
  app.use("/api", async (req, res, next) => {
    const session = req.get("X-Session");
    const user =
      session &&
      (await User.findOne({
        sessionHash: digest(session),
        verified: true,
        expires: { $gt: new Date() },
      }));
    if (!user) return res.status(401).json({ error: "Please sign in again." });
    req.user = user;
    next();
  });
  app.post("/api/profile", async (req, res) => {
    const { fullName, phone, city, kind, organization } = req.body || {};
    const valid = (value) =>
      typeof value === "string" &&
      value.trim().length >= 2 &&
      value.length <= 80;
    const options =
      req.user.role === "Donor"
        ? ["Individual", "Restaurant", "Hotel"]
        : ["Individual", "NGO"];
    if (
      !valid(fullName) ||
      !valid(city) ||
      typeof phone !== "string" ||
      !/^\+?[0-9]{8,15}$/.test(phone) ||
      !options.includes(kind) ||
      (kind === "NGO" && !valid(organization))
    )
      return res
        .status(400)
        .json({ error: "Check your name, city, phone and affiliation." });
    const details = {
      fullName: fullName.trim(),
      phone,
      city: city.trim(),
      kind,
      organization: kind === "NGO" ? organization.trim() : "",
    };
    await User.updateOne({ _id: req.user.id }, { $set: details });
    res.json(details);
  });
  app.post("/api/logout", async (req, res) => {
    await User.updateOne(
      { _id: req.user.id, sessionHash: req.user.sessionHash },
      { $unset: { sessionHash: 1 } },
    );
    res.json({ ok: true });
  });
}

export const allow = (role) => (req, res, next) =>
  req.user.role === role
    ? next()
    : res.status(403).json({ error: "Action not permitted for your role." });
