"use server";

import { hasOrganizerSession } from "../../admin/auth";
import type { SharedGuestRoster } from "../../guest-roster";
import { checkSharedDraw, openSharedDraw, resetSharedDraw, requireExchangeId, RosterError, StoredDrawError } from "../../roster-storage";

export type DrawIntent = "open" | "reset";
type DrawResult = { roster: SharedGuestRoster } | { roster: null; message: string };

export async function manageDraw(exchangeId: unknown, intent: DrawIntent): Promise<DrawResult> {
  if (!await hasOrganizerSession()) {
    return { roster: null, message: "Sign in at /admin to manage the draw." };
  }
  if (intent !== "open" && intent !== "reset") {
    return { roster: null, message: "Invalid draw action." };
  }
  try {
    const exchange = requireExchangeId(exchangeId);
    if (intent === "reset") {
      return { roster: await resetSharedDraw(exchange) };
    }
    return { roster: await openSharedDraw(exchange) };
  } catch (error) {
    if (error instanceof RosterError) return { roster: null, message: error.message };
    console.error("Couldn’t update the draw.", error instanceof Error ? error.name : "Unknown error");
    return { roster: null, message: "Couldn’t update the draw. Try again." };
  }
}

export async function checkDrawAssignments(exchangeId: unknown): Promise<{ ok: boolean; message: string }> {
  if (!await hasOrganizerSession()) {
    return { ok: false, message: "Sign in at /admin to check the draw." };
  }
  try {
    const count = await checkSharedDraw(requireExchangeId(exchangeId));
    return { ok: true, message: `Draw check passed. All ${count} guests have unique recipients. No self-matches.` };
  } catch (error) {
    if (error instanceof RosterError || error instanceof StoredDrawError) return { ok: false, message: error.message };
    console.error("Couldn’t check the draw.", error instanceof Error ? error.name : "Unknown error");
    return { ok: false, message: "Couldn’t verify the saved draw. Try again." };
  }
}
