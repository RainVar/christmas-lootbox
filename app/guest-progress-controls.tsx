"use client";

import { useEffect, useRef, useState } from "react";
import { guestProgressLabel, guestsWithPendingProgress, type SharedGuestRoster } from "./guest-roster";
import { loadRoster } from "./roster-client";

const rosterFreshness = 10_000;

function hasProgress(roster: SharedGuestRoster | null): roster is SharedGuestRoster {
  return roster !== null && (roster.drawStatus !== "open" || Array.isArray(roster.pendingDrawGuestIds));
}

export function useGuestProgress(roster: SharedGuestRoster | null, onRoster: (roster: SharedGuestRoster) => void, active = true) {
  const [showing, setShowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ message: string; download: boolean } | null>(null);
  const request = useRef<AbortController | null>(null);
  const received = useRef({ roster, time: 0 });

  useEffect(() => {
    received.current = { roster, time: Date.now() };
  }, [roster]);

  useEffect(() => {
    if (!active) {
      setShowing(false);
      setBusy(false);
      setFailure(null);
    }
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [active]);

  const visible = active && showing;
  const current = visible && hasProgress(roster) ? roster : null;
  const pending = current ? new Set(guestsWithPendingProgress(current).map(({ id }) => id)) : null;
  const label = current ? guestProgressLabel(current.drawStatus) : undefined;

  async function loadProgress(download = false) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const before = received.current.roster;
    setBusy(true);
    setFailure(null);
    try {
      const [latest, exporter] = await Promise.all([
        loadRoster(controller.signal),
        download ? import("./guest-progress-png") : undefined,
      ]);
      if (controller.signal.aborted) return;
      if (!hasProgress(latest)) {
        throw new Error("Guest progress unavailable.");
      }
      if (received.current.roster === before) onRoster(latest);
      if (exporter) await exporter.downloadGuestProgressPng(latest);
    } catch {
      if (!controller.signal.aborted) {
        setFailure({
          message: download ? "Couldn’t download the guest PNG." : "Couldn’t refresh guest progress.",
          download,
        });
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  function toggle() {
    if (visible) {
      request.current?.abort();
      request.current = null;
      setShowing(false);
      setBusy(false);
      setFailure(null);
    } else {
      setShowing(true);
      if (!hasProgress(roster) || Date.now() - received.current.time >= rosterFreshness) void loadProgress();
    }
  }

  return { visible, busy, pending, label, failure, current, toggle, loadProgress };
}

type GuestProgress = ReturnType<typeof useGuestProgress>;
type ProgressControlsProps = { progress: GuestProgress; disabled?: boolean };

function DownloadGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 10 10" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M4 0h2v4h2v1H7v1H6v1H4V6H3V5H2V4h2ZM1 7h1v2h6V7h1v3H1Z" />
    </svg>
  );
}

export function GuestProgressToolbar({ progress, disabled }: ProgressControlsProps) {
  return (
    <div className="guest-progress-toolbar" aria-busy={progress.busy}>
      {progress.visible && (
        <button className="game-button game-button--secondary" type="button"
          aria-label="Download guest list PNG" title="Download guest list PNG"
          disabled={disabled || progress.busy || !progress.current?.guests.length}
          onClick={() => void progress.loadProgress(true)}>
          <DownloadGlyph />
        </button>
      )}
      <button className="game-button game-button--secondary guest-progress-toggle" type="button" disabled={disabled}
        aria-label="Guest progress" aria-pressed={progress.visible} title="Guest progress" onClick={progress.toggle}>
        ?
      </button>
    </div>
  );
}

export function GuestProgressFeedback({ progress, disabled }: ProgressControlsProps) {
  if (!progress.visible || !progress.failure) return null;

  return (
    <div className="guest-progress-feedback">
      <p role="alert">{progress.failure.message}</p>
      <button className="game-button game-button--secondary guest-progress-retry" type="button"
        disabled={disabled || progress.busy} onClick={() => void progress.loadProgress(progress.failure?.download)}>Retry</button>
    </div>
  );
}
