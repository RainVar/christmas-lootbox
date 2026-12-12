"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { guestProgressBadges, guestProgressLabel, type GuestProgressView } from "./guest-progress";
import type { SharedGuestRoster } from "./guest-roster";
import { useExchangeId } from "./exchange-context";
import { loadRoster } from "./roster-client";

const rosterFreshness = 10_000;
type ProgressMode = "none" | GuestProgressView;
const nextMode: Record<ProgressMode, ProgressMode> = { none: "wishlist", wishlist: "draw", draw: "none" };

function hasProgress(roster: SharedGuestRoster | null, view: GuestProgressView): roster is SharedGuestRoster {
  return roster !== null && (view === "wishlist" || roster.drawStatus !== "open" || Array.isArray(roster.pendingDrawGuestIds));
}

export function useGuestProgress(roster: SharedGuestRoster | null, onRoster: (roster: SharedGuestRoster) => void, active = true) {
  const exchange = useExchangeId();
  const [selectedMode, setSelectedMode] = useState<ProgressMode>("none");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ message: string; download: boolean } | null>(null);
  const request = useRef<AbortController | null>(null);
  const received = useRef({ roster, time: 0 });

  useEffect(() => {
    received.current = { roster, time: Date.now() };
  }, [roster]);

  useEffect(() => {
    if (!active) {
      setSelectedMode("none");
      setBusy(false);
      setFailure(null);
    }
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [active]);

  const mode = active ? selectedMode : "none";
  const current = mode !== "none" && hasProgress(roster, mode) ? roster : null;
  const badges = useMemo(() => current && mode !== "none" ? guestProgressBadges(current, mode) : null, [current, mode]);
  const label = mode === "none" ? "" : guestProgressLabel(mode, roster?.drawStatus);

  async function loadProgress(download = false, view = mode) {
    if (view === "none" || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const before = received.current.roster;
    setBusy(true);
    setFailure(null);
    try {
      const [latest, exporter] = await Promise.all([
        loadRoster(exchange, controller.signal),
        download ? import("./guest-progress-png") : undefined,
      ]);
      if (controller.signal.aborted) return;
      if (!hasProgress(latest, view)) {
        throw new Error("Guest progress unavailable.");
      }
      if (received.current.roster === before) onRoster(latest);
      if (exporter) await exporter.downloadGuestProgressPng(exchange, latest, view);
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

  function cycle() {
    const next = nextMode[mode];
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setFailure(null);
    setSelectedMode(next);
    if (next === "none") return;
    if (!hasProgress(roster, next) || Date.now() - received.current.time >= rosterFreshness) void loadProgress(false, next);
  }

  return { mode, label, busy, badges, failure, current, cycle, loadProgress };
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
  const downloadLabel = progress.mode === "draw" ? "Download draw progress PNG" : "Download wishlist progress PNG";
  return (
    <div className="guest-progress-toolbar" aria-busy={progress.busy}>
      {progress.mode !== "none" && (
        <button className="game-button game-button--secondary" type="button"
          aria-label={downloadLabel} title={downloadLabel}
          disabled={disabled || progress.busy || !progress.current?.guests.length}
          onClick={() => void progress.loadProgress(true)}>
          <DownloadGlyph />
        </button>
      )}
      <button className="game-button game-button--secondary guest-progress-toggle" type="button" disabled={disabled}
        aria-label="Guest progress" aria-pressed={progress.mode !== "none"} title="Cycle guest progress views" onClick={progress.cycle}>
        ?
      </button>
      <span className="guest-progress-mode" role="status">{progress.label}</span>
    </div>
  );
}

export function GuestProgressFeedback({ progress, disabled }: ProgressControlsProps) {
  if (progress.mode === "none" || !progress.failure) return null;

  return (
    <div className="guest-progress-feedback">
      <p role="alert">{progress.failure.message}</p>
      <button className="game-button game-button--secondary guest-progress-retry" type="button"
        disabled={disabled || progress.busy} onClick={() => void progress.loadProgress(progress.failure?.download)}>Retry</button>
    </div>
  );
}
