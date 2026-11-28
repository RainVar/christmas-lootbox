"use client";

import { useRef, useState } from "react";
import StudioActionDialog from "../../avatars/studio-action-dialog";
import type { SharedGuestRoster } from "../../guest-roster";
import type { DrawIntent } from "./actions";

export default function DrawControls({ roster, loading, disabled, feedback, onDismissFeedback, onChange }: {
  roster: SharedGuestRoster | null;
  loading: boolean;
  disabled: boolean;
  feedback: { text: string; failedIntent?: DrawIntent } | null;
  onDismissFeedback: () => void;
  onChange: (intent: DrawIntent) => void;
}) {
  const [armedIntent, setArmedIntent] = useState<DrawIntent | null>(null);
  const drawTrigger = useRef<HTMLButtonElement>(null);
  const isOpen = roster?.drawStatus === "open";
  const badge = roster ? (isOpen ? "Draw open" : "Draw not started") : (loading ? "Checking status" : "Status unavailable");

  function pressDraw(intent: DrawIntent, button: HTMLButtonElement) {
    if (armedIntent !== intent) {
      button.focus();
      setArmedIntent(intent);
      return;
    }
    drawTrigger.current = button;
    setArmedIntent(null);
    onChange(intent);
  }

  return (
    <section className="studio-panel studio-draw" aria-labelledby="studio-draw-title">
      <div className="studio-draw-title">
        <h2 id="studio-draw-title">Draw</h2>
        <span className="studio-draw-status" data-state={roster ? (isOpen ? "open" : "closed") : "unknown"} aria-live="polite">
          {badge}
        </span>
      </div>
      <div className="studio-draw-actions" onBlur={() => setArmedIntent(null)} onKeyDown={(event) => {
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}>
        <button className="game-button" type="button" disabled={disabled || isOpen}
          data-armed={armedIntent === "open"}
          aria-label={armedIntent === "open" ? "Press again to open the draw" : undefined}
          onClick={(event) => pressDraw("open", event.currentTarget)}>
          {armedIntent === "open" ? <>Press again <span className="studio-draw-confirmation-detail">Guests can pull</span></> : "Open draw"}
        </button>
        <button className="game-button game-button--danger" type="button" disabled={disabled}
          data-armed={armedIntent === "reset"}
          aria-label={armedIntent === "reset" ? "Press again to reset the draw and clear matches and codes" : undefined}
          onClick={(event) => pressDraw("reset", event.currentTarget)}>
          {armedIntent === "reset" ? <>Press again <span className="studio-draw-confirmation-detail">Clears matches</span></> : "Reset draw"}
        </button>
      </div>
      <p className="studio-live-status" role="status">
        {armedIntent === "open" && "Press again to open the draw."}
        {armedIntent === "reset" && "Press again to reset the draw and clear matches and codes."}
      </p>
      {feedback && !feedback.failedIntent && <p className="studio-notice" role="status">{feedback.text}</p>}
      {feedback?.failedIntent && (
        <StudioActionDialog title={feedback.failedIntent === "open" ? "Couldn’t open the draw" : "Couldn’t reset the draw"}
          message={feedback.text} onDismiss={() => {
            onDismissFeedback();
            drawTrigger.current?.focus();
          }} />
      )}
    </section>
  );
}
