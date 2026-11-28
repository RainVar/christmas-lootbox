"use server";

import { hasOrganizerSession } from "../../admin/auth";
import type { SharedGuestRoster } from "../../guest-roster";
import { openSharedDraw, resetSharedDraw, RosterError } from "../../roster-storage";

export type DrawIntent = "open" | "reset";
type DrawResult = { roster: SharedGuestRoster } | { roster: null; message: string };

export async function manageDraw(intent: DrawIntent): Promise<DrawResult> {
  if (!await hasOrganizerSession()) {
    return { roster: null, message: "Sign in at /admin to manage the draw." };
  }
  if (intent !== "open" && intent !== "reset") {
    return { roster: null, message: "Invalid draw action." };
  }
  try {
    if (intent === "reset") {
      return { roster: await resetSharedDraw() };
    }
    return { roster: await openSharedDraw() };
  } catch (error) {
    if (error instanceof RosterError) return { roster: null, message: error.message };
    console.error("Couldn’t update the draw.", error instanceof Error ? error.name : "Unknown error");
    return { roster: null, message: "Couldn’t update the draw. Try again." };
  }
}
