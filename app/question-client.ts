import type { QuestionChange, QuestionInbox, QuestionStatus } from "./guest-questions";
import { RosterRequestError } from "./roster-client";

async function questionRequest<T>(query: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/questions${query}`, { cache: "no-store", ...init });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new RosterRequestError(body?.error ?? "Messages are unavailable. Try again.", body?.code);
  }
  return response.json();
}

export function loadQuestionInbox(guestId: string, signal?: AbortSignal) {
  return questionRequest<QuestionInbox>(`?${new URLSearchParams({ guestId })}`, { signal });
}

export function loadQuestionStatus(guestId: string, signal?: AbortSignal) {
  return questionRequest<QuestionStatus>(`?${new URLSearchParams({ guestId, count: "1" })}`, { signal });
}

export function sendQuestionChange(change: QuestionChange) {
  return questionRequest<QuestionInbox>("", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  });
}
