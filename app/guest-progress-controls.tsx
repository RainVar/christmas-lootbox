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
type ProgressControlsProps = { progress: GuestProgress; disabled?: boolean };

function DownloadGlyph() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M4 0h2v4h2v1H7v1H6v1H4V6H3V5H2V4h2ZM1 7h1v2h6V7h1v3H1Z" />
    </svg>
  );
}

export function GuestProgressToolbar({ progress, disabled }: ProgressControlsProps) {
  return (
    <div className="guest-progress-toolbar" aria-busy={progress.busy !== null}>
      {progress.visible && (
        <>
          <button className="game-button game-button--secondary" type="button"
            aria-label="Download full list" title="Download full list PNG"
            disabled={disabled || Boolean(progress.busy) || !progress.current?.guests.length}
            onClick={() => void progress.loadProgress("full")}>
            <DownloadGlyph /> All
          </button>
          <button className="game-button game-button--secondary" type="button"
            aria-label="Download pending only" title="Download pending guests PNG"
            disabled={disabled || Boolean(progress.busy) || !progress.pending?.size}
            onClick={() => void progress.loadProgress("pending")}>
            <DownloadGlyph /> Pending
          </button>
        </>
      )}
      <button className="game-button game-button--secondary guest-progress-toggle" type="button" disabled={disabled}
        aria-label="Guest progress" aria-pressed={progress.visible} title="Guest progress" onClick={progress.toggle}>
        ?
      </button>
    </div>
  );
}

export function GuestProgressFeedback({ progress, disabled }: ProgressControlsProps) {
  if (!progress.visible || !progress.error) return null;

  return (
    <div className="guest-progress-feedback">
      <p role="alert">{progress.error}</p>
      {!progress.current && (
        <button className="game-button game-button--secondary guest-progress-retry" type="button"
          disabled={disabled || Boolean(progress.busy)} onClick={() => void progress.loadProgress()}>Retry</button>
      )}
    </div>
  );
}
