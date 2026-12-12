"use client";

import Link from "next/link";
import { useActionState } from "react";
import { exchangePage, type ExchangeId } from "../exchange-id";
import { logIn } from "./actions";

export default function LoginForm({ exchange }: { exchange: ExchangeId }) {
  const [message, action, pending] = useActionState(logIn.bind(null, exchange), null);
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
      <Link className="game-button game-button--secondary" href={exchangePage(exchange)}>Go back</Link>
    </form>
  );
}
