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
  const server = createApp().listen(0, "127.0.0.1");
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
  const auth = async (name, role, mode = "register") =>
    fetch(url.replace("/donations", "/auth/" + mode), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, role, password: "example-password" }),
    });
  assert.equal((await post("")).status, 401);
  const donor = (await (await auth("kitchen", "Donor")).json()).session;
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
  const item = await (await post("", data)).json();
  const path = "/" + item._id + "/";
  assert.equal((await post(path + "reserve")).status, 403);
  session = volunteer;
  const race = await Promise.all([
    post(path + "reserve"),
    post(path + "reserve"),
  ]);
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  const token = volunteer;
  assert.equal((await post(path + "collect", {}, other)).status, 409);
  assert.equal((await post(path + "release", {}, token)).status, 200);
  const second = await (await post(path + "reserve")).json();
  assert.equal((await post(path + "collect", {}, volunteer)).status, 200);
  const board = await (
    await fetch(url, { headers: { "X-Session": volunteer } })
  ).json();
  assert.equal(board.items[0].status, "Collected");
  assert.equal(board.items[0].claim, undefined);
});
