import Paper from "./Paper.jsx";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

async function api(path, body, token) {
  const response = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: token || "",
          },
          body: JSON.stringify(body),
        }
      : {},
  );
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}

function Form({ close, refresh, ai }) {
  const [fields, set] = useState({ title: "", description: "", portions: "" });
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
      await api("donations", {
        ...fields,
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
        <h2>Share surplus food</h2>
        <button type="button" className="light" onClick={close}>
          Cancel
        </button>
      </div>
      <fieldset disabled={busy}>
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
            maxLength="100"
            placeholder="Community centre, Sector 17, Chandigarh"
          />
        </label>
        <label>
          Collect before (local time)
          <input required type="datetime-local" name="deadline" />
        </label>
        <label>
          Packaging and known allergens
          <textarea maxLength="240" {...bind("description")} />
        </label>
        <p>
          Listings are public. Leave out personal contact details and home
          addresses.
        </p>
        <button>{busy ? "Working…" : "Publish donation"}</button>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}

function App() {
  const [intro, play] = useState(
    () =>
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !sessionStorage.getItem("introSeen"),
  );
  const finish = React.useCallback(() => {
    sessionStorage.setItem("introSeen", "1");
    play(false);
  }, []);
  const [data, set] = useState(null),
    [error, warn] = useState(""),
    [form, show] = useState(false);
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
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, []);
  async function change(id, action) {
    wait(true);
    try {
      const result = await api(
        "donations/" + id + "/" + action,
        {},
        localStorage.getItem(id),
      );
      if (result.token) localStorage.setItem(id, result.token);
      else localStorage.removeItem(id);
      choose(result.item.status);
      await refresh();
    } catch (e) {
      await refresh();
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const items = data?.items || [];
  const available = items.filter((i) => i.status === "Available");
  const matches = items.filter(
    (i) =>
      i.status === filter &&
      (i.title + " " + i.location)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <main>
      <header className="row">
        <strong>◒ Food Rescue</strong>
        {intro && <Paper finish={finish} />}
        <button className="replay" onClick={() => play(true)}>
          ↻ Replay intro
        </button>
        <button onClick={() => show(!form)}>
          {form ? "View board" : "+ Share food"}
        </button>
      </header>
      {error && (
        <p role="alert">
          {error} <button onClick={refresh}>Retry</button>
        </p>
      )}
      {form ? (
        <Form
          ai={data?.ai}
          close={() => show(false)}
          refresh={() => {
            search("");
            choose("Available");
            refresh();
          }}
        />
      ) : (
        <>
          <section>
            <small>COMMUNITY PICKUP BOARD</small>
            <h1>
              Good food.
              <br />
              <em>Second chances.</em>
            </h1>
            <p>
              {data
                ? available.reduce((sum, i) => sum + i.portions, 0) +
                  " portions available across " +
                  available.length +
                  " listings"
                : "Checking availability…"}
            </p>
            <div className="art" aria-hidden="true">
              🥗
            </div>
          </section>
          <nav className="row">
            <div>
              {["Available", "Reserved", "Collected"].map((t) => (
                <button
                  key={t}
                  className={filter === t ? "" : "light"}
                  onClick={() => choose(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              aria-label="Search"
              placeholder="Search food or city"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </nav>
          {data && !matches.length && (
            <aside>
              {query
                ? "No matching listings."
                : filter === "Available"
                  ? "No food available yet. Share the first donation."
                  : "No " +
                    filter.toLowerCase() +
                    " listings in this pickup window."}
            </aside>
          )}
          <div className="grid">
            {matches.map((i) => (
              <article key={i._id}>
                <b>{i.portions} portions</b>
                <h2>{i.title}</h2>
                <p>
                  {i.description ||
                    "No packaging or allergen details supplied."}
                </p>
                <footer>
                  ⌖ {i.location}
                  <p>Collect by {new Date(i.deadline).toLocaleString()}</p>
                  {filter === "Available" && (
                    <button
                      disabled={busy}
                      onClick={() => change(i._id, "reserve")}
                    >
                      Reserve pickup →
                    </button>
                  )}
                  {filter === "Reserved" &&
                    (localStorage.getItem(i._id) ? (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => change(i._id, "collect")}
                        >
                          Confirm pickup
                        </button>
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
          <p>
            Updates every 15 seconds · Pickup controls stay in the reserving
            browser. Listings disappear at their deadline.
          </p>
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
