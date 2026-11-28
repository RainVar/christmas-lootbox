"use client";

import { useRef, useState } from "react";
import StudioActionDialog from "../../avatars/studio-action-dialog";
import type { SharedGuestRoster } from "../../guest-roster";
import type { DrawIntent } from "./actions";

export default function DrawControls({ roster, loading, disabled, notice, onDismissNotice, onChange }: {
  roster: SharedGuestRoster | null;
  loading: boolean;
  disabled: boolean;
  notice: { text: string; failedIntent?: DrawIntent } | null;
  onDismissNotice: () => void;
  onChange: (intent: DrawIntent) => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const drawTrigger = useRef<HTMLButtonElement>(null);
  const isOpen = roster?.drawStatus === "open";
  const badge = roster ? (isOpen ? "Draw open" : "Draw not started") : (loading ? "Checking status" : "Status unavailable");

  return (
    <section className="studio-panel studio-draw" aria-labelledby="studio-draw-title">
      <div className="studio-draw-title">
        <h2 id="studio-draw-title">Draw</h2>
        <span className="studio-draw-status" data-state={roster ? (isOpen ? "open" : "closed") : "unknown"} aria-live="polite">
          {badge}
        </span>
      </div>
      <div className="studio-draw-actions">
        <button className="game-button" type="button" disabled={disabled || isOpen} onClick={(event) => {
          drawTrigger.current = event.currentTarget;
          onChange("open");
        }}>
          Open draw
        </button>
        <button className="game-button game-button--danger" type="button" aria-haspopup="dialog" disabled={disabled} onClick={(event) => {
          drawTrigger.current = event.currentTarget;
          event.currentTarget.focus();
          setConfirmReset(true);
        }}>
          Reset draw
        </button>
      </div>
      {notice && !notice.failedIntent && <p className="studio-notice" role="status">{notice.text}</p>}
      {confirmReset ? (
        <StudioActionDialog title="Reset the draw?"
          message="This clears all matches. Guests can pull again after you reopen the draw."
          onDismiss={() => setConfirmReset(false)}
          confirm={{ label: "Reset draw", onConfirm: () => onChange("reset"), danger: true }} />
      ) : notice?.failedIntent && (
        <StudioActionDialog title={notice.failedIntent === "open" ? "Couldn’t open the draw" : "Couldn’t reset the draw"}
          message={notice.text} onDismiss={() => {
            onDismissNotice();
            drawTrigger.current?.focus();
          }} />
      )}
    </section>
  );
}
