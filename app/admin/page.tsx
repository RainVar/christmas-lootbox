import type { Metadata } from "next";
import Studio from "../avatars/studio";
import CardSurface from "../card-surface";
import "../avatars/studio.css";
import { hasOrganizerSession } from "./auth";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Organizer | Manito Manita",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (await hasOrganizerSession()) {
    return (
      <main className="stage studio-stage">
        <Studio />
      </main>
    );
  }

  return (
    <main className="stage">
      <div className="card-frame">
        <CardSurface labelledBy="organizer-title">
          <h1 id="organizer-title">Organizer</h1>
          <LoginForm />
        </CardSurface>
      </div>
    </main>
  );
}
