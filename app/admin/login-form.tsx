"use client";

import { useActionState } from "react";
import { logIn } from "./actions";

export default function LoginForm() {
  const [message, action, pending] = useActionState(logIn, null);
  return (
    <form className="draw-start-form" action={action}>
      <label className="avatar-field">
        Organizer PIN
        <input
          type="password"
          name="pin"
          inputMode="numeric"
          autoComplete="current-password"
          pattern="[0-9]{8,12}"
          minLength={8}
          maxLength={12}
          required
          disabled={pending}
        />
      </label>
      {message && <p className="customization-error" role="alert">{message}</p>}
      <button className="game-button" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
