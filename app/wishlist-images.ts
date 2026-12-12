import { exchangeApi, type ExchangeId } from "./exchange-id";

export const maxWishlistImageBytes = 300_000;
export const wishlistPhotoGraceMs = 24 * 60 * 60 * 1000;

export const wishlistImageExtensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export function isWishlistImageType(type: string): type is keyof typeof wishlistImageExtensions {
  return Object.hasOwn(wishlistImageExtensions, type);
}

export function isWishlistImageId(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(value);
}

export function wishlistImageUrl(exchange: ExchangeId, guestId: string, imageId: string) {
  return exchangeApi("/api/wishlist-image", exchange, new URLSearchParams({ guestId, imageId }));
}
