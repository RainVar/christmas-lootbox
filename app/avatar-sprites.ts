import type { AvatarLook } from "./avatar-options";
import { paintAvatar, paintAvatarItem, type AvatarPickerPart } from "./pixel-art";

export const spriteSize = 32;
export const guestPortraitSize = 64;

const portraits = new Map<string, HTMLCanvasElement>();
const thumbnails = new Map<string, HTMLCanvasElement>();
let portraitSource: HTMLCanvasElement | undefined;
let thumbnailSource: HTMLCanvasElement | undefined;

function createCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return canvas;
}

function cachedSprite(cache: Map<string, HTMLCanvasElement>, limit: number, key: string, render: () => HTMLCanvasElement | null) {
  const cached = cache.get(key);
  if (cached) {
    cache.delete(key);
    cache.set(key, cached);
    return cached;
  }

  const sprite = render();
  if (!sprite) return null;
  const oldest = cache.keys().next();
  if (cache.size >= limit && !oldest.done) cache.delete(oldest.value);
  cache.set(key, sprite);
  return sprite;
}

export function copyAvatarSprite(canvas: HTMLCanvasElement, sprite: HTMLCanvasElement | null) {
  const output = canvas.getContext("2d");
  if (!output || !sprite) return false;
  output.clearRect(0, 0, canvas.width, canvas.height);
  output.drawImage(sprite, 0, 0);
  return true;
}

export function avatarPortraitKey(look: AvatarLook) {
  const { body, outfit, outfitDesign, skin, faceShape, hair, color, eyewear, headwear, accessory, detail } = look;
  return [body, outfit, outfitDesign, skin, faceShape, hair, color, eyewear, headwear, accessory, detail].join(":");
}

export function guestPortrait(look: AvatarLook, key: string) {
  return cachedSprite(portraits, 64, key, () => {
    const source = portraitSource ??= createCanvas(spriteSize);
    const sourceContext = source.getContext("2d");
    const portrait = createCanvas(guestPortraitSize);
    const output = portrait.getContext("2d");
    if (!sourceContext || !output) return null;

    paintAvatar(sourceContext, look, false);
    output.imageSmoothingEnabled = false;
    output.shadowColor = "#0a231d94";
    output.shadowOffsetX = 2;
    output.shadowOffsetY = 1;
    output.drawImage(source, 0, 0, guestPortraitSize, guestPortraitSize);
    return portrait;
  });
}

export function avatarThumbnailKey(look: AvatarLook, part: AvatarPickerPart) {
  const key = `${part}:${look[part]}`;
  switch (part) {
    case "outfitDesign": return `${key}:${look.body}:${look.outfit}`;
    case "faceShape": return `${key}:${look.skin}`;
    case "hair": return look.hair === "bald" ? `${key}:${look.skin}:${look.faceShape}` : `${key}:${look.color}`;
    case "detail": return `${key}:${look.color}:${look.skin}`;
    case "background": return look.background === "custom" ? `${key}:${look.backgroundPixels}` : key;
    default: return key;
  }
}

export function avatarThumbnail(look: AvatarLook, part: AvatarPickerPart, key: string) {
  return cachedSprite(thumbnails, 96, key, () => {
    const sprite = thumbnailSource ??= createCanvas(spriteSize);
    const source = sprite.getContext("2d", { willReadFrequently: true });
    if (!source) return null;
    source.clearRect(0, 0, spriteSize, spriteSize);
    paintAvatarItem(source, look, part);

    const { data } = source.getImageData(0, 0, spriteSize, spriteSize);
    let left = spriteSize;
    let top = spriteSize;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < spriteSize; y++) {
      for (let x = 0; x < spriteSize; x++) {
        if (data[(y * spriteSize + x) * 4 + 3] === 0) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }

    const thumbnail = createCanvas(spriteSize);
    if (right < left) return thumbnail;
    const output = thumbnail.getContext("2d");
    if (!output) return null;

    const width = right - left + 1;
    const height = bottom - top + 1;
    const scale = Math.min(5, 28 / Math.max(width, height));
    const outputWidth = Math.round(width * scale);
    const outputHeight = Math.round(height * scale);
    output.imageSmoothingEnabled = false;
    output.drawImage(
      sprite, left, top, width, height,
      Math.floor((spriteSize - outputWidth) / 2), Math.floor((spriteSize - outputHeight) / 2),
      outputWidth, outputHeight,
    );
    return thumbnail;
  });
}

const paintQueues = new WeakMap<Document | Element, {
  observer: IntersectionObserver;
  pending: Map<Element, () => void>;
}>();

export function paintAvatarWhenNear(canvas: HTMLCanvasElement, paint: () => void, root: Element | null = null) {
  if (typeof IntersectionObserver === "undefined") {
    paint();
    return;
  }

  const scope = root ?? canvas.ownerDocument;
  let queue = paintQueues.get(scope);
  if (!queue) {
    const pending = new Map<Element, () => void>();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        const render = pending.get(target);
        pending.delete(target);
        observer.unobserve(target);
        render?.();
      }
    }, { root, rootMargin: root ? "120px 0px" : "200px 0px" });
    queue = { observer, pending };
    paintQueues.set(scope, queue);
  }

  const { observer, pending } = queue;
  pending.set(canvas, paint);
  observer.observe(canvas);
  return () => {
    pending.delete(canvas);
    observer.unobserve(canvas);
  };
}

const guestCanvasObservers = new WeakMap<Document, {
  near: IntersectionObserver;
  far: IntersectionObserver;
  artwork: Map<Element, { paint: () => void; release: () => void }>;
  pendingRelease: Set<Element>;
}>();

export function observeGuestCanvas(target: Element, paint: () => void, release: () => void) {
  if (typeof IntersectionObserver === "undefined") {
    paint();
    return;
  }

  const document = target.ownerDocument;
  let observers = guestCanvasObservers.get(document);
  if (!observers) {
    const artwork = new Map<Element, { paint: () => void; release: () => void }>();
    const pendingRelease = new Set<Element>();
    let releaseTimer: number | undefined;
    let lastScroll = 0;

    function rememberScroll() {
      lastScroll = performance.now();
    }

    function releaseAfterScroll() {
      const delay = 120 - (performance.now() - lastScroll);
      if (pendingRelease.size && delay > 0) {
        releaseTimer = window.setTimeout(releaseAfterScroll, delay);
        return;
      }
      releaseTimer = undefined;
      window.removeEventListener("scroll", rememberScroll);
      for (const target of pendingRelease) {
        const portrait = artwork.get(target);
        if (!portrait) continue;
        far.unobserve(target);
        portrait.release();
        near.observe(target);
      }
      pendingRelease.clear();
    }

    // Watch for release only after painting, so each portrait uses one observer at a time.
    const near = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const portrait = artwork.get(target);
        if (!isIntersecting || !portrait) continue;
        near.unobserve(target);
        portrait.paint();
        far.observe(target);
      }
    }, { rootMargin: "250px 0px" });

    // The wider retention band keeps short changes in scroll direction from repainting a row.
    const far = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) pendingRelease.delete(target);
        else if (artwork.has(target)) pendingRelease.add(target);
      }
      if (pendingRelease.size && releaseTimer === undefined) {
        rememberScroll();
        window.addEventListener("scroll", rememberScroll, { passive: true });
        releaseTimer = window.setTimeout(releaseAfterScroll, 120);
      }
    }, { rootMargin: "600px 0px" });
    observers = { near, far, artwork, pendingRelease };
    guestCanvasObservers.set(document, observers);
  }

  const { near, far, artwork, pendingRelease } = observers;
  artwork.set(target, { paint, release });
  near.observe(target);
  return () => {
    artwork.delete(target);
    pendingRelease.delete(target);
    near.unobserve(target);
    far.unobserve(target);
  };
}
