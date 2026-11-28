"use client";

import { useEffect, useRef } from "react";
import type { AvatarLook } from "./avatar-options";
import { avatarPortraitKey, copyAvatarSprite, guestPortrait, guestPortraitSize, paintAvatarWhenNear, spriteSize } from "./avatar-sprites";
import { paintAvatar } from "./pixel-art";

export default function PixelAvatar({ look, label, guestTile = false }: { look: AvatarLook; label?: string; guestTile?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paintedKey = useRef<string | null>(null);
  const size = guestTile ? guestPortraitSize : spriteSize;

  useEffect(() => {
    const output = canvas.current;
    if (!output) return;
    if (!guestTile) {
      const context = output.getContext("2d");
      if (context) paintAvatar(context, look);
      paintedKey.current = null;
      return;
    }

    const key = avatarPortraitKey(look);
    if (paintedKey.current === key) return;
    return paintAvatarWhenNear(output, () => {
      if (copyAvatarSprite(output, guestPortrait(look, key))) paintedKey.current = key;
    });
  }, [guestTile, look]);

  return (
    <canvas
      ref={canvas}
      className="pixel-avatar"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
