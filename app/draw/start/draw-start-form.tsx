"use client";

import { useEffect, useRef, useState } from "react";
import type { SharedGuestRoster } from "../../guest-roster";
import type { DrawIntent } from "./actions";

export type ReminderRefresh = "pending" | "complete" | { error: string } | null;

export function GuestReminder({ roster, disabled, refresh, onRefresh }: {
  roster: SharedGuestRoster;
  disabled: boolean;
  refresh: ReminderRefresh;
  onRefresh: () => void;
}) {
  const [copyResult, setCopyResult] = useState<{ message: string; copied: boolean } | null>(null);
  const fallback = useRef<HTMLTextAreaElement>(null);
  const isOpen = roster.drawStatus === "open";
  const pending = new Set(roster.pendingDrawGuestIds);
  const guests = roster.guests.filter((guest) => isOpen ? pending.has(guest.id) : !guest.wishlist?.length);
  const eventName = roster.eventName || "Manito Manita";
  const reminder = isOpen ? `The draw for ${eventName} is open. Please pull a name when you can.`
    : `Please add at least one item to your wishlist for ${eventName}.`;
  const message = [reminder, "", ...guests.map(({ name }) => name)].join("\n");
  const copied = copyResult?.message === message ? copyResult.copied : undefined;
  const showManualCopy = guests.length > 0 && copied === false;

  useEffect(() => {
    if (showManualCopy) {
      fallback.current?.focus();
      fallback.current?.select();
    }
  }, [showManualCopy]);

  async function copyReminder() {
    try {
      await navigator.clipboard.writeText(message);
      setCopyResult({ message, copied: true });
    } catch {
      setCopyResult({ message, copied: false });
    }
  }

  let emptyMessage = isOpen ? "Everyone has pulled." : "Everyone has a wishlist.";
  if (!roster.guests.length) emptyMessage = "No guests yet.";
  else if (isOpen && !roster.pendingDrawGuestIds) emptyMessage = "Refresh to check who still needs to pull.";

  return (
    <section className="studio-panel studio-reminder" aria-labelledby="studio-reminder-title">
      <div className="studio-reminder-header">
        <div className="studio-reminder-heading">
          <h2 id="studio-reminder-title">{isOpen ? "Haven’t Pulled" : "No Wishlist"}</h2>
          <span className="studio-reminder-count">{guests.length} {guests.length === 1 ? "guest" : "guests"}</span>
        </div>
        <div className="studio-reminder-actions">
          <button className="studio-reminder-button" type="button" disabled={disabled} onClick={onRefresh}>
            {refresh === "pending" ? "Refreshing…" : "Refresh"}
          </button>
          {guests.length > 0 && (
            <button className="studio-reminder-button studio-reminder-copy" type="button" disabled={disabled} onClick={copyReminder}>
              Copy text
            </button>
          )}
        </div>
      </div>
      {guests.length > 0 ? (
        <ul className="studio-reminder-list" role="list">
          {guests.map(({ id, name }) => <li key={id}>{name}</li>)}
        </ul>
      ) : <p className="studio-notice">{emptyMessage}</p>}
      <p className="studio-refresh-status" role="status">{refresh === "complete" ? "Guest progress refreshed." : ""}</p>
      {refresh && typeof refresh === "object" && <p className="studio-reminder-error" role="alert">{refresh.error}</p>}
      {guests.length > 0 && copied && <p className="studio-notice" role="status">Reminder copied.</p>}
      {showManualCopy && (
        <label className="studio-copy-fallback">
          Copy this reminder
          <textarea ref={fallback} readOnly value={message} rows={4} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
    </section>
  );
}

export default function DrawControls({ roster, loading, disabled, notice, onChange }: {
  roster: SharedGuestRoster | null;
  loading: boolean;
  disabled: boolean;
  notice: { text: string; error?: boolean } | null;
  onChange: (intent: DrawIntent) => void;
}) {
  const isOpen = roster?.drawStatus === "open";
  const enoughGuests = (roster?.guests.length ?? 0) >= 2;
  const canOpen = enoughGuests && !roster?.guests.some((guest) => !guest.wishlist?.length);
  const badge = roster ? (isOpen ? "Draw open" : "Draw not started") : (loading ? "Checking status" : "Status unavailable");

  return (
    <section className="studio-panel studio-draw" aria-labelledby="studio-draw-title">
      <div className="studio-draw-title">
        <h2 id="studio-draw-title">Draw</h2>
        <span className="studio-draw-status" data-state={roster ? (isOpen ? "open" : "closed") : "unknown"} aria-live="polite">
          {badge}
        </span>
      </div>
      {roster && !isOpen && (
        <p>{enoughGuests ? (canOpen ? "Ready to open the draw." : "Every guest needs at least one wishlist item.") : "Add at least two guests before opening the draw."}</p>
      )}
      <div className="studio-draw-actions">
        <button className="game-button" type="button" disabled={disabled || isOpen || !canOpen} onClick={() => onChange("open")}>
          Open draw
        </button>
        <button className="game-button game-button--danger" type="button" disabled={disabled} onClick={() => {
          if (window.confirm("Reset the draw? This clears all matches and lets guests pull again after the draw reopens.")) {
            onChange("reset");
          }
        }}>
          Reset draw
        </button>
      </div>
      {notice && (
        <p className="studio-notice" role={notice.error ? "alert" : "status"} data-error={notice.error}>
          {notice.text}
        </p>
      )}
    </section>
  );
}
