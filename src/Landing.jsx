import React, { useState } from "react";

export default function Landing({ enter, api }) {
  const [role, pick] = useState("");
  const [login, toggle] = useState(false);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    try {
      enter(
        await api("auth/" + (login ? "login" : "register"), {
          ...fields,
          role,
        }),
      );
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  if (role)
    return (
      <form onSubmit={submit}>
        <button
          type="button"
          className="light"
          onClick={() => {
            pick("");
            warn("");
          }}
        >
          ← Choose role
        </button>
        <h2>
          {role} · {login ? "Sign in" : "Create account"}
        </h2>
        <label>
          Username
          <input
            name="name"
            required
            minLength={3}
            maxLength={32}
            placeholder="3–32 letters, numbers, _ or -"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            minLength={10}
            maxLength={128}
            required
            placeholder="At least 10 characters"
          />
        </label>
        <p role="alert">{error}</p>
        <button disabled={busy}>{login ? "Sign in" : "Create account"}</button>
        <button
          type="button"
          className="light"
          onClick={() => {
            toggle(!login);
            warn("");
          }}
        >
          {login ? "New here? Register" : "Already registered? Sign in"}
        </button>
      </form>
    );
  return (
    <>
      <section className="landing">
        <small>FOOD RESCUE</small>
        <h1>
          From extra plates
          <br />
          <em>to fuller tables.</em>
        </h1>
        <p>Share surplus food or pick it up for your community.</p>
        <div className="harvest" aria-hidden="true">
          <span>🥖</span>
          <span>🍅</span>
          <span>🥬</span>
        </div>
      </section>
      <div className="roles grid">
        {["Donor", "Volunteer"].map((r, i) => (
          <article key={r}>
            <small>0{i + 1}</small>
            <h2>{r}</h2>
            <p>
              {i
                ? "Find food nearby, reserve a pickup and confirm collection."
                : "List extra portions, set a pickup time and track your donations."}
            </p>
            <button
              onClick={() =>
                window.rescueDemo
                  ? enter({ name: "Demo", role: r, session: "demo" })
                  : pick(r)
              }
            >
              Continue as {r} →
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
