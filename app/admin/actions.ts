"use server";

import { redirect } from "next/navigation";
import { clearOrganizerSession, signInOrganizer } from "./auth";

export async function logIn(_previous: string | null, formData: FormData) {
  try {
    const message = await signInOrganizer(formData.get("pin"));
    if (message) return message;
  } catch (error) {
    console.error("Organizer sign-in failed.", error instanceof Error ? error.name : "Unknown error");
    return "Couldn’t sign in. Try again.";
  }
  redirect("/admin");
}

export async function logOut() {
  await clearOrganizerSession();
  redirect("/admin");
}
