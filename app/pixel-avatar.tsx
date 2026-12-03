"use client";

import { memo, useEffect, useRef } from "react";
import type { AvatarLook } from "./avatar-options";
import { paintAvatarBackground, paintProfileAvatarBackground } from "./avatar-backgrounds";
import { avatarBackgroundHeight, avatarBackgroundWidth } from "./avatar-drawing";
import { avatarPortraitKey, copyAvatarSprite, guestPortrait, guestPortraitSize, observeGuestCanvas, spriteSize } from "./avatar-sprites";
import { paintAvatar } from "./pixel-art";

type PixelAvatarProps = {
  look: AvatarLook;
  label?: string;
  placement?: "profile" | "guestTile";
};

function PixelAvatar({ look, label, placement }: PixelAvatarProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const guestTile = placement === "guestTile";
  const profile = placement === "profile";
  // The tile reserves space in CSS and allocates its canvas when it nears the viewport.
  const size = guestTile ? 0 : spriteSize;
  const { background, backgroundPixels } = look;

  useEffect(() => {
    const output = backdrop.current;
    if (guestTile || !output || background === "default") return;
    const context = output.getContext("2d");
    if (context) paintProfileAvatarBackground(context, { background, backgroundPixels });
  }, [guestTile, profile, background, backgroundPixels]);

  useEffect(() => {
    const output = canvas.current;
    if (!output) return;
    if (!guestTile) {
      const context = output.getContext("2d");
      if (context) paintAvatar(context, look, !profile);
      return;
    }

    const background = backdrop.current;
    const key = avatarPortraitKey(look);
    let painted = false;
    return observeGuestCanvas(output.parentElement ?? output, () => {
      if (painted) return;
      if (!output.width) output.width = output.height = guestPortraitSize;
      if (background) {
        if (!background.width) {
          background.width = avatarBackgroundWidth;
          background.height = avatarBackgroundHeight;
        }
        const context = background.getContext("2d");
        if (context) paintAvatarBackground(context, look, 0, 0, background.width, background.height);
      }
      painted = copyAvatarSprite(output, guestPortrait(look, key));
    }, () => {
      if (!output.width) return;
      output.width = output.height = 0;
      if (background) background.width = background.height = 0;
      painted = false;
    });
  }, [guestTile, profile, look]);

  const layers = (
    <>
      {placement && background !== "default" && (
        <canvas ref={backdrop} className={profile ? "profile-avatar-background" : "guest-avatar-background"}
          width={guestTile ? 0 : avatarBackgroundWidth} height={guestTile ? 0 : avatarBackgroundHeight}
          aria-hidden="true" />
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

export default memo(PixelAvatar, (previous, next) => {
  if (previous.label !== next.label || previous.placement !== next.placement) return false;
  if (previous.look === next.look) return true;
  return next.placement === "guestTile" &&
    previous.look.background === next.look.background &&
    previous.look.backgroundPixels === next.look.backgroundPixels &&
    avatarPortraitKey(previous.look) === avatarPortraitKey(next.look);
});
