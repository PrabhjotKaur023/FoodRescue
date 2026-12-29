import Garden from "./Garden.jsx";
import React, { useState } from "react";

export default function Landing({ enter, api }) {
  const [role, pick] = useState("");
  const [login, toggle] = useState(false);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [kind, setKind] = useState("Individual");
  const [pending, setPending] = useState(null);
  async function run(task) {
    wait(true);
    warn("");
    try {
      await task();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  async function request(fields) {
    const result = await api("auth/register", fields);
    setPending({ fields, challenge: result.challenge });
  }
  function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (pending)
        return enter(
          await api("auth/verify", {
            challenge: pending.challenge,
            code: fields.code,
          }),
        );
      if (login) return enter(await api("auth/login", { ...fields, role }));
      await request({ ...fields, role });
    });
  }
  if (role)
    return (
      <>
        {" "}
        <Garden />{" "}
        <form
          className="account"
          key={pending ? "verify" : login ? "login" : "signup"}
          onSubmit={submit}
        >
          <button
            disabled={busy}
            className="light"
            type="button"
            onClick={() => {
              pick("");
              setPending(null);
              setKind("Individual");
              warn("");
            }}
          >
            ← Choose role
          </button>
          <h2>
            {role} ·{" "}
            {pending ? "Verify email" : login ? "Sign in" : "Create account"}
          </h2>
          <fieldset disabled={busy}>
            {pending ? (
              <>
                <p>
                  Enter the six-digit code sent to {pending.fields.email}. It
                  expires in 10 minutes.
                </p>
                <label>
                  Email code
                  <input
                    name="code"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                  />
                </label>
              </>
            ) : (
              <>
                {!login && (
                  <>
                    <label>
                      Full name
                      <input
                        name="fullName"
                        autoComplete="name"
                        required
                        minLength={2}
                        maxLength={80}
                      />
                    </label>
                    <div className="pair">
                      <label>
                        Phone
                        <input
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          required
                          placeholder="8–15 digits"
                          maxLength={16}
                        />
                      </label>
                      <label>
                        City
                        <input
                          name="city"
                          required
                          minLength={2}
                          maxLength={80}
                        />
                      </label>
                    </div>
                    <label>
                      {role} type
                      <select
                        name="kind"
                        value={kind}
                        onChange={(e) => setKind(e.target.value)}
                      >
                        {(role === "Donor"
                          ? ["Individual", "Restaurant", "Hotel"]
                          : ["Individual", "NGO"]
                        ).map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    {kind === "NGO" && (
                      <label>
                        Organization name (self-declared)
                        <input
                          required
                          name="organization"
                          minLength={2}
                          maxLength={80}
                        />
                      </label>
                    )}
                  </>
                )}
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    name="password"
                    autoComplete={login ? "current-password" : "new-password"}
                    minLength={10}
                    maxLength={128}
                    required
                    placeholder="At least 10 characters"
                  />
                </label>
              </>
            )}
            <p role="alert">{error}</p>
            <button>
              {busy
                ? "Please wait…"
                : pending
                  ? "Verify & continue"
                  : login
                    ? "Sign in"
                    : "Send email code"}
            </button>
            {pending ? (
              <button
                type="button"
                className="light"
                onClick={() => run(() => request(pending.fields))}
              >
                Resend after 60s
              </button>
            ) : (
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
            )}
          </fieldset>
        </form>
      </>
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
        <div className="harvest">
          <img src="/meal.jpg" alt="Fresh mixed vegetable salad" />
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
