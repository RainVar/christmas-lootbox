import { prepareWishlist, type WishlistItem } from "./guest-roster";
import { isWishlistImageId, maxWishlistImageBytes } from "./wishlist-images";

export type WishlistDraftItem = WishlistItem & { imageFile?: Blob };

const uploadedImages = new WeakMap<Blob, { guestId: string; imageId: string; uploadedAt: number }>();
const maxOriginalBytes = 20_000_000;

export async function compressWishlistImage(file: File) {
  if (file.size > maxOriginalBytes) throw new Error("Choose a photo smaller than 20 MB.");
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const context = canvas.getContext("2d", { alpha: false });
    if (!context || !image.naturalWidth || !image.naturalHeight) throw new Error();

    for (const dimension of [1200, 900, 675, 480, 320]) {
      const scale = Math.min(1, dimension / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.85, 0.7, 0.55, 0.4]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob?.type === "image/jpeg" && blob.size <= maxWishlistImageBytes) return blob;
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

async function uploadWishlistImage(guestId: string, photo: Blob) {
  const cached = uploadedImages.get(photo);
  if (cached?.guestId === guestId && Date.now() - cached.uploadedAt < 60 * 60 * 1000) {
    return cached.imageId;
  }
  const form = new FormData();
  form.set("guestId", guestId);
  form.set("photo", photo, "wishlist.jpg");
  const response = await fetch("/api/wishlist-image", { method: "POST", body: form });
  const result = await response.json().catch(() => null);
  if (!response.ok || !isWishlistImageId(result?.imageId)) {
    throw new Error(result?.error ?? "Couldn’t upload that wishlist photo. Try saving again.");
  }
  uploadedImages.set(photo, { guestId, imageId: result.imageId, uploadedAt: Date.now() });
  return result.imageId;
}

export async function prepareWishlistWithPhotos(guestId: string, items: readonly WishlistDraftItem[]) {
  prepareWishlist(items);
  for (const [index, item] of items.entries()) {
    if (!item.text.trim() && item.imageFile) {
      throw new Error(`Add a gift idea or remove the photo for item ${index + 1}.`);
    }
  }
  const updated: WishlistItem[] = [];
  for (const item of items) {
    if (!item.imageFile) updated.push(item);
    else updated.push({ ...item, imageId: await uploadWishlistImage(guestId, item.imageFile) });
  }
  return prepareWishlist(updated);
}
