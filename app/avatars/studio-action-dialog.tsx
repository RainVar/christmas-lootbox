"use client";

import { useId, useLayoutEffect, useRef } from "react";

export default function StudioActionDialog({ title, message, onDismiss, confirm }: {
  title: string;
  message: string;
  onDismiss: () => void;
  confirm?: { label: string; onConfirm: () => void; danger?: boolean };
}) {
  const titleId = useId();
  const messageId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="studio-dialog studio-action-dialog studio-panel" aria-labelledby={titleId}
      aria-describedby={messageId} onClose={onDismiss}>
      <h2 id={titleId}>{title}</h2>
      <p id={messageId}>{message}</p>
      <div className="studio-dialog-actions">
        <button className={confirm ? "game-button game-button--secondary" : "game-button"} type="button"
          onClick={() => dialog.current?.close()}>{confirm ? "Cancel" : "OK"}</button>
        {confirm && (
          <button className={confirm.danger ? "game-button game-button--danger" : "game-button"} type="button" onClick={() => {
            dialog.current?.close();
            confirm.onConfirm();
          }}>{confirm.label}</button>
        )}
      </div>
    </dialog>
  );
}
