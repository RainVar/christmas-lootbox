"use client";

import { useEffect, useRef } from "react";
import type { AvatarLook } from "./avatar-options";
import { avatarBackgroundHeight, avatarBackgroundWidth, paintAvatarBackground } from "./avatar-backgrounds";
import { avatarPortraitKey, copyAvatarSprite, guestPortrait, guestPortraitSize, paintAvatarWhenNear, spriteSize } from "./avatar-sprites";
import { paintAvatar } from "./pixel-art";

export default function PixelAvatar({ look, label, guestTile = false }: { look: AvatarLook; label?: string; guestTile?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const paintedKey = useRef<string | null>(null);
  const size = guestTile ? guestPortraitSize : spriteSize;
  const { background } = look;

  useEffect(() => {
    const output = backdrop.current;
    if (!output) return;

    return paintAvatarWhenNear(output, () => {
      const context = output.getContext("2d");
      if (context) paintAvatarBackground(context, background, 0, 0, output.width, output.height);
    });
  }, [guestTile, background]);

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
    <>
      {guestTile && background !== "default" && (
        <canvas ref={backdrop} className="guest-avatar-background"
          width={avatarBackgroundWidth} height={avatarBackgroundHeight} aria-hidden="true" />
      )}
      <canvas
        ref={canvas}
        className="pixel-avatar"
        width={size}
        height={size}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      />
    </>
  );
}
