import mongoose from "mongoose";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const User = mongoose.model(
  "User",
  new mongoose.Schema({
    username: { type: String, unique: true },
    role: { type: String, enum: ["Donor", "Volunteer"] },
    salt: String,
    passwordHash: Buffer,
    sessionHash: String,
    expires: Date,
  }),
);
const digest = (value) => createHash("sha256").update(value).digest("hex");

export function accounts(app) {
  let reset = 0,
    attempts = 0;
  app.post("/api/auth/:mode", async (req, res) => {
    if (Date.now() > reset) {
      attempts = 0;
      reset = Date.now() + 60000;
    }
    if (++attempts > 40)
      return res.status(429).json({ error: "Try again in a minute." });
    const { name, password, role } = req.body || {};
    if (
      typeof name !== "string" ||
      !/^[a-z0-9_-]{3,32}$/i.test(name) ||
      typeof password !== "string" ||
      password.length < 10 ||
      password.length > 128 ||
      !["Donor", "Volunteer"].includes(role)
    )
      return res
        .status(400)
        .json({
          error:
            "Use a 3–32 character username and a password of 10–128 characters.",
        });
    const username = name.toLowerCase();
    let user;
    if (req.params.mode === "register") {
      const salt = randomBytes(16).toString("hex");
      try {
        user = await User.create({
          username,
          role,
          salt,
          passwordHash: await derive(password, salt, 64),
        });
      } catch (e) {
        if (e.code === 11000)
          return res
            .status(409)
            .json({ error: "Username taken. Sign in or choose another." });
        throw e;
      }
    } else if (req.params.mode === "login") {
      user = await User.findOne({ username });
      if (
        !user ||
        user.role !== role ||
        !timingSafeEqual(
          user.passwordHash,
          await derive(password, user.salt, 64),
        )
      )
        return res
          .status(401)
          .json({ error: "Check your username, password and role." });
    } else return res.sendStatus(404);
    const session = randomBytes(32).toString("hex");
    user.sessionHash = digest(session);
    user.expires = new Date(Date.now() + 86400000);
    await user.save();
    res.json({ session, role: user.role, name: username });
  });
  app.use("/api", async (req, res, next) => {
    const session = req.get("X-Session");
    const user =
      session &&
      (await User.findOne({
        sessionHash: digest(session),
        expires: { $gt: new Date() },
      }));
    if (!user) return res.status(401).json({ error: "Please sign in again." });
    req.user = user;
    next();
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
