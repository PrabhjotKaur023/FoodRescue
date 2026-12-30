import React, { useState } from "react";

import { PasswordField } from "./PasswordField";

function PasswordSettings({ changePassword }) {
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  const [saved, setSaved] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { currentPassword, newPassword, confirmPassword } = Object.fromEntries(new FormData(form));
    if (newPassword !== confirmPassword) return warn("New passwords do not match.");
    wait(true);
    warn("");
    try {
      await changePassword({ currentPassword, newPassword });
      form.reset();
      setSaved(true);
    } catch (err) {
      warn(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <form className="password-settings" onSubmit={submit}>
      <details>
        <summary>Change password</summary>
        {saved ? <p role="status">Password updated. You’re still signed in.</p> : (
          <fieldset disabled={busy}>
            <PasswordField login name="currentPassword" label="Current password" />
            <PasswordField name="newPassword" label="New password" />
            <PasswordField confirm label="Confirm new password" />
            <p role="alert">{error}</p>
            <button>{busy ? "Updating…" : "Update password"}</button>
          </fieldset>
        )}
      </details>
    </form>
  );
}

export function Account({ changePassword, ...props }) {
  return (
    <>
      <ProfileForm {...props} />
      <PasswordSettings changePassword={changePassword} />
    </>
  );
}

function ProfileForm({ details, role, save, close }) {
  const [kind, setKind] = useState(details.kind);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        wait(true);
        try {
          await save(fields);
        } catch (e) {
          warn(e.message);
          wait(false);
        }
      }}
    >
      <div className="row">
        <h2>Profile settings</h2>
        <button type="button" className="light" onClick={close}>
          {role === "Volunteer" ? "← Back to dashboard" : "Cancel"}
        </button>
      </div>
      <p>
        {role} · {details.email}
      </p>
      <label>
        Full name
        <input
          name="fullName"
          defaultValue={details.fullName}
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
            defaultValue={details.phone}
            required
            maxLength={16}
          />
        </label>
        <label>
          City
          <input
            name="city"
            defaultValue={details.city}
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
          ).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      {kind === "NGO" && (
        <label>
          Organization (self-declared)
          <input
            name="organization"
            required
            minLength={2}
            maxLength={80}
            defaultValue={details.organization}
          />
        </label>
      )}
      {role === "Volunteer" && (
        <p>Updated details apply to future reservations.</p>
      )}
      <p role="alert">{error}</p>
      <button disabled={busy}>Save changes</button>
    </form>
  );
}

export function Impact({ items }) {
  const collected = items.filter((i) => i.status === "Collected");
  const portions = collected.reduce((sum, i) => sum + i.portions, 0);
  return (
    <div className="impact">
      <div>
        <strong>{collected.length}</strong>Completed pickups
      </div>
      <div>
        <strong>{portions}</strong>Portions rescued
      </div>
    </div>
  );
}

export function timeLeft(deadline, now) {
  const seconds = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
  const pad = (n) => String(n).padStart(2, "0");
  return (
    [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map(pad)
      .join(":") + " left"
  );
}
export function localTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
