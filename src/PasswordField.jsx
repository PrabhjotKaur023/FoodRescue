import React, { useState } from "react";

export function PasswordField({ confirm = false, login = false, name = confirm ? "confirmPassword" : "password", label = confirm ? "Confirm password" : "Password" }) {
  const [visible, setVisible] = useState(false);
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
