import { exchangeApi, type ExchangeId } from "./exchange-id";
import type { QuestionChange, QuestionInbox, QuestionStatus } from "./guest-questions";
import { RosterRequestError } from "./roster-client";

async function questionRequest<T>(exchange: ExchangeId, query?: URLSearchParams, init?: RequestInit): Promise<T> {
  const response = await fetch(exchangeApi("/api/questions", exchange, query), { cache: "no-store", ...init });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new RosterRequestError(body?.error ?? "Messages are unavailable. Try again.", body?.code);
  }
  return response.json();
}

export function loadQuestionInbox(exchange: ExchangeId, guestId: string, signal?: AbortSignal) {
  return questionRequest<QuestionInbox>(exchange, new URLSearchParams({ guestId }), { signal });
}

export function loadQuestionStatus(exchange: ExchangeId, guestId: string, signal?: AbortSignal) {
  return questionRequest<QuestionStatus>(exchange, new URLSearchParams({ guestId, count: "1" }), { signal });
}

export function sendQuestionChange(exchange: ExchangeId, change: QuestionChange) {
  return questionRequest<QuestionInbox>(exchange, undefined, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  });
}
