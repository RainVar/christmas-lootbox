import { parseGuestRoster, type DrawReveal, type Guest, type SharedGuestRoster, type RosterChange } from "./guest-roster";

const legacyStorageKey = "santa-shuffle:guest-roster:v1";

export class RosterRequestError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

async function rosterRequest<T>(options?: RequestInit, guestId?: string): Promise<T> {
  const query = guestId ? `?${new URLSearchParams({ guestId })}` : "";
  const response = await fetch(`/api/roster${query}`, { cache: "no-store", ...options });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new RosterRequestError(body?.error ?? "Couldn’t connect to the shared roster. Try again.", body?.code);
  }
  return response.json();
}

type DrawRequest =
  | { action: "draw" | "allow-draw-view" | "view-draw-once"; id: string }
  | { action: "view-draw"; id: string; code: string };

function post<T>(change: RosterChange | DrawRequest) {
  return rosterRequest<T>({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  });
}

export function loadRoster(signal?: AbortSignal) {
  return rosterRequest<SharedGuestRoster | null>({ signal });
}

export function loadGuestRoster(id: string, signal?: AbortSignal) {
  return rosterRequest<SharedGuestRoster | null>({ signal }, id);
}

export function updateRoster(change: RosterChange) {
  return post<SharedGuestRoster>(change);
}

export function drawRecipient(id: string) {
  return post<DrawReveal>({ action: "draw", id });
}

export function viewDraw(id: string, code: string) {
  return post<Guest>({ action: "view-draw", id, code });
}

export function allowDrawView(id: string) {
  return post<{ allowed: boolean }>({ action: "allow-draw-view", id });
}

export function viewDrawOnce(id: string) {
  return post<DrawReveal>({ action: "view-draw-once", id });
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
