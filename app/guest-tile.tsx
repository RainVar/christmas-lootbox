import type { Guest } from "./guest-roster";
import PixelAvatar from "./pixel-avatar";

export default function GuestTile({ name, avatar, status, complete }: Pick<Guest, "name" | "avatar"> & {
  status?: string;
  complete?: boolean;
}) {
  return (
    <span className="guest-tile" data-progress-complete={complete || undefined}>
      <span className="guest-portrait" aria-hidden="true">
        {avatar ? <PixelAvatar look={avatar} placement="guestTile" /> : <span className="guest-initial">{name[0]}</span>}
      </span>
      <span className="guest-name">{name}</span>
      {status && <span className="guest-tile-status">{status}</span>}
    </span>
  );
}
