import { exchangeApi, type ExchangeId } from "./exchange-id";
import { parseGuestRoster, type DrawReveal, type Guest, type SharedGuestRoster, type RosterChange } from "./guest-roster";

const legacyStorageKey = "santa-shuffle:guest-roster:v1";

export class RosterRequestError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

async function rosterRequest<T>(exchange: ExchangeId, options?: RequestInit, guestId?: string): Promise<T> {
  const query = guestId ? new URLSearchParams({ guestId }) : undefined;
  const response = await fetch(exchangeApi("/api/roster", exchange, query), { cache: "no-store", ...options });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new RosterRequestError(body?.error ?? "Couldn’t connect to the shared roster. Try again.", body?.code);
  }
  return response.json();
}

type DrawRequest =
  | { action: "draw" | "allow-draw-view" | "view-draw-once"; id: string }
  | { action: "view-draw"; id: string; code: string };

function post<T>(exchange: ExchangeId, change: RosterChange | DrawRequest) {
  return rosterRequest<T>(exchange, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  });
}

export function loadRoster(exchange: ExchangeId, signal?: AbortSignal) {
  return rosterRequest<SharedGuestRoster | null>(exchange, { signal });
}

export function loadGuestRoster(exchange: ExchangeId, id: string, signal?: AbortSignal) {
  return rosterRequest<SharedGuestRoster | null>(exchange, { signal }, id);
}

export function updateRoster(exchange: ExchangeId, change: RosterChange) {
  return post<SharedGuestRoster>(exchange, change);
}

export function drawRecipient(exchange: ExchangeId, id: string) {
  return post<DrawReveal>(exchange, { action: "draw", id });
}

export function viewDraw(exchange: ExchangeId, id: string, code: string) {
  return post<Guest>(exchange, { action: "view-draw", id, code });
}

export function allowDrawView(exchange: ExchangeId, id: string) {
  return post<{ allowed: boolean }>(exchange, { action: "allow-draw-view", id });
}

export function viewDrawOnce(exchange: ExchangeId, id: string) {
  return post<DrawReveal>(exchange, { action: "view-draw-once", id });
}

export function readBrowserRoster() {
  try {
    const raw = window.localStorage.getItem(legacyStorageKey);
    return raw ? { raw, roster: parseGuestRoster(JSON.parse(raw)) } : null;
  } catch {
    return null;
  }
}

export function clearImportedBrowserRoster(raw: string) {
  try {
    if (window.localStorage.getItem(legacyStorageKey) === raw) {
      window.localStorage.removeItem(legacyStorageKey);
    }
  } catch {
    // The shared copy has already been saved.
  }
}
