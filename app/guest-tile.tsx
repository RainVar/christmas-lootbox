import type { Guest } from "./guest-roster";
import PixelAvatar from "./pixel-avatar";

export default function GuestTile({ name, avatar, status }: Pick<Guest, "name" | "avatar"> & { status?: string }) {
  return (
    <span className="guest-tile">
      <span className="guest-portrait" aria-hidden="true">
        {avatar ? <PixelAvatar look={avatar} guestTile /> : <span className="guest-initial">{name[0]}</span>}
      </span>
      <span className="guest-name">{name}</span>
      {status && <span className="guest-tile-status">{status}</span>}
    </span>
  );
}
