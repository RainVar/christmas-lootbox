"use server";

import { hasOrganizerSession } from "../../admin/auth";
import type { SharedGuestRoster } from "../../guest-roster";
import { openSharedDraw, readSharedDrawMatches, resetSharedDraw, RosterError } from "../../roster-storage";

export type DrawIntent = "open" | "reset";
type DrawResult = { roster: SharedGuestRoster } | { roster: null; message: string };
export type DrawMatchesResult = { matches: Awaited<ReturnType<typeof readSharedDrawMatches>> } | { matches: null; message: string };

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

export async function loadDrawMatches(): Promise<DrawMatchesResult> {
  if (!await hasOrganizerSession()) {
    return { matches: null, message: "Sign in at /admin to view draw matches." };
  }
  try {
    return { matches: await readSharedDrawMatches() };
  } catch (error) {
    if (error instanceof RosterError) return { matches: null, message: error.message };
    console.error("Couldn’t load draw matches.", error instanceof Error ? error.name : "Unknown error");
    return { matches: null, message: "Couldn’t load draw matches. Try again." };
  }
}
