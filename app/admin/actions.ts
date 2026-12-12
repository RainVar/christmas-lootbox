"use server";

import { isExchangeId, organizerPage } from "../exchange-id";
import { redirect } from "next/navigation";
import { clearOrganizerSession, signInOrganizer } from "./auth";

export async function logIn(exchange: unknown, _previous: string | null, formData: FormData) {
  if (!isExchangeId(exchange)) return "Unknown exchange.";
  try {
    const message = await signInOrganizer(formData.get("pin"));
    if (message) return message;
  } catch (error) {
    console.error("Organizer sign-in failed.", error instanceof Error ? error.name : "Unknown error");
    return "Couldn’t sign in. Try again.";
  }
  redirect(organizerPage(exchange));
}

export async function logOut(exchange: unknown) {
  if (!isExchangeId(exchange)) throw new Error("Unknown exchange.");
  await clearOrganizerSession();
  redirect(organizerPage(exchange));
}
