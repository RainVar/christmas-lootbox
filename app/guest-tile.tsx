import type { Guest } from "./guest-roster";
import PixelAvatar from "./pixel-avatar";

export default function GuestTile({ name, avatar }: Pick<Guest, "name" | "avatar">) {
  return (
    <span className="guest-tile">
      <span className="guest-portrait" aria-hidden="true">
        {avatar ? <PixelAvatar look={avatar} /> : <span className="guest-initial">{name[0]}</span>}
      </span>
      <span className="guest-name">{name}</span>
    </span>
  );
}
