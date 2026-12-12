"use client";

import { type FormEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Guest } from "./guest-roster";
import { maxMessageLength, maxQuestions, type QuestionChange, type QuestionInbox } from "./guest-questions";
import { useExchangeId } from "./exchange-context";
import { loadQuestionInbox, sendQuestionChange } from "./question-client";
import { RosterRequestError } from "./roster-client";

type QuestionDialogProps = {
  guest: Pick<Guest, "id" | "name">;
  onClose: () => void;
} & (
  | { kind: "inbox"; onCountChange: (count: number) => void }
  | { kind: "ask"; recipient: Pick<Guest, "id" | "name">; code: string }
);

export default function QuestionDialog(props: QuestionDialogProps) {
  const exchange = useExchangeId();
  const incoming = props.kind === "inbox";
  const inboxId = incoming ? props.guest.id : props.recipient.id;
  const onCountChange = incoming ? props.onCountChange : undefined;
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [inbox, setInbox] = useState<QuestionInbox | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [answering, setAnswering] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const questionRequest = useRef<{ id: string; message: string } | null>(null);

  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadQuestionInbox(exchange, inboxId, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      setInbox(data);
      onCountChange?.(data.unanswered);
    }, () => {
      if (!controller.signal.aborted) setLoadError(true);
    });
    return () => controller.abort();
  }, [exchange, inboxId, loadAttempt, onCountChange]);

  function selectQuestion(id: string | null) {
    setAnswering(id);
    setDraft("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    let change: QuestionChange;
    if (props.kind === "ask") {
      if (questionRequest.current?.message !== message) {
        questionRequest.current = { id: crypto.randomUUID(), message };
      }
      change = { action: "ask", guestId: props.guest.id, code: props.code, questionId: questionRequest.current.id, message };
    } else {
      if (!answering) return;
      change = { action: "answer", guestId: props.guest.id, questionId: answering, message };
    }

    setSending(true);
    setError("");
    try {
      const data = await sendQuestionChange(exchange, change);
      if (!dialog.current?.open) return;
      setInbox(data);
      onCountChange?.(data.unanswered);
      questionRequest.current = null;
      selectQuestion(null);
    } catch (failure) {
      if (!dialog.current?.open) return;
      setError(failure instanceof Error ? failure.message : "Couldn’t send your message. Try again.");
      if (failure instanceof RosterRequestError && failure.code === "already-answered") {
        setAnswering(null);
        setLoadAttempt((attempt) => attempt + 1);
      }
    } finally {
      setSending(false);
    }
  }

  const composer = (label: string, submitLabel: string) => (
    <form className="question-composer" onSubmit={submit}>
      <label>
        {label}
        <textarea value={draft} rows={3} maxLength={maxMessageLength} autoFocus={incoming} required disabled={sending}
          onChange={(event) => setDraft(event.target.value)} />
      </label>
      <div className="question-composer-actions">
        {incoming && (
          <button type="button" className="game-button game-button--secondary" disabled={sending}
            onClick={() => selectQuestion(null)}>Cancel</button>
        )}
        <button type="submit" className="game-button" disabled={sending || !draft.trim()}>
          {sending ? "Sending…" : submitLabel}
        </button>
      </div>
    </form>
  );

  return (
    <dialog ref={dialog} className="question-dialog" aria-labelledby={titleId} onClose={props.onClose}>
      <header className="question-dialog-header">
        <h2 id={titleId}>{incoming ? `${props.guest.name}’s inbox` : `Questions for ${props.recipient.name}`}</h2>
        <button type="button" className="game-button game-button--secondary" aria-label="Close messages"
          onClick={() => dialog.current?.close()}>×</button>
      </header>
      {loadError && (
        <>
          <p role="alert">Couldn’t load messages.</p>
          <button type="button" className="game-button game-button--secondary" onClick={() => {
            setLoadError(false);
            setLoadAttempt((attempt) => attempt + 1);
          }}>Try again</button>
        </>
      )}
      {!inbox && !loadError && <p role="status">Loading messages…</p>}
      {inbox && (
        <>
          {!inbox.available ? <p>Questions open when the draw starts.</p> : (
            <>
              {inbox.questions.length === 0 && <p>No questions yet.</p>}
              <ol className="question-list" aria-live="polite">
                {inbox.questions.map((item) => (
                  <li key={item.id} className="question-item">
                    <p className="question-label">{incoming ? "Your Secret Santa" : "Your question"}</p>
                    <p className="question-message">{item.question}</p>
                    {item.answer !== undefined ? (
                      <div className="question-answer">
                        <p className="question-label">Answer</p>
                        <p className="question-message">{item.answer}</p>
                      </div>
                    ) : incoming && (
                      answering === item.id ? composer("Your answer", "Send answer") : (
                        <button type="button" className="game-button game-button--secondary"
                          disabled={answering !== null || sending} onClick={() => selectQuestion(item.id)}>Answer</button>
                      )
                    )}
                  </li>
                ))}
              </ol>
              {!incoming && (inbox.questions.length < maxQuestions
                ? composer("Your anonymous question", "Send question")
                : <p className="question-note">You’ve sent all five questions for this draw.</p>)}
            </>
          )}
          {error && <p className="customization-error question-error" role="alert">{error}</p>}
        </>
      )}
    </dialog>
  );
}
