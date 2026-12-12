import { prepareWishlist, type WishlistItem } from "./guest-roster";
import { isWishlistImageId, isWishlistImageType, maxWishlistImageBytes, wishlistImageExtensions } from "./wishlist-images";

import { exchangeApi, type ExchangeId } from "./exchange-id";

export type WishlistDraftItem = WishlistItem & { imageFile?: Blob };

const uploadedImages = new WeakMap<Blob, { exchange: ExchangeId; guestId: string; imageId: string; uploadedAt: number }>();
const maxOriginalBytes = 20_000_000;

export async function compressWishlistImage(file: File) {
  if (file.size > maxOriginalBytes) throw new Error("Choose a photo smaller than 20 MB.");
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const context = canvas.getContext("2d");
    if (!context || !image.naturalWidth || !image.naturalHeight) throw new Error();
    if (file.type === "image/png" && file.size <= maxWishlistImageBytes &&
        Math.max(image.naturalWidth, image.naturalHeight) <= 1200) return file;

    // WebP and the canvas PNG fallback both preserve transparent pixels.
    const format = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    for (const dimension of [1200, 900, 675, 480, 320, 240]) {
      const scale = Math.min(1, dimension / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.85, 0.7, 0.55, 0.4]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, quality));
        if (blob && isWishlistImageType(blob.type) && blob.size <= maxWishlistImageBytes) return blob;
        if (blob?.type === "image/png") break;
      }
    }
    throw new Error();
  } catch {
    throw new Error("Couldn’t prepare this photo. Try a different image.");
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}

async function uploadWishlistImage(exchange: ExchangeId, guestId: string, photo: Blob) {
  const cached = uploadedImages.get(photo);
  if (cached?.exchange === exchange && cached.guestId === guestId && Date.now() - cached.uploadedAt < 60 * 60 * 1000) {
    return cached.imageId;
  }
  const form = new FormData();
  if (!isWishlistImageType(photo.type)) throw new Error("Choose a JPEG, PNG, or WebP photo.");
  form.set("guestId", guestId);
  form.set("photo", photo, `wishlist.${wishlistImageExtensions[photo.type]}`);
  const response = await fetch(exchangeApi("/api/wishlist-image", exchange), { method: "POST", body: form });
  const result = await response.json().catch(() => null);
  if (!response.ok || !isWishlistImageId(result?.imageId)) {
    throw new Error(result?.error ?? "Couldn’t upload that wishlist photo. Try saving again.");
  }
  uploadedImages.set(photo, { exchange, guestId, imageId: result.imageId, uploadedAt: Date.now() });
  return result.imageId;
}

export async function prepareWishlistWithPhotos(exchange: ExchangeId, guestId: string, items: readonly WishlistDraftItem[]) {
  prepareWishlist(items);
  for (const [index, item] of items.entries()) {
    if (!item.text.trim() && item.imageFile) {
      throw new Error(`Add a gift idea or remove the photo for item ${index + 1}.`);
    }
  }
  const updated: WishlistItem[] = [];
  for (const item of items) {
    if (!item.imageFile) updated.push(item);
    else updated.push({ ...item, imageId: await uploadWishlistImage(exchange, guestId, item.imageFile) });
  }
  return prepareWishlist(updated);
}
