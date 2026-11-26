"use client";

import type { DrawStatus } from "../../guest-roster";
import type { DrawIntent } from "./actions";

const drawLabels: Record<DrawStatus, string> = {
  closed: "Closed",
  "needs-guests": "Waiting for guests",
  "needs-wishlists": "Waiting for wishlists",
  open: "Open",
};

export default function DrawControls({ status, disabled, notice, onChange }: {
  status?: DrawStatus;
  disabled: boolean;
  notice: { text: string; error?: boolean } | null;
  onChange: (intent: DrawIntent) => void;
}) {
  return (
    <section className="studio-panel studio-draw" aria-labelledby="studio-draw-title">
      <div className="studio-draw-title">
        <h2 id="studio-draw-title">Draw</h2>
        {status && <span aria-live="polite">{drawLabels[status]}</span>}
      </div>
      <p>Open the draw once at least two guests each have a wishlist item.</p>
      <div className="studio-draw-actions">
        <button className="game-button" type="button" disabled={disabled || status === "open"} onClick={() => onChange("open")}>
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
