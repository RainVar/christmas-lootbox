import "server-only";
import type { ExchangeId } from "./exchange-id";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { countWindowedAttempt } from "./access-attempts";
import { getRedis, readSharedRoster, RosterError, wishlistPhotoPath, wishlistPhotoQueueKey } from "./roster-storage";
import { isWishlistImageType, maxWishlistImageBytes, wishlistPhotoGraceMs } from "./wishlist-images";

const claimExpiredPhotos = `
  local paths = redis.call("ZRANGEBYSCORE", KEYS[1], 0, ARGV[1], "LIMIT", 0, 100)
  for _, path in ipairs(paths) do redis.call("ZADD", KEYS[1], 0, path) end
  return paths
`;

function imageStorage() {
  const client = getRedis();
  const token = process.env.WISHLIST_BLOB_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;
  if (!client || !token) throw new RosterError("Wishlist photo storage is unavailable.", 503);
  return { client, token };
}

function hasImageSignature(type: string, bytes: Uint8Array) {
  switch (type) {
    case "image/jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
        bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
    case "image/png":
      return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
    case "image/webp": {
      if (bytes.length < 20) return false;
      const header = new DataView(bytes.buffer);
      return header.getUint32(0) === 0x52494646 && // RIFF
        header.getUint32(8) === 0x57454250 && // WEBP
        header.getUint32(4, true) + 8 === bytes.length;
    }
    default:
      return false;
  }
}

export async function stageWishlistImage(exchange: ExchangeId, guestId: string, file: File) {
  if (!file.size || file.size > maxWishlistImageBytes) {
    throw new RosterError("Choose a photo under 300 KB.", 413);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasImageSignature(file.type, bytes)) {
    throw new RosterError("Choose a valid JPEG, PNG, or WebP photo.", 415);
  }
  const { client, token } = imageStorage();
  const roster = await readSharedRoster(exchange);
  if (!roster?.guests.some((guest) => guest.id === guestId)) {
    throw new RosterError("This guest is no longer on the roster.", 404);
  }
  const imageId = randomUUID();
  const pathname = wishlistPhotoPath(exchange, guestId, imageId);
  const owner = pathname.split("/").at(-2);
  const attempts = await countWindowedAttempt(client, `santa-shuffle:wishlist-photo-uploads:${exchange === "apos" ? "apos:" : ""}${owner}`, 60 * 60);
  if (attempts > 30) throw new RosterError("Too many photo uploads. Try again in an hour.", 429);

  // Record the upload first so an interrupted request can still be cleaned up.
  await client.zadd(wishlistPhotoQueueKey(exchange), { score: Date.now() + wishlistPhotoGraceMs, member: pathname });
  // The pathname identifies the attachment. Blob metadata records its image format.
  await put(pathname, file, { access: "private", token, contentType: file.type, addRandomSuffix: false });
  return imageId;
}

export async function readWishlistImage(exchange: ExchangeId, guestId: string, imageId: string) {
  const roster = await readSharedRoster(exchange);
  const guest = roster?.guests.find(({ id }) => id === guestId);
  if (!guest?.wishlistImages?.includes(imageId)) return null;
  const { token } = imageStorage();
  const result = await get(wishlistPhotoPath(exchange, guestId, imageId), { access: "private", token });
  if (result?.statusCode !== 200 || !isWishlistImageType(result.blob.contentType)) return null;
  return { stream: result.stream, contentType: result.blob.contentType };
}

export async function cleanExpiredWishlistImages(exchange: ExchangeId) {
  const { client, token } = imageStorage();
  // Claim before deleting so a concurrent save cannot reattach an expired photo.
  const claimed = await client.eval<string[], string[]>(claimExpiredPhotos, [wishlistPhotoQueueKey(exchange)], [String(Date.now())]);
  if (claimed.length) {
    await del(claimed, { token });
    await client.zrem(wishlistPhotoQueueKey(exchange), ...claimed);
  }
  return claimed.length;
}
