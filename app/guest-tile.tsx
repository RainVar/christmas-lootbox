import { memo, type CSSProperties } from "react";
import { guestProgressColors, type GuestProgressBadge } from "./guest-progress";
import type { Guest } from "./guest-roster";
import PixelAvatar from "./pixel-avatar";

function GuestTile({ name, avatar, status, complete }: Pick<Guest, "name" | "avatar"> & {
  status?: GuestProgressBadge;
  complete?: boolean;
}) {
  const colors = status && guestProgressColors[status.tone];
  const style = colors && {
    "--guest-progress-border": colors.border,
    "--guest-progress-highlight": colors.highlight,
    "--guest-progress-edge": colors.edge,
    "--guest-progress-badge": colors.badge,
    "--guest-progress-muted-border": status?.mutedBorder,
  } as CSSProperties;
  return (
    <span className="guest-tile" data-progress-muted={Boolean(complete || status?.mutedBorder) || undefined}
      data-progress-highlight={status?.highlightBorder || undefined} style={style}>
      <span className="guest-portrait" aria-hidden="true">
        {avatar ? <PixelAvatar look={avatar} placement="guestTile" /> : <span className="guest-initial">{name[0]}</span>}
      </span>
      <span className="guest-name">{name}</span>
      {status && <span className="guest-tile-status">{status.label}</span>}
    </span>
  );
}

export default memo(GuestTile);
