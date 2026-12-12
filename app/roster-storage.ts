import "server-only";
import { Redis } from "@upstash/redis";
import { createHash, randomUUID } from "node:crypto";
import { countWindowedAttempt } from "./access-attempts";
import { packBackgroundDrawing } from "./avatar-drawing";
import { packAppearanceColors } from "./avatar-options";
import { isExchangeId, kiddieExchangeName, type ExchangeId } from "./exchange-id";
import { createDraw } from "./draw";
import { createDrawCode, matchesDrawCode, parseDrawCodes, type StoredDrawCodes } from "./draw-codes";
import { isDrawOpen } from "./draw-config";
import { isGiftBudget, type GiftBudget } from "./gift-budget";
import presets from "./guest-presets.json";
import {
  isDrawCode, isWishlistMinimum, maxEventNameLength, normalizeEventName, parseGuestRoster,
  type DrawReveal, type DrawStatus, type EventSettings, type Guest, type GuestRoster, type SharedGuestRoster,
} from "./guest-roster";
import { wishlistPhotoGraceMs } from "./wishlist-images";

type StoredRoster = GuestRoster & EventSettings & {
  drawOpen?: boolean;
  draw?: [string, string][];
  pulled?: string[];
  revealCodes?: StoredDrawCodes;
  recoveryCodes?: StoredDrawCodes;
  oneTimeViews?: string[];
  questionRound?: string;
};

export function rosterKey(exchange: ExchangeId) {
  return exchange === "apos" ? "santa-shuffle:apos:guest-roster:v1" : "santa-shuffle:guest-roster:v1";
}

export function wishlistPhotoQueueKey(exchange: ExchangeId) {
  return `{${rosterKey(exchange)}}:wishlist-photo-cleanup`;
}
const initialRoster = parseGuestRoster(presets);
const compareAndSet = `
  if (redis.call("GET", KEYS[1]) or "") ~= ARGV[1] then
    return 0
  end
  redis.call("SET", KEYS[1], ARGV[2])
  if KEYS[2] then redis.call("DEL", KEYS[2]) end
  return 1
`;
const compareAndSetWithPhotos = `
  if (redis.call("GET", KEYS[1]) or "") ~= ARGV[1] then
    return 0
  end
  local added = cjson.decode(ARGV[3])
  local removed = cjson.decode(ARGV[4])
  local now = tonumber(ARGV[5])
  for _, path in ipairs(added) do
    local expiry = redis.call("ZSCORE", KEYS[2], path)
    if not expiry or tonumber(expiry) <= now then return -1 end
  end
  redis.call("SET", KEYS[1], ARGV[2])
  for _, path in ipairs(added) do redis.call("ZREM", KEYS[2], path) end
  for _, path in ipairs(removed) do redis.call("ZADD", KEYS[2], ARGV[6], path) end
  if KEYS[3] then redis.call("DEL", KEYS[3]) end
  return 1
`;
let redis: Redis | undefined;

export function questionRoundKey(exchange: ExchangeId, round: string) {
  return `{${rosterKey(exchange)}}:questions:${round}`;
}

export function wishlistPhotoPath(exchange: ExchangeId, guestId: string, photoId: string) {
  const owner = createHash("sha256").update(guestId).digest("hex");
  const prefix = exchange === "apos" ? "wishlists/apos" : "wishlists";
  return `${prefix}/${owner}/${photoId}.jpg`;
}

function wishlistPhotoPaths(exchange: ExchangeId, guests: readonly Guest[]) {
  return new Set(guests.flatMap((guest) => (guest.wishlistImages ?? [])
    .filter((photoId) => photoId !== null)
    .map((photoId) => wishlistPhotoPath(exchange, guest.id, photoId))));
}

export class RosterError extends Error {
  constructor(message: string, readonly status = 400, readonly code?: string) {
    super(message);
  }
}

export class StoredDrawError extends Error {}

export function requireExchangeId(value: unknown): ExchangeId {
  if (!isExchangeId(value)) throw new RosterError("Unknown exchange.", 404);
  return value;
}

export function requestExchange(request: Request): ExchangeId {
  return requireExchangeId(new URL(request.url).searchParams.get("exchange") ?? "main");
}

export function getRedis() {
  if (redis) return redis;

  let url = process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.KV_REST_API_URL?.trim();
  let token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || process.env.KV_REST_API_TOKEN?.trim();
  if (!url || !token) {
    const prefixedUrls = Object.keys(process.env).filter((name) =>
      /_(?:UPSTASH_REDIS_REST|KV_REST_API)_URL$/.test(name),
    );
    const pairs = prefixedUrls.map((name) => ({
      url: process.env[name]?.trim(),
      token: process.env[`${name.slice(0, -3)}TOKEN`]?.trim(),
    })).filter((pair) => pair.url && pair.token);

    if (pairs.length > 1) {
      throw new RosterError("Multiple Redis connections were found. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for the roster database.", 503);
    }
    if (pairs[0]) ({ url, token } = pairs[0]);
    if (!url && !token && prefixedUrls.length === 0) return null;
  }
  if (!url || !token) throw new RosterError("Shared roster storage is missing configuration.", 503);
  return redis = new Redis({
    url,
    token,
    cache: "no-store",
    automaticDeserialization: false,
    enableAutoPipelining: false,
    signal: () => AbortSignal.timeout(5_000),
  });
}

function decodeRoster(exchange: ExchangeId, raw: string | null): StoredRoster {
  if (raw === null) return exchange === "main" ? initialRoster : { version: 1, guests: [], drawOpen: false };
  const stored: unknown = JSON.parse(raw);
  const roster: StoredRoster = parseGuestRoster(stored);
  if (!stored || typeof stored !== "object") return roster;
  if ("eventName" in stored && typeof stored.eventName === "string") {
    const name = normalizeEventName(stored.eventName);
    if (name && name.length <= maxEventNameLength) roster.eventName = name;
  }
  if ("giftBudget" in stored && isGiftBudget(stored.giftBudget)) {
    roster.giftBudget = { min: stored.giftBudget.min };
  }
  if ("wishlistMinimum" in stored && isWishlistMinimum(stored.wishlistMinimum)) {
    roster.wishlistMinimum = stored.wishlistMinimum;
  }
  if ("drawOpen" in stored && typeof stored.drawOpen === "boolean") roster.drawOpen = stored.drawOpen;
  if (!("draw" in stored)) return roster;
  if ("questionRound" in stored && typeof stored.questionRound === "string") roster.questionRound = stored.questionRound;

  const ids = new Set(roster.guests.map(({ id }) => id));
  const givers = new Set<string>();
  const recipients = new Set<string>();
  const assignments: [string, string][] = [];
  const draw = stored.draw;
  if (!Array.isArray(draw) || draw.length !== ids.size || draw.length < 2) {
    throw new StoredDrawError("The saved draw needs one assignment per guest.");
  }
  for (const pair of draw) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new StoredDrawError("The saved draw has a malformed assignment.");
    const [giver, recipient] = pair;
    if (typeof giver !== "string" || typeof recipient !== "string" || !ids.has(giver) || !ids.has(recipient)) {
      throw new StoredDrawError("The saved draw references a guest outside the roster.");
    }
    if (giver === recipient) throw new StoredDrawError("The saved draw contains a self-match.");
    if (givers.has(giver)) throw new StoredDrawError("The saved draw assigns a guest more than once.");
    if (recipients.has(recipient)) throw new StoredDrawError("The saved draw has a duplicate recipient.");
    givers.add(giver);
    recipients.add(recipient);
    assignments.push([giver, recipient]);
  }
  if ("pulled" in stored) {
    const { pulled } = stored;
    if (!Array.isArray(pulled) || new Set(pulled).size !== pulled.length ||
        pulled.some((id) => typeof id !== "string" || !ids.has(id))) {
      throw new Error("Invalid stored pull history.");
    }
    roster.pulled = pulled;
  }
  if ("revealCodes" in stored) roster.revealCodes = parseDrawCodes(stored.revealCodes, roster.pulled);
  if ("recoveryCodes" in stored) roster.recoveryCodes = parseDrawCodes(stored.recoveryCodes, roster.pulled);
  if ("oneTimeViews" in stored) {
    const views = stored.oneTimeViews;
    if (!Array.isArray(views) || new Set(views).size !== views.length ||
        views.some((id) => typeof id !== "string" || !roster.pulled?.includes(id))) {
      throw new Error("Invalid stored one-time draw views.");
    }
    roster.oneTimeViews = views;
  }
  return { ...roster, draw: assignments };
}

function getDrawStatus(exchange: ExchangeId, roster: StoredRoster): DrawStatus {
  if (!(roster.drawOpen ?? (exchange === "main" && isDrawOpen()))) return "closed";
  return roster.guests.length < 2 ? "needs-guests" : "open";
}

function publicRoster(exchange: ExchangeId, roster: StoredRoster): SharedGuestRoster {
  const { version, guests, eventName, giftBudget, wishlistMinimum } = roster;
  const drawStatus = getDrawStatus(exchange, roster);
  const shared = {
    version, guests, giftBudget, wishlistMinimum, drawStatus,
    eventName: exchange === "apos" && (!eventName || eventName === "Apos Manito Manita") ? kiddieExchangeName : eventName,
  };
  if (drawStatus !== "open") return shared;

  const pulled = new Set(roster.pulled);
  const pendingDrawGuestIds = guests.filter(({ id }) => !pulled.has(id)).map(({ id }) => id);
  return { ...shared, pendingDrawGuestIds };
}

async function readStoredRoster(exchange: ExchangeId) {
  const client = getRedis();
  return client ? decodeRoster(exchange, await client.get<string>(rosterKey(exchange))) : null;
}

export async function readSharedRoster(exchange: ExchangeId, guestId?: string) {
  const roster = await readStoredRoster(exchange);
  if (!roster) return null;
  const shared = publicRoster(exchange, roster);
  if (!guestId) return shared;
  return {
    ...shared,
    hasPulled: roster.pulled?.includes(guestId) ?? false,
    canViewOnce: shared.drawStatus === "open" && Boolean(roster.oneTimeViews?.includes(guestId)),
  };
}

async function updateSharedRoster(exchange: ExchangeId, change: (current: StoredRoster) => StoredRoster) {
  const client = getRedis();
  if (!client) throw new RosterError("Shared roster storage hasn’t been configured.", 503);

  // Retry against the latest roster when another request wins the write.
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await client.get<string>(rosterKey(exchange));
    const current = decodeRoster(exchange, raw);
    const next = change(current);
    const encoded = JSON.stringify({
      ...next,
      // Older deployments accept an equal-ended range and still show its single price.
      giftBudget: next.giftBudget && { min: next.giftBudget.min, max: next.giftBudget.min },
      guests: next.guests.map((guest) => {
        const avatar = guest.avatar;
        if (!avatar) return guest;
        const drawing = avatar.backgroundPixels ? packBackgroundDrawing(avatar.backgroundPixels) : null;
        const colors = packAppearanceColors(avatar);
        return drawing || colors ? { ...guest, avatar: { ...avatar, ...drawing, ...colors } } : guest;
      }),
    });
    if (next === current || raw === encoded) return next;

    const keys = [rosterKey(exchange)];
    if (current.questionRound && current.questionRound !== next.questionRound) {
      keys.push(questionRoundKey(exchange, current.questionRound));
    }
    if (current.guests !== next.guests) {
      const previousPhotos = wishlistPhotoPaths(exchange, current.guests);
      const nextPhotos = wishlistPhotoPaths(exchange, next.guests);
      const added = [...nextPhotos].filter((path) => !previousPhotos.has(path));
      const removed = [...previousPhotos].filter((path) => !nextPhotos.has(path));
      if (added.length || removed.length) {
        keys.splice(1, 0, wishlistPhotoQueueKey(exchange));
        const now = Date.now();
        const status = await client.eval<string[], number>(compareAndSetWithPhotos, keys, [
          raw ?? "", encoded, JSON.stringify(added), JSON.stringify(removed), String(now), String(now + wishlistPhotoGraceMs),
        ]);
        if (status === 1) return next;
        if (status === -1) throw new RosterError("A wishlist photo expired or isn’t available for this guest.", 409);
        continue;
      }
    }
    if (await client.eval<string[], number>(compareAndSet, keys, [raw ?? "", encoded]) === 1) return next;
  }
  throw new RosterError("The roster changed while saving. Try again.", 409);
}

export async function changeSharedGuests(exchange: ExchangeId, change: (guests: Guest[]) => Guest[]) {
  const result = await updateSharedRoster(exchange, (current) => {
    const guests = change(current.guests);
    const ids = new Set(current.guests.map(({ id }) => id));
    const sameGuests = ids.size === guests.length && guests.every(({ id }) => ids.has(id));
    if (!sameGuests && current.pulled?.length) {
      throw new RosterError("Guests can’t be added or removed after someone has pulled a name.", 409);
    }
    return sameGuests ? { ...current, guests } : { ...current, guests, draw: undefined, questionRound: undefined };
  });
  return publicRoster(exchange, result);
}

export async function setSharedEventSettings(
  exchange: ExchangeId, value: unknown, { giftBudget, wishlistMinimum }: { giftBudget?: GiftBudget | null; wishlistMinimum?: number } = {},
) {
  if (typeof value !== "string") throw new RosterError("Enter an event name.");
  const eventName = normalizeEventName(value);
  if (eventName.length > maxEventNameLength) throw new RosterError(`Use up to ${maxEventNameLength} characters for the event name.`);
  const result = await updateSharedRoster(exchange, (current) => ({
    ...current,
    eventName: eventName || undefined,
    giftBudget: giftBudget === undefined ? current.giftBudget : giftBudget ?? undefined,
    wishlistMinimum: wishlistMinimum ?? current.wishlistMinimum,
  }));
  return publicRoster(exchange, result);
}

export async function openSharedDraw(exchange: ExchangeId) {
  const questionRound = randomUUID();
  const result = await updateSharedRoster(exchange, (current) => {
    if (current.guests.length < 2) throw new RosterError("The draw needs at least two guests.", 409);
    if (current.drawOpen) return current;
    return { ...current, drawOpen: true, draw: current.draw ?? [...createDraw(current.guests)], questionRound };
  });
  return publicRoster(exchange, result);
}

export async function resetSharedDraw(exchange: ExchangeId) {
  const result = await updateSharedRoster(exchange, ({ version, guests, eventName, giftBudget, wishlistMinimum }) => ({
    version, guests, eventName, giftBudget, wishlistMinimum, drawOpen: false,
  }));
  return publicRoster(exchange, result);
}

function assignedRecipient(roster: StoredRoster, id: string) {
  const recipientId = roster.draw?.find(([giver]) => giver === id)?.[1];
  const recipient = roster.guests.find((guest) => guest.id === recipientId);
  if (!recipient) throw new Error("Missing stored recipient.");
  return recipient;
}

export async function checkSharedDraw(exchange: ExchangeId) {
  const roster = await readStoredRoster(exchange);
  if (!roster) throw new RosterError("Shared roster storage hasn’t been configured.", 503);
  const status = getDrawStatus(exchange, roster);
  if (status === "closed") throw new RosterError("Open the draw before checking assignments.", 409);
  if (status === "needs-guests") throw new RosterError("The draw needs at least two guests.", 409);
  if (!roster.draw) throw new RosterError("This open draw has no saved assignments yet.", 409);
  return roster.draw.length;
}

export async function pullSharedRecipient(exchange: ExchangeId, id: string): Promise<DrawReveal> {
  const { code, proof } = createDrawCode();
  const roster = await updateSharedRoster(exchange, (current) => {
    const status = getDrawStatus(exchange, current);
    if (status === "closed") throw new RosterError("The organizer hasn’t opened the draw yet.", 403);
    if (!current.guests.some((guest) => guest.id === id)) {
      throw new RosterError("This guest is no longer on the roster. Go back and choose your name again.", 404);
    }
    if (status === "needs-guests") throw new RosterError("The draw needs at least two guests.", 409);
    if (current.pulled?.includes(id)) {
      throw new RosterError("You’ve already pulled a name.", 409, "already-pulled");
    }
    return {
      ...current,
      draw: current.draw ?? [...createDraw(current.guests)],
      pulled: [...(current.pulled ?? []), id],
      revealCodes: [...(current.revealCodes ?? []), [id, proof]],
    };
  });
  return { ...assignedRecipient(roster, id), revealCode: code };
}

function drawCodeProofs(roster: StoredRoster, id: string) {
  const original = roster.revealCodes?.find(([entry]) => entry === id)?.[1];
  const recovery = roster.recoveryCodes?.find(([entry]) => entry === id)?.[1];
  return [original, recovery].filter((value) => value !== undefined);
}

async function verifyDrawCode(exchange: ExchangeId, client: Redis, roster: StoredRoster, id: string, code: unknown) {
  if (!isDrawCode(code)) throw new RosterError("Enter a four-digit draw code.");
  if (getDrawStatus(exchange, roster) !== "open" || !roster.pulled?.includes(id)) {
    throw new RosterError("Pull a name first to get a draw code.", 403);
  }
  const proofs = drawCodeProofs(roster, id);
  const [proof] = proofs;
  if (!proof) throw new RosterError("Ask the organizer to allow a one-time view.", 404);

  const attemptKey = `santa-shuffle:draw-code-attempts:${exchange === "apos" ? "apos:" : ""}${proof.slice(0, 32)}`;
  const attempts = await countWindowedAttempt(client, attemptKey, 30 * 60);
  if (attempts > 5) throw new RosterError("Too many attempts. Try again in 30 minutes or ask for a new code.", 429);
  const verified = proofs.find((candidate) => matchesDrawCode(code, candidate));
  if (!verified) {
    throw new RosterError("That draw code is incorrect.", 403);
  }
  await client.del(attemptKey);
  return verified;
}

async function requireStoredRoster(exchange: ExchangeId) {
  const client = getRedis();
  const roster = await readStoredRoster(exchange);
  if (!client || !roster) throw new RosterError("Shared roster storage hasn’t been configured.", 503);
  return { client, roster };
}

export async function viewSharedRecipient(exchange: ExchangeId, id: string, code: unknown) {
  if (!isDrawCode(code)) throw new RosterError("Enter a four-digit draw code.");
  const { client, roster } = await requireStoredRoster(exchange);
  await verifyDrawCode(exchange, client, roster, id, code);
  return assignedRecipient(roster, id);
}

export async function readQuestionRound(exchange: ExchangeId, id: string) {
  const { client, roster } = await requireStoredRoster(exchange);
  if (!roster.guests.some((guest) => guest.id === id)) throw new RosterError("This guest is no longer on the roster.", 404);
  const available = getDrawStatus(exchange, roster) === "open";
  return { client, available, round: available ? roster.questionRound : undefined };
}

export async function verifyQuestionSender(exchange: ExchangeId, id: string, code: unknown) {
  const { client, roster } = await requireStoredRoster(exchange);
  const proof = await verifyDrawCode(exchange, client, roster, id, code);
  const round = roster.questionRound ?? randomUUID();
  // A draw opened before questions were added gets its round on the first send.
  const current = roster.questionRound ? roster : await updateSharedRoster(exchange, (latest) => {
    if (getDrawStatus(exchange, latest) !== "open" || !drawCodeProofs(latest, id).includes(proof)) {
      throw new RosterError("The draw changed. Open your draw again.", 409);
    }
    return latest.questionRound ? latest : { ...latest, questionRound: round };
  });
  return { client, round: current.questionRound ?? round, recipientId: assignedRecipient(current, id).id };
}

export async function allowSharedDrawView(exchange: ExchangeId, id: string) {
  await updateSharedRoster(exchange, (current) => {
    if (!current.pulled?.includes(id)) throw new RosterError("This guest needs to pull a name first.", 409);
    if (getDrawStatus(exchange, current) !== "open") throw new RosterError("Open the draw first to allow a view.", 409);
    const views = current.oneTimeViews ?? [];
    if (views.includes(id)) return current;
    return { ...current, oneTimeViews: [...views, id] };
  });
  return { allowed: true };
}

export async function viewSharedRecipientOnce(exchange: ExchangeId, id: string): Promise<DrawReveal> {
  const { code, proof } = createDrawCode();
  const roster = await updateSharedRoster(exchange, (current) => {
    const views = current.oneTimeViews;
    if (getDrawStatus(exchange, current) !== "open" || !views?.includes(id)) {
      throw new RosterError("This one-time view is unavailable. Ask the organizer to allow another.", 403, "view-unavailable");
    }
    return {
      ...current,
      oneTimeViews: views.filter((entry) => entry !== id),
      recoveryCodes: [...(current.recoveryCodes ?? []).filter(([entry]) => entry !== id), [id, proof]],
    };
  });
  return { ...assignedRecipient(roster, id), revealCode: code };
}
