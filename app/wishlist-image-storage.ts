import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { countWindowedAttempt } from "./access-attempts";
import { getRedis, readSharedRoster, RosterError, wishlistPhotoPath, wishlistPhotoQueueKey } from "./roster-storage";
import { maxWishlistImageBytes, wishlistPhotoGraceMs } from "./wishlist-images";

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

export async function stageWishlistImage(guestId: string, file: File) {
  if (!file.size || file.size > maxWishlistImageBytes) {
    throw new RosterError("Choose a photo under 300 KB.", 413);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type !== "image/jpeg" || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff ||
      bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) {
    throw new RosterError("Choose a photo the browser can convert to JPEG.", 415);
  }
  const { client, token } = imageStorage();
  const roster = await readSharedRoster();
  if (!roster?.guests.some((guest) => guest.id === guestId)) {
    throw new RosterError("This guest is no longer on the roster.", 404);
  }
  const imageId = randomUUID();
  const pathname = wishlistPhotoPath(guestId, imageId);
  const owner = pathname.split("/")[1];
  const attempts = await countWindowedAttempt(client, `santa-shuffle:wishlist-photo-uploads:${owner}`, 60 * 60);
  if (attempts > 30) throw new RosterError("Too many photo uploads. Try again in an hour.", 429);

  // Record the upload first so an interrupted request can still be cleaned up.
  await client.zadd(wishlistPhotoQueueKey, { score: Date.now() + wishlistPhotoGraceMs, member: pathname });
  await put(pathname, file, { access: "private", token, contentType: "image/jpeg", addRandomSuffix: false });
  return imageId;
}

export async function readWishlistImage(guestId: string, imageId: string) {
  const roster = await readSharedRoster();
  const guest = roster?.guests.find(({ id }) => id === guestId);
  if (!guest?.wishlistImages?.includes(imageId)) return null;
  const { token } = imageStorage();
  const result = await get(wishlistPhotoPath(guestId, imageId), { access: "private", token });
  return result?.statusCode === 200 ? result.stream : null;
}

export async function cleanExpiredWishlistImages() {
  const { client, token } = imageStorage();
  // Claim before deleting so a concurrent save cannot reattach an expired photo.
  const claimed = await client.eval<string[], string[]>(claimExpiredPhotos, [wishlistPhotoQueueKey], [String(Date.now())]);
  if (claimed.length) {
    await del(claimed, { token });
    await client.zrem(wishlistPhotoQueueKey, ...claimed);
  }
  return claimed.length;
}
