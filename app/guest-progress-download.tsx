"use client";

import { useState } from "react";
import { loadRoster } from "./roster-client";

export default function GuestProgressDownload({ disabled, iconOnly = false }: { disabled?: boolean; iconOnly?: boolean }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function download() {
    setSaving(true);
    setError(false);
    try {
      const [roster, { downloadGuestProgressPng }] = await Promise.all([loadRoster(), import("./guest-progress-png")]);
      if (!roster) throw new Error("Guest progress unavailable.");
      await downloadGuestProgressPng(roster);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  const label = saving ? "Preparing PNG…" : "Download guest progress PNG";
  return (
    <>
      <button className={`game-button game-button--secondary${iconOnly ? " guest-progress-icon" : ""}`}
        type="button" onClick={download} disabled={disabled || saving} aria-busy={saving || undefined}
        aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined}>
        {iconOnly ? (
          <svg width="22" height="22" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
            <path d="M7 1H9V7H12V8H11V9H10V10H9V11H7V10H6V9H5V8H4V7H7ZM2 10H4V13H12V10H14V15H2Z" />
          </svg>
        ) : saving ? "Preparing PNG…" : "Download PNG"}
      </button>
      {error && <p className="guest-progress-error" role="alert">Couldn’t download the guest PNG. Try again.</p>}
    </>
  );
}
