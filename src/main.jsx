import { Account, Impact, timeLeft, localTime } from "./Account.jsx";
import { PhotoPicker, FoodPhoto } from "./Photo.jsx";
import Garden from "./Garden.jsx";
import Landing from "./Landing.jsx";
import Paper from "./Paper.jsx";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

async function api(path, body) {
  const response = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Session": sessionStorage.session || "",
          },
          body: JSON.stringify(body),
        }
      : { headers: { "X-Session": sessionStorage.session || "" } },
  ).catch(() => {
    throw Error(
      "Cannot reach Food Rescue. Check the server connection and try again.",
    );
  });
  if (response.status === 401 && !path.startsWith("auth/")) {
    sessionStorage.removeItem("session");
    sessionStorage.removeItem("profile");
    location.reload();
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw Error(response.status === 404
      ? "The API route is missing. Check the deployment settings."
      : "The server returned an unexpected response. Please try again.");
  }
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}

function Form({ close, refresh, ai, listing }) {
  const [removePhoto, remove] = useState(false);
  const [photo, setPhoto] = useState("");
  const [fields, set] = useState({
    title: listing?.title || "",
    description: listing?.description || "",
    portions: listing?.portions || "",
  });
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const bind = (name) => ({
    value: fields[name],
    onChange: (e) => set({ ...fields, [name]: e.target.value }),
  });
  async function run(task) {
    wait(true);
    say("");
    try {
      await task();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      await api(listing ? "donations/" + listing._id + "/edit" : "donations", {
        diet: data.diet,
        removePhoto,
        ...fields,
        ...(photo ? { photo } : {}),
        portions: Number(fields.portions),
        location: data.location,
        deadline: new Date(data.deadline).toISOString(),
      });
      close();
      refresh();
    });
  }
  return (
    <form onSubmit={submit}>
      <div className="row">
        <h2>{listing ? "Edit donation" : "Share surplus food"}</h2>
        <button type="button" className="light" onClick={close}>
          Cancel
        </button>
      </div>
      <fieldset disabled={busy}>
        {listing?.hasPhoto && !photo && (
          <>
            {!removePhoto && <FoodPhoto item={listing} />}
            <button
              type="button"
              className="light"
              onClick={() => remove(!removePhoto)}
            >
              {removePhoto ? "Keep current photo" : "Remove current photo"}
            </button>
          </>
        )}
        <PhotoPicker photo={photo} setPhoto={setPhoto} run={run} />
        {!ai && <p>✦ Gemini drafting is offline. Enter details below.</p>}
        {ai && (
          <details>
            <summary>✦ Draft with Gemini</summary>
            <p>
              Only enter food details. Notes go to Google. Review the draft
              before posting.
            </p>
            <textarea
              aria-label="Notes for Gemini"
              id="notes"
              maxLength="500"
              placeholder="20 sealed vegetable sandwiches"
            />
            <button
              type="button"
              onClick={() =>
                run(async () => {
                  set(
                    await api("draft", {
                      notes: document.getElementById("notes").value,
                    }),
                  );
                  say("Review the suggested details before publishing.");
                })
              }
            >
              Generate draft
            </button>
          </details>
        )}
        <label>
          Food name
          <input required maxLength="70" {...bind("title")} />
        </label>
        <label>
          Food type
          <select name="diet" required defaultValue={listing?.diet || ""}>
            <option value="" disabled>
              Choose food type
            </option>
            <option>Veg</option>
            <option>Non-Veg</option>
            <option>Unspecified</option>
          </select>
        </label>
        <label>
          Portions
          <input
            required
            type="number"
            min="1"
            max="1000"
            {...bind("portions")}
          />
        </label>
        <label>
          Public pickup point and city
          <input
            required
            name="location"
            defaultValue={listing?.location}
            maxLength="100"
            placeholder="Community centre, Sector 17, Chandigarh"
          />
        </label>
        <label>
          Collect before (local time)
          <input
            required
            type="datetime-local"
            name="deadline"
            defaultValue={localTime(listing?.deadline)}
          />
        </label>
        <label>
          Packaging and known allergens
          <textarea maxLength="240" {...bind("description")} />
        </label>
        <p>
          Listings are public. Leave out personal contact details and home
          addresses.
        </p>
        <button>
          {busy ? "Working…" : listing ? "Save changes" : "Publish donation"}
        </button>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}

history.scrollRestoration = "manual";
function App() {
  const [intro, play] = useState(
    () =>
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !sessionStorage.profile &&
      !location.hash,
  );
  const finish = React.useCallback(() => {
    window.scrollTo(0, 0);
    play(false);
  }, []);
  const [profile, identify] = useState(() =>
    JSON.parse(sessionStorage.profile || "null"),
  );
  const donor = profile?.role === "Donor";
  function enter({ session, role, name }) {
    sessionStorage.session = session;
    sessionStorage.profile = JSON.stringify({ name, role });
    identify({ role, name });
  }
  async function leave() {
    try {
      await api("logout", {});
    } finally {
      sessionStorage.removeItem("session");
      sessionStorage.removeItem("profile");
      location.reload();
    }
  }
  const [data, set] = useState(null),
    [error, warn] = useState(""),
    [form, show] = useState(false);
  const [diet, setDiet] = useState("All");
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!profile || form) return;
    const handle = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(handle);
  }, [profile, form]);
  async function deleteItem(item) {
    if (!window.confirm("Delete " + item.title + "? This cannot be undone."))
      return;
    wait(true);
    try {
      await api("donations/" + item._id + "/delete", {});
      await refresh();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const [filter, choose] = useState("Available"),
    [query, search] = useState(""),
    [busy, wait] = useState(false);
  async function refresh() {
    try {
      set(await api("donations"));
      warn("");
    } catch {
      warn("Unable to refresh. Check the connection and retry.");
    }
  }
  useEffect(() => {
    if (!profile) return;
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, [profile]);
  async function change(id, action, body = {}) {
    wait(true);
    try {
      const result = await api("donations/" + id + "/" + action, body);
      choose(
        result.item.status === "Collected" ? "History" : result.item.status,
      );
      await refresh();
    } catch (e) {
      await refresh();
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const items = (data?.items || []).filter(
    (i) =>
      ["Collected", "Expired"].includes(i.status) ||
      Date.parse(i.deadline) > now,
  );
  const available = items.filter((i) => i.status === "Available");
  const matches = items.filter(
    (i) =>
      (filter === "History"
        ? ["Expired", "Collected"].includes(i.status)
        : i.status === filter) &&
      (diet === "All" || i.diet === diet) &&
      (i.title + " " + i.location)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <main>
      <Garden />
      <header className="row">
        <button
          className="brand"
          onClick={() =>
            profile
              ? show(false)
              : window.dispatchEvent(new Event("rescue-home"))
          }
        >
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path fill="#176449" d="M2 18h36a18 18 0 0 1-36 0Z" />
            <path fill="#89ac48" d="M20 16Q17 2 36 2Q34 16 20 16" />
            <path fill="#176449" d="M17 16Q4 16 4 4Q17 4 17 16" />
          </svg>
          Food Rescue
        </button>
        {!profile && (
          <div className="links">
            <a
              href="#steps"
              onClick={() => window.dispatchEvent(new Event("rescue-home"))}
            >
              How it works
            </a>
            <button
              onClick={() => window.dispatchEvent(new Event("rescue-login"))}
            >
              Sign in
            </button>
          </div>
        )}
        {intro && <Paper finish={finish} />}
        {profile && (
          <>
            <button
              className="light"
              disabled={!data?.profile}
              onClick={() => show("profile")}
            >
              Profile settings · {profile.name}
            </button>
            <button className="light" onClick={leave}>
              {window.rescueDemo ? "Change role" : "Sign out"}
            </button>
          </>
        )}
        {donor && (
          <button onClick={() => show(!form)}>
            {form ? "View board" : "+ Share food"}
          </button>
        )}
      </header>
      {error && (
        <p role="alert">
          {error} <button onClick={refresh}>Retry</button>
        </p>
      )}
      {!profile ? (
        <Landing api={api} enter={enter} />
      ) : form === "profile" ? (
        <Account
          changePassword={async (fields) => {
            const result = await api("profile/password", fields);
            sessionStorage.session = result.session;
          }}
          details={data.profile}
          role={profile.role}
          close={() => show(false)}
          save={async (fields) => {
            const result = await api("profile", fields);
            enter({
              role: profile.role,
              name: result.fullName,
              session: sessionStorage.session,
            });
            show(false);
            await refresh();
          }}
        />
      ) : form ? (
        <Form
          listing={form === true ? null : form}
          ai={data?.ai}
          close={() => show(false)}
          refresh={() => {
            search("");
            setDiet("All");
            choose("Available");
            refresh();
          }}
        />
      ) : (
        <>
          <section className="summary">
            <div>
              <h1>{donor ? "My donations" : "Community pickups"}</h1>
              <p>
                {data
                  ? available.reduce((sum, i) => sum + i.portions, 0) +
                    " portions available across " +
                    available.length +
                    (available.length === 1 ? " listing" : " listings")
                  : "Checking availability…"}
              </p>
            </div>
            <Impact items={items} />
          </section>
          <nav className="row">
            <div>
              {["Available", "Reserved", "History"].map((t) => (
                <button
                  key={t}
                  className={filter === t ? "" : "light"}
                  onClick={() => choose(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <select
              className="diet"
              aria-label="Filter food type"
              value={diet}
              onChange={(e) => setDiet(e.target.value)}
            >
              <option value="All">All food</option>
              <option>Veg</option>
              <option>Non-Veg</option>
            </select>
            <input
              aria-label="Search"
              placeholder="Search food or city"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </nav>
          {data && !matches.length && (
            <aside>
              {filter === "History"
                ? "No matching past pickups."
                : query || diet !== "All"
                  ? "No matching listings."
                  : filter === "Available"
                    ? "No food available yet."
                    : "No " +
                      filter.toLowerCase() +
                      " listings in this pickup window."}
            </aside>
          )}
          <div className="grid">
            {matches.map((i) => (
              <article key={i._id}>
                <FoodPhoto item={i} />
                <div className="row">
                  <b>{i.portions} portions</b>
                  <b>{i.diet || "Unspecified"}</b>
                </div>
                <h2>{i.title}</h2>
                <p>
                  {i.description ||
                    "No packaging or allergen details supplied."}
                </p>
                <footer>
                  ⌖ {i.location}
                  {filter === "History" ? (
                    <p>
                      {i.status} ·{" "}
                      {new Date(i.collectedAt || i.deadline).toLocaleString()}
                    </p>
                  ) : (
                    <>
                      <p>Collect by {new Date(i.deadline).toLocaleString()}</p>
                      <p
                        className={
                          Date.parse(i.deadline) - now < 3600000
                            ? "urgent"
                            : "clock"
                        }
                      >
                        {timeLeft(i.deadline, now)}
                      </p>
                    </>
                  )}
                  {donor && filter === "Available" && (
                    <div className="row">
                      <button onClick={() => show(i)}>Edit</button>
                      <button
                        disabled={busy}
                        className="light danger"
                        onClick={() => deleteItem(i)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                  {donor && i.volunteer && i.pickup && (
                    <div className="handover">
                      <strong>{i.volunteer.fullName}</strong>
                      <p>
                        {i.volunteer.city} · {i.volunteer.phone}
                      </p>
                      <p>
                        {i.volunteer.organization
                          ? i.volunteer.organization +
                            " (self-declared NGO affiliation)"
                          : "Individual volunteer"}
                      </p>
                      <b>Pickup code · {i.pickup}</b>
                      <p>Share only when handing over the food.</p>
                    </div>
                  )}
                  {!donor && filter === "Available" && (
                    <button
                      disabled={busy}
                      onClick={() => change(i._id, "reserve")}
                    >
                      Reserve pickup →
                    </button>
                  )}
                  {!donor &&
                    filter === "Reserved" &&
                    (i.mine ? (
                      <>
                        <form
                          className="pickup"
                          onSubmit={(e) => {
                            e.preventDefault();
                            change(i._id, "collect", {
                              code: new FormData(e.currentTarget).get("code"),
                            });
                          }}
                        >
                          <label>
                            Pickup code from donor
                            <input
                              name="code"
                              required
                              inputMode="numeric"
                              pattern="[0-9]{6}"
                              maxLength={6}
                              placeholder={
                                window.rescueDemo
                                  ? "Demo code 123456"
                                  : "6 digits"
                              }
                            />
                          </label>
                          <button disabled={busy}>Confirm pickup</button>
                        </form>
                        <button
                          disabled={busy}
                          className="light"
                          onClick={() => change(i._id, "release")}
                        >
                          Release
                        </button>
                      </>
                    ) : (
                      <b>Reserved by another volunteer</b>
                    ))}
                </footer>
              </article>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
