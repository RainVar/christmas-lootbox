import { hasOrganizerSession } from "../../admin/auth";
import { changeAvatarBody, defaultAvatar } from "../../avatar-options";
import type { ExchangeId } from "../../exchange-id";
import { isGiftBudget } from "../../gift-budget";
import {
  getWishlistItems, guestNameKey, isWishlistMinimum, maxWishlistItems, parseGuestRoster, validateWishlistSize,
  type Guest, type GuestRoster,
} from "../../guest-roster";
import {
  allowSharedDrawView, changeSharedGuests, pullSharedRecipient, readSharedRoster, requestExchange, RosterError,
  setSharedEventSettings, viewSharedRecipient, viewSharedRecipientOnce,
} from "../../roster-storage";

function respond(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function respondToError(error: unknown) {
  if (error instanceof RosterError) return respond({ error: error.message, code: error.code }, error.status);
  console.error("Shared roster storage request failed.", error instanceof Error ? error.name : "Unknown error");
  return respond({ error: "The shared roster is unavailable. Try again." }, 503);
}

function validateRoster(value: unknown) {
  try {
    return parseGuestRoster(value);
  } catch (error) {
    throw new RosterError(error instanceof Error ? error.message : "Invalid guest roster.");
  }
}

function validateGuest(value: unknown) {
  return validateRoster({ version: 1, guests: [value] }).guests[0];
}

function checkWishlistSize(guest: Guest) {
  try {
    validateWishlistSize(guest.wishlist ?? []);
  } catch (error) {
    throw new RosterError(error instanceof Error ? error.message : "Invalid wishlist.");
  }
}

function checkUniqueName(guests: Guest[], guest: Guest) {
  const nameKey = guestNameKey(guest.name);
  if (guests.some(({ id, name }) => id !== guest.id && guestNameKey(name) === nameKey)) {
    throw new RosterError("That name is already on the guest list.", 409);
  }
}

function mergeGuests(guests: Guest[], roster: GuestRoster) {
  const imported = new Map(roster.guests.map((guest) => [guest.id, guest]));
  const merged = guests.map((guest) => {
    const replacement = imported.get(guest.id);
    imported.delete(guest.id);
    if (!replacement) return guest;
    if (replacement.wishlist !== undefined) {
      return {
        ...replacement,
        wishlistImages: replacement.wishlistImages ?? preserveWishlistAttachments(guest, replacement.wishlist, "imageId"),
      };
    }
    return {
      ...replacement, wishlist: guest.wishlist, wishlistLinks: guest.wishlistLinks, wishlistImages: guest.wishlistImages,
    };
  });
  return validateRoster({ version: 1, guests: [...merged, ...imported.values()] }).guests;
}

function preserveWishlistAttachments(guest: Guest, wishlist: unknown, field: "link" | "imageId") {
  if (!(field === "link" ? guest.wishlistLinks : guest.wishlistImages) || !Array.isArray(wishlist)) return undefined;
  const existing = getWishlistItems(guest);
  return wishlist.map((text) => {
    if (typeof text !== "string") return null;
    const index = existing.findIndex((item) => item.text === text.trim());
    return index === -1 ? null : existing.splice(index, 1)[0][field] || null;
  });
}

async function requireOrganizer() {
  if (!await hasOrganizerSession()) throw new RosterError("Sign in at /admin to manage guests.", 401);
}

async function applyChange(exchange: ExchangeId, body: unknown) {
  if (!body || typeof body !== "object" || !("action" in body)) {
    throw new RosterError("Invalid roster request.");
  }
  if (body.action === "set-event-name" || body.action === "set-event-settings") {
    await requireOrganizer();
    const eventName = "eventName" in body ? body.eventName : undefined;
    if (body.action === "set-event-name") return setSharedEventSettings(exchange, eventName);

    const budget = "giftBudget" in body ? body.giftBudget : undefined;
    const wishlistMinimum = "wishlistMinimum" in body ? body.wishlistMinimum : undefined;
    if (budget !== null && !isGiftBudget(budget)) {
      throw new RosterError("Enter a minimum in positive whole pesos, or leave it blank.");
    }
    if (wishlistMinimum !== undefined && !isWishlistMinimum(wishlistMinimum)) {
      throw new RosterError(`Set a wishlist minimum from 1 to ${maxWishlistItems} gift ideas.`);
    }
    return setSharedEventSettings(exchange, eventName, { giftBudget: budget && { min: budget.min }, wishlistMinimum });
  }
  if (body.action === "reset-wishlists") {
    await requireOrganizer();
    return changeSharedGuests(exchange, (guests) => guests.map((guest) => ({
      ...guest, wishlist: undefined, wishlistLinks: undefined, wishlistImages: undefined,
    })));
  }
  if (body.action === "add" || body.action === "import" || body.action === "remove" || body.action === "allow-draw-view") {
    await requireOrganizer();
  }
  if (body.action === "add" && "guest" in body) {
    // The organizer also uses this action to undo a removal, including legacy wishlists.
    const guest = validateGuest(body.guest);
    return changeSharedGuests(exchange, (guests) => {
      if (guests.some(({ id }) => id === guest.id)) throw new RosterError("This guest is already on the roster.", 409);
      checkUniqueName(guests, guest);
      return [...guests, guest];
    });
  }
  if (body.action === "import" && "roster" in body) {
    const incoming = validateRoster(body.roster);
    incoming.guests.forEach(checkWishlistSize);
    return changeSharedGuests(exchange, (guests) => mergeGuests(guests, incoming));
  }
  if ("id" in body && typeof body.id === "string" && body.id.trim()) {
    const id = body.id;
    if (body.action === "draw") return pullSharedRecipient(exchange, id);
    if (body.action === "view-draw" && "code" in body) return viewSharedRecipient(exchange, id, body.code);
    if (body.action === "allow-draw-view") return allowSharedDrawView(exchange, id);
    if (body.action === "view-draw-once") return viewSharedRecipientOnce(exchange, id);
    if (body.action === "remove") return changeSharedGuests(exchange, (guests) => guests.filter((guest) => guest.id !== id));
    if (body.action === "edit" && "changes" in body) {
      const { changes } = body;
      if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
        throw new RosterError("Invalid guest changes.");
      }
      const organizerOnly = Object.keys(changes).some((field) => !["avatar", "wishlist", "wishlistLinks", "wishlistImages"].includes(field));
      if (organizerOnly) await requireOrganizer();
      const bodyType = "body" in changes ? changes.body : undefined;
      if (bodyType !== undefined && ((bodyType !== "man" && bodyType !== "woman") || "avatar" in changes)) {
        throw new RosterError("Choose a valid gender.");
      }
      const preserveBody = "avatar" in changes && !organizerOnly && !await hasOrganizerSession();
      return changeSharedGuests(exchange, (guests) => {
        const existing = guests.find((guest) => guest.id === id);
        if (!existing) throw new RosterError("This guest is no longer on the roster. Go back and choose your name again.", 404);
        const replacement = { ...existing, ...changes, id };
        if (bodyType !== undefined) {
          replacement.avatar = changeAvatarBody(existing.avatar, bodyType, id);
        }
        if ("wishlist" in changes && !("wishlistLinks" in changes)) {
          replacement.wishlistLinks = preserveWishlistAttachments(existing, changes.wishlist, "link");
        }
        if ("wishlist" in changes && !("wishlistImages" in changes)) {
          replacement.wishlistImages = preserveWishlistAttachments(existing, changes.wishlist, "imageId");
        }
        const updated = validateGuest(replacement);
        if (preserveBody) {
          const bodyType = existing.avatar?.body ?? defaultAvatar.body;
          if (updated.avatar) {
            updated.avatar.body = bodyType;
          } else if (bodyType !== defaultAvatar.body) {
            throw new RosterError("Only the organizer can clear this guest’s body type.", 403);
          }
        }
        if ("wishlist" in changes || "wishlistImages" in changes) checkWishlistSize(updated);
        checkUniqueName(guests, updated);
        return guests.map((guest) => guest.id === id ? updated : guest);
      });
    }
  }
  throw new RosterError("Invalid roster request.");
}

export async function GET(request: Request) {
  try {
    const guestId = new URL(request.url).searchParams.get("guestId") ?? undefined;
    return respond(await readSharedRoster(requestExchange(request), guestId));
  } catch (error) {
    return respondToError(error);
  }
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return respond({ error: "Send roster changes as JSON." }, 415);
  }
  try {
    const text = await request.text();
    if (text.length > 262_144) throw new RosterError("The roster request is too large.", 413);
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new RosterError("Invalid roster JSON.");
    }
    return respond(await applyChange(requestExchange(request), body));
  } catch (error) {
    return respondToError(error);
  }
}
