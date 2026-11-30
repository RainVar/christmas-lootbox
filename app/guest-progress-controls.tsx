"use client";

import { useEffect, useRef, useState } from "react";
import { guestProgressLabel, guestsWithPendingProgress, type GuestProgressExport, type SharedGuestRoster } from "./guest-roster";
import { loadRoster } from "./roster-client";

export function useGuestProgress(roster: SharedGuestRoster | null, onRoster: (roster: SharedGuestRoster) => void, active = true) {
  const [showing, setShowing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<"refresh" | GuestProgressExport | null>(null);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!active) {
      setShowing(false);
      setLoaded(false);
      setBusy(null);
      setError("");
    }
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [active]);

  const visible = active && showing;
  const current = visible && loaded ? roster : null;
  const pending = current ? new Set(guestsWithPendingProgress(current).map(({ id }) => id)) : null;
  const label = current ? guestProgressLabel(current.drawStatus) : undefined;

  async function loadProgress(exportKind?: GuestProgressExport) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(exportKind ?? "refresh");
    setError("");
    try {
      const latest = await loadRoster(controller.signal);
      if (controller.signal.aborted) return;
      if (!latest || (latest.drawStatus === "open" && !latest.pendingDrawGuestIds)) {
        throw new Error("Guest progress unavailable.");
      }
      onRoster(latest);
      setLoaded(true);
      if (!exportKind) return;
      if (exportKind === "pending" && guestsWithPendingProgress(latest).length === 0) {
        setError("Everyone has completed this step.");
        return;
      }
      const { downloadGuestProgressPng } = await import("./guest-progress-png");
      if (!controller.signal.aborted) await downloadGuestProgressPng(latest, exportKind);
    } catch {
      if (!controller.signal.aborted) {
        setError(exportKind ? "Couldn’t download the guest PNG. Try again." : "Couldn’t load guest progress. Try again.");
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(null);
      }
    }
  }

  function toggle() {
    if (visible) {
      request.current?.abort();
      request.current = null;
      setShowing(false);
      setLoaded(false);
      setBusy(null);
      setError("");
    } else {
      setShowing(true);
      void loadProgress();
    }
  }

  return { visible, busy, pending, label, error, current, toggle, loadProgress };
}

type GuestProgress = ReturnType<typeof useGuestProgress>;

export function GuestProgressToggle({ progress, disabled }: { progress: GuestProgress; disabled?: boolean }) {
  return (
    <button className="game-button game-button--secondary guest-progress-toggle" type="button" disabled={disabled}
      aria-label="Guest progress" aria-pressed={progress.visible} title="Guest progress" onClick={progress.toggle}>
      ?
    </button>
  );
}

export function GuestProgressActions({ progress, disabled }: { progress: GuestProgress; disabled?: boolean }) {
  if (!progress.visible) return null;

  return (
    <div className="guest-progress-actions" aria-busy={progress.busy !== null}>
      <button className="game-button game-button--secondary" type="button"
        disabled={disabled || Boolean(progress.busy) || !progress.current?.guests.length}
        onClick={() => void progress.loadProgress("full")}>
        {progress.busy === "full" ? "Preparing PNG…" : "Download full list"}
      </button>
      <button className="game-button game-button--secondary" type="button"
        disabled={disabled || Boolean(progress.busy) || !progress.pending?.size}
        onClick={() => void progress.loadProgress("pending")}>
        {progress.busy === "pending" ? "Preparing PNG…" : "Download pending only"}
      </button>
      {progress.error && <p className="guest-progress-error" role="alert">{progress.error}</p>}
      {progress.error && !progress.current && (
        <button className="game-button game-button--secondary guest-progress-retry" type="button"
          disabled={disabled || Boolean(progress.busy)} onClick={() => void progress.loadProgress()}>Retry</button>
      )}
    </div>
  );
}
