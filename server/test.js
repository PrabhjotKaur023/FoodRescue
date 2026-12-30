import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { createApp } from "./app.js";
import { draft } from "./gemini.js";

test("Gemini response is restricted to editable fields", async () => {
  const fake = async () =>
    Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                text: '{"title":"Bread","description":"Wrapped","portions":-1,"status":"Collected"}',
              },
            ],
          },
        },
      ],
    });
  assert.deepEqual(await draft("Bread", fake), {
    title: "Bread",
    description: "Wrapped",
    portions: "",
  });
  await assert.rejects(draft("Bread", async () => Response.json({})));
});

test("MongoDB pickup lifecycle", async (t) => {
  const dbName = "rescue_test_" + randomUUID();
  await mongoose.connect(process.env.TEST_URI || "mongodb://127.0.0.1:27017", {
    dbName,
    serverSelectionTimeoutMS: 4000,
  });
  const notices = [];
  const server = createApp(
    async (email, item) => notices.push([email, item.status]),
  ).listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    if (mongoose.connection.name === dbName)
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/api/donations";
  let session = "";
  const post = (path, body = {}, token = session) =>
    fetch(url + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Session": token },
      body: JSON.stringify(body),
    });
  const request = (mode, body) =>
    fetch(url.replace("/donations", "/auth/" + mode), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const auth = async (name, role, mode = "register") => {
    const email = name + "@example.com";
    const fields = {
      email,
      role,
      fullName: name,
      phone: "9876543210",
      city: "Mohali",
      kind: role === "Donor" ? "Hotel" : "NGO",
      organization: "Example",
      password: "example-password",
    };
    const response = await request(mode, fields);
    return response;
  };
  assert.equal((await post("")).status, 401);
  const donor = (await (await auth("kitchen", "Donor")).json()).session;
  assert.ok(donor);
  assert.equal((await auth("kitchen", "Donor")).status, 409);
  const volunteer = (await (await auth("helper", "Volunteer")).json()).session;
  const other = (await (await auth("helper2", "Volunteer")).json()).session;
  assert.equal((await auth("kitchen", "Volunteer", "login")).status, 401);
  assert.equal((await post("", {}, volunteer)).status, 403);
  assert.equal(
    (await post("/../draft", { notes: "bread" }, volunteer)).status,
    403,
  );
  session = donor;
  const data = {
    title: "Bread",
    location: "Library",
    portions: 4,
    deadline: new Date(Date.now() + 60000),
  };
  assert.equal(
    (await post("", { ...data, deadline: "2000-01-01" })).status,
    400,
  );
  assert.equal((await post("", { ...data, portions: 0 })).status, 400);
  assert.equal(
    (await post("", { ...data, photo: "data:image/jpeg;base64,broken" }))
      .status,
    400,
  );
  const photo =
    "data:image/jpeg;base64," +
    readFileSync("public/meal.jpg").toString("base64");
  const item = await (await post("", { ...data, photo })).json();
  assert.equal(item.hasPhoto, true);
  assert.equal(item.photo, undefined);
  const image = await fetch(url + "/" + item._id + "/photo", {
    headers: { "X-Session": volunteer },
  });
  assert.equal(image.headers.get("content-type"), "image/jpeg");
  assert.ok((await image.arrayBuffer()).byteLength > 500);
  assert.equal((await fetch(url + "/" + item._id + "/photo")).status, 401);
  const path = "/" + item._id + "/";
  const stranger = (await (await auth("bakery", "Donor")).json()).session;
  assert.equal((await post(path + "delete", {}, stranger)).status, 409);
  assert.equal((await post(path + "edit", data, stranger)).status, 409);
  assert.equal((await post(path + "edit", data, volunteer)).status, 403);
  assert.equal((await post("", { ...data, photos: Array(5).fill(0) })).status, 400);
  const multi = await (await post(path + "edit", { ...data, photos: [0, photo] })).json();
  assert.equal(multi.photoCount, 2);
  assert.equal(multi.photos, undefined);
  const second = await fetch(url + path + "photo?index=1", {headers: {"X-Session": volunteer}});
  assert.equal(second.status, 200);
  const single = await (await post(path + "edit", { ...data, photos: [1] })).json();
  assert.equal(single.photoCount, 1);
  const updated = await (
    await post(path + "edit", { ...data, diet: "Veg", portions: 7 })
  ).json();
  assert.equal(updated.portions, 7);
  assert.equal(updated.hasPhoto, true);
  assert.equal(updated.diet, "Veg");
  const disposable = await (await post("", data)).json();
  assert.equal((await post("/" + disposable._id + "/delete")).status, 200);
  const profile = await post(
    "/../profile",
    {
      fullName: "Helper One",
      phone: "9999999999",
      kind: "NGO",
      organization: "Example",
      role: "Donor",
      city: "Delhi",
    },
    volunteer,
  );
  assert.equal((await profile.json()).city, "Delhi");

  assert.equal((await post(path + "reserve")).status, 403);
  session = volunteer;
  const race = await Promise.all([
    post(path + "reserve"),
    post(path + "reserve"),
  ]);
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await post(path + "delete", {}, donor)).status, 409);
  assert.equal((await post(path + "edit", data, donor)).status, 409);
  const token = volunteer;
  assert.equal(
    (await post(path + "collect", { code: "111111" }, other)).status,
    409,
  );
  assert.equal((await post(path + "release", {}, token)).status, 200);
  await post(path + "reserve");
  const get = async (token) =>
    (await (await fetch(url, { headers: { "X-Session": token } })).json())
      .items[0];
  const reserved = await get(donor);
  assert.equal(reserved.volunteer.organization, "Example");
  assert.match(reserved.pickup, /^[0-9]{6}$/);
  assert.equal((await get(other)).volunteer, undefined);
  assert.equal((await get(volunteer)).pickup, undefined);
  assert.equal((await post(path + "collect", { code: "000000" })).status, 400);
  assert.equal(
    (await post(path + "collect", { code: reserved.pickup }, volunteer)).status,
    200,
  );
  const board = await (
    await fetch(url, { headers: { "X-Session": volunteer } })
  ).json();
  assert.equal(board.items[0].status, "Collected");
  assert.equal(board.items[0].claim, undefined);
  assert.equal(board.items[0].portions, 7);
  assert.ok(board.items[0].collectedAt);
  assert.equal(await get(other), undefined);
  await mongoose
    .model("Donation")
    .updateOne({ _id: item._id }, { deadline: new Date(0) });
  assert.equal((await get(volunteer)).status, "Collected");
  assert.equal((await get(donor)).status, "Collected");
  assert.deepEqual(notices, []);
  const change = (currentPassword, newPassword, token = donor) =>
    fetch(url.replace("/donations", "/profile/password"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Session": token },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  const old = "example-password";
  const next = "replacement-password";
  assert.equal((await change(old, next, "")).status, 401);
  assert.equal((await change("wrong-password", next)).status, 400);
  assert.equal((await change(old, old)).status, 400);
  assert.equal((await change(old, "short")).status, 400);
  const changed = await change(old, next);
  assert.equal(changed.status, 200);
  const fresh = (await changed.json()).session;
  assert.ok(fresh && fresh !== donor);
  assert.equal((await change(next, old)).status, 401);
  assert.ok(await get(fresh));
  assert.equal((await auth("kitchen", "Donor", "login")).status, 401);
  assert.equal((await request("login", {
    email: "kitchen@example.com", role: "Donor", password: next,
  })).status, 200);
});
