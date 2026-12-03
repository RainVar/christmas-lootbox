import { parseAvatarLook, type AvatarLook } from "./avatar-options";
import type { GiftBudget } from "./gift-budget";
import { isWishlistImageId } from "./wishlist-images";

export const maxGuestNameLength = 40;
export const maxEventNameLength = 60;
export const wishlistPageSize = 5;
export const maxWishlistItems = 15;
const defaultWishlistMinimum = 1;
const maxStoredWishlistItems = 20;
export const maxWishLength = 240;
export const maxWishLinkLength = 2048;

export type WishlistItem = { text: string; link: string; imageId?: string };

type WishlistData = {
  wishlist?: string[];
  wishlistLinks?: (string | null)[];
  wishlistImages?: (string | null)[];
};

export type Guest = WishlistData & {
  id: string;
  name: string;
  avatar: AvatarLook | null;
};

export type GuestCustomization = Partial<Pick<Guest, "avatar" | "wishlist" | "wishlistLinks" | "wishlistImages">>;

export type GuestRoster = {
  version: 1;
  guests: Guest[];
};

export type EventSettings = {
  eventName?: string;
  giftBudget?: GiftBudget;
  wishlistMinimum?: number;
};

export type DrawStatus = "closed" | "needs-guests" | "open";
export type SharedGuestRoster = GuestRoster & EventSettings & {
  drawStatus: DrawStatus;
  pendingDrawGuestIds?: string[];
  hasPulled?: boolean;
  canViewOnce?: boolean;
};
export type DrawReveal = Guest & { revealCode: string };

export function isWishlistMinimum(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) &&
    value >= defaultWishlistMinimum && value <= maxWishlistItems;
}

export function getWishlistMinimum(settings?: EventSettings | null) {
  return settings?.wishlistMinimum ?? defaultWishlistMinimum;
}

export function guestsWithNoWishlist(roster: SharedGuestRoster) {
  return roster.guests.filter(({ wishlist }) => !wishlist?.length);
}

export function guestsWithPendingProgress(roster: SharedGuestRoster) {
  if (roster.drawStatus !== "open") return guestsWithNoWishlist(roster);
  const pendingIds = new Set(roster.pendingDrawGuestIds);
  return roster.guests.filter(({ id }) => pendingIds.has(id));
}

export type GuestEdit = Partial<Omit<Guest, "id">> & { body?: AvatarLook["body"] };

export type RosterChange =
  | { action: "add"; guest: Guest }
  | { action: "edit"; id: string; changes: GuestEdit }
  | { action: "remove"; id: string }
  | { action: "import"; roster: GuestRoster }
  | { action: "reset-wishlists" }
  | { action: "set-event-name"; eventName: string }
  | { action: "set-event-settings"; eventName: string; giftBudget: GiftBudget | null; wishlistMinimum: number };

export function normalizeEventName(value: string) {
  return value.trim().replace(/\s+/gu, " ");
}

export function guestNameKey(name: string) {
  return name.normalize("NFKC").toLowerCase();
}

export function isDrawCode(value: unknown): value is string {
  return typeof value === "string" && /^[0-9]{4}$/.test(value);
}

export function getWishlistItems(data?: WishlistData | null): WishlistItem[] {
  return (data?.wishlist ?? []).map((text, index) => ({
    text, link: data?.wishlistLinks?.[index] ?? "", imageId: data?.wishlistImages?.[index] ?? undefined,
  }));
}

export function prepareWishlist(items: readonly WishlistItem[]) {
  const normalized = normalizeWishlist(items);
  validateWishlistSize(normalized.wishlist);
  return normalized;
}

export function validateWishlistSize(wishlist: readonly string[]) {
  if (wishlist.length > maxWishlistItems) throw new Error(`Add up to ${maxWishlistItems} gift ideas.`);
}

export function prepareWishlistLink(value: string, itemNumber: number) {
  const link = value.trim();
  if (!link) return null;
  try {
    const url = new URL(link);
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password &&
        url.href.length <= maxWishLinkLength) {
      return url.href;
    }
  } catch {
    // The message below also covers unsupported URL schemes.
  }
  throw new Error(`Enter a valid http or https link for item ${itemNumber}.`);
}

function normalizeWishlist(items: readonly WishlistItem[]) {
  const wishlist: string[] = [];
  const wishlistLinks: (string | null)[] = [];
  const wishlistImages: (string | null)[] = [];
  for (const [index, item] of items.entries()) {
    const text = item.text.trim();
    const link = item.link.trim();
    if (!text && link) throw new Error(`Add a gift idea or clear the link for item ${index + 1}.`);
    if (!text && item.imageId) throw new Error(`Add a gift idea or remove the photo for item ${index + 1}.`);
    if (!text) continue;
    if (text.length > maxWishLength) throw new Error(`Gift idea ${index + 1} is too long.`);
    wishlist.push(text);
    wishlistLinks.push(prepareWishlistLink(link, index + 1));
    wishlistImages.push(item.imageId ?? null);
  }
  return {
    wishlist,
    wishlistLinks: wishlistLinks.some(Boolean) ? wishlistLinks : [],
    wishlistImages: wishlistImages.some(Boolean) ? wishlistImages : [],
  };
}

export function parseGuestRoster(value: unknown): GuestRoster {
  if (
    typeof value !== "object" || value === null ||
    !("version" in value) || value.version !== 1 ||
    !("guests" in value) || !Array.isArray(value.guests)
  ) {
    throw new Error("Choose a Manito Manita roster saved as JSON.");
  }

  const ids = new Set<string>();
  const names = new Set<string>();
  const guests = value.guests.map((entry: unknown, index): Guest => {
    if (
      typeof entry !== "object" || entry === null ||
      !("id" in entry) || typeof entry.id !== "string" || !entry.id.trim() ||
      !("name" in entry) || typeof entry.name !== "string" || !entry.name.trim() ||
      entry.name.trim().length > maxGuestNameLength ||
      !("avatar" in entry)
    ) {
      throw new Error(`Guest ${index + 1} has an invalid name or avatar.`);
    }

    const avatar = parseAvatarLook(entry.avatar);
    if (entry.avatar !== null && avatar === null) {
      throw new Error(`Guest ${index + 1} has an invalid avatar.`);
    }

    let wishlistData: WishlistData = {};
    const links = "wishlistLinks" in entry ? entry.wishlistLinks : undefined;
    const images = "wishlistImages" in entry ? entry.wishlistImages : undefined;
    if ("wishlist" in entry && entry.wishlist !== undefined) {
      const items = entry.wishlist;
      if (!Array.isArray(items) || items.length > maxStoredWishlistItems ||
          items.some((item) => typeof item !== "string")) {
        throw new Error(`Guest ${index + 1} has an invalid wishlist.`);
      }
      if (links !== undefined && (!Array.isArray(links) || (links.length !== 0 && links.length !== items.length) ||
          links.some((link) => link !== null && typeof link !== "string"))) {
        throw new Error(`Guest ${index + 1} has invalid wishlist links.`);
      }
      if (images !== undefined && (!Array.isArray(images) || (images.length !== 0 && images.length !== items.length) ||
          images.some((image) => image !== null && !isWishlistImageId(image)))) {
        throw new Error(`Guest ${index + 1} has invalid wishlist photos.`);
      }
      const normalized = normalizeWishlist(items.map((text, itemIndex) => ({
        text, link: links?.[itemIndex] ?? "", imageId: images?.[itemIndex] ?? undefined,
      })));
      wishlistData = {
        wishlist: normalized.wishlist,
        wishlistLinks: normalized.wishlistLinks.length ? normalized.wishlistLinks : undefined,
        wishlistImages: normalized.wishlistImages.length ? normalized.wishlistImages : undefined,
      };
    } else if (links !== undefined || images !== undefined) {
      throw new Error(`Guest ${index + 1} has attachments without a wishlist.`);
    }

    const name = entry.name.trim();
    const nameKey = guestNameKey(name);
    if (ids.has(entry.id) || names.has(nameKey)) {
      throw new Error("Each guest in the roster must have a unique name and ID.");
    }

    ids.add(entry.id);
    names.add(nameKey);
    return { id: entry.id, name, avatar, ...wishlistData };
  });

  return { version: 1, guests };
}

export function serializeGuests(guests: readonly Guest[]) {
  return JSON.stringify({ version: 1, guests }, null, 2);
}
