"use client";

import { useEffect, useRef } from "react";
import type { AvatarLook } from "./avatar-options";
import { paintAvatarBackground, paintProfileAvatarBackground } from "./avatar-backgrounds";
import { avatarBackgroundHeight, avatarBackgroundWidth } from "./avatar-drawing";
import { avatarPortraitKey, copyAvatarSprite, guestPortrait, guestPortraitSize, paintAvatarWhenNear, spriteSize } from "./avatar-sprites";
import { paintAvatar } from "./pixel-art";

export default function PixelAvatar({ look, label, placement }: {
  look: AvatarLook;
  label?: string;
  placement?: "profile" | "guestTile";
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const paintedKey = useRef<string | null>(null);
  const guestTile = placement === "guestTile";
  const profile = placement === "profile";
  const size = guestTile ? guestPortraitSize : spriteSize;
  const { background, backgroundPixels } = look;

  useEffect(() => {
    const output = backdrop.current;
    if (!output || background === "default") return;

    const paint = () => {
      const context = output.getContext("2d");
      if (!context) return;
      const selection = { background, backgroundPixels };
      if (profile) paintProfileAvatarBackground(context, selection);
      else paintAvatarBackground(context, selection, 0, 0, output.width, output.height);
    };
    if (guestTile) return paintAvatarWhenNear(output, paint);
    paint();
  }, [guestTile, profile, background, backgroundPixels]);

  useEffect(() => {
    const output = canvas.current;
    if (!output) return;
    if (!guestTile) {
      const context = output.getContext("2d");
      if (context) paintAvatar(context, look, !profile);
      paintedKey.current = null;
      return;
    }

    const key = avatarPortraitKey(look);
    if (paintedKey.current === key) return;
    return paintAvatarWhenNear(output, () => {
      if (copyAvatarSprite(output, guestPortrait(look, key))) paintedKey.current = key;
    });
  }, [guestTile, profile, look]);

  const layers = (
    <>
      {placement && background !== "default" && (
        <canvas ref={backdrop} className={profile ? "profile-avatar-background" : "guest-avatar-background"}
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
  return profile ? <span className="profile-portrait">{layers}</span> : layers;
}
