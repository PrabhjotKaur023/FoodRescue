import React, { useState } from "react";

function PasswordField({ confirm = false, login = false }) {
  const [visible, setVisible] = useState(false);
  const name = confirm ? "confirmPassword" : "password";
  const label = confirm ? "Confirm password" : "Password";
  return (
    <>
      <label htmlFor={name}>{label}</label>
      <div className="password-field">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={login ? "current-password" : "new-password"}
          minLength={10}
          maxLength={128}
          required
          placeholder={
            confirm ? "Re-enter your password" : "At least 10 characters"
          }
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-controls={name}
          onClick={() => setVisible((v) => !v)}
        >
          <svg
            viewBox="0 0 24 24"
            width="21"
            height="21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3L21 21" />}
          </svg>
        </button>
      </div>
    </>
  );
}
export default function Landing({ enter, api }) {
  const [role, pick] = useState("");
  const [login, toggle] = useState(false);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [kind, setKind] = useState("Individual");
  const [pending, setPending] = useState(null);
  React.useEffect(() => {
    function home() {
      pick("");
      setPending(null);
      toggle(false);
      setKind("Individual");
      warn("");
      window.scrollTo(0, 0);
    }
    function signIn() {
      home();
      toggle(true);
      pick("Donor");
    }
    window.addEventListener("rescue-home", home);
    window.addEventListener("rescue-login", signIn);
    return () => {
      window.removeEventListener("rescue-home", home);
      window.removeEventListener("rescue-login", signIn);
    };
  }, []);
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
    const { confirmPassword, ...fields } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    if (!pending && !login && confirmPassword !== fields.password) {
      warn("Passwords do not match. Please re-enter your password.");
      e.currentTarget.elements.confirmPassword.focus();
      return;
    }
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
            {login && (
              <label>
                Account type
                <select value={role} onChange={(e) => pick(e.target.value)}>
                  <option>Donor</option>
                  <option>Volunteer</option>
                </select>
              </label>
            )}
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
                <PasswordField login={login} />
                {!login && <PasswordField confirm />}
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
        <div className="copy">
          <small>Community food sharing</small>
          <h1>
            From extra plates
            <br />
            <em>to fuller tables.</em>
          </h1>
          <p>
            Connect surplus food with people nearby. Share a meal or volunteer
            to pick one up.
          </p>
          <div className="actions">
            {["Donor", "Volunteer"].map((r, i) => (
              <button
                key={r}
                onClick={() => {
                  toggle(false);
                  setKind("Individual");
                  window.rescueDemo
                    ? enter({ name: "Demo", role: r, session: "demo" })
                    : pick(r);
                }}
              >
                {i ? "Volunteer for pickup" : "Donate food"}{" "}
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </div>
        <div className="harvest">
          <img src="/meal.jpg" alt="Fresh mixed vegetable salad" />
        </div>
      </section>
      <div id="steps">
        <h2>How it works</h2>
        <div className="steps">
          {["List surplus food", "Reserve a pickup", "Confirm handover"].map(
            (title, i) => (
              <div key={title}>
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  <path
                    d={
                      [
                        "M6 10h20l-2 18H8z M11 12V8a5 5 0 0 1 10 0v4 M12 19h8 M16 15v8",
                        "M16 29S5 18 5 12a11 11 0 1 1 22 0c0 6-11 17-11 17Z M20 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0",
                        "M16 2 28 7v8q0 10-12 15Q4 25 4 15V7Z M10 16l4 4 8-9",
                      ][i]
                    }
                  />
                </svg>
                <div>
                  <h3>{title}</h3>
                  <p>
                    {
                      [
                        "Donors add portions, a public meeting point and a pickup deadline.",
                        "Volunteers search by city and reserve a listing before it expires.",
                        "At pickup, the volunteer enters the donor’s six-digit code.",
                      ][i]
                    }
                  </p>
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </>
  );
}
