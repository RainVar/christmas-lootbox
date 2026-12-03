import { getWishlistMinimum, type DrawStatus, type SharedGuestRoster } from "./guest-roster";

export const guestProgressColors = {
  red: { border: "#c66e67", highlight: "#ed9a8d", edge: "#382425", badge: "#613937" },
  amber: { border: "#c09954", highlight: "#e3be77", edge: "#3c3022", badge: "#5d4628" },
  green: { border: "#76a681", highlight: "#a7cba4", edge: "#253b30", badge: "#305440" },
  draw: { border: "#a47b54", highlight: "#c69b6b", edge: "#33281f", badge: "#493425" },
} as const;

const mutedWishlistBorders = { red: "#8d6c66", amber: "#8b7f5e", green: "#6a8571" } as const;

export type GuestProgressBadge = {
  label: string;
  tone: keyof typeof guestProgressColors;
  highlightBorder?: boolean;
  mutedBorder?: string;
};
export type GuestProgressView = "wishlist" | "draw";

export function guestProgressLabel(view: GuestProgressView, drawStatus?: DrawStatus) {
  if (view === "wishlist") return "Wishlists";
  if (drawStatus && drawStatus !== "open") return "Draw not started";
  return "Haven’t drawn";
}

export function guestProgressBadges(roster: SharedGuestRoster, view: GuestProgressView) {
  const badges = new Map<string, GuestProgressBadge>();
  if (view === "draw") {
    if (roster.drawStatus !== "open" || !roster.pendingDrawGuestIds) return null;
    for (const id of roster.pendingDrawGuestIds) {
      badges.set(id, { label: "Haven’t drawn", tone: "draw", highlightBorder: true });
    }
    return badges;
  }

  const minimum = getWishlistMinimum(roster);
  for (const { id, wishlist } of roster.guests) {
    const count = wishlist?.filter((idea) => idea.trim()).length ?? 0;
    if (count >= minimum) continue;
    const tone = count * 3 < minimum ? "red" : count * 3 < minimum * 2 ? "amber" : "green";
    badges.set(id, count === 0
      ? { label: "No wishlist", tone, highlightBorder: true }
      : { label: `Add ${minimum - count} more`, tone, mutedBorder: mutedWishlistBorders[tone] });
  }
  return badges;
}
