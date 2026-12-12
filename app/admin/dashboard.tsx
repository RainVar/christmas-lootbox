import { ExchangeProvider } from "../exchange-context";
import type { ExchangeId } from "../exchange-id";
import Studio from "../avatars/studio";
import CardSurface from "../card-surface";
import "../avatars/studio.css";
import { hasOrganizerSession } from "./auth";
import LoginForm from "./login-form";

export default async function Dashboard({ exchange }: { exchange: ExchangeId }) {
  if (await hasOrganizerSession()) {
    return (
      <main className="stage studio-stage" data-exchange={exchange}>
        <ExchangeProvider exchange={exchange}>
          <Studio />
        </ExchangeProvider>
      </main>
    );
  }

  return (
    <main className="stage" data-exchange={exchange}>
      <div className="card-frame">
        <CardSurface labelledBy="organizer-title">
          <h1 id="organizer-title">{exchange === "apos" ? "Kiddie Organizer" : "Organizer"}</h1>
          <LoginForm exchange={exchange} />
        </CardSurface>
      </div>
    </main>
  );
}
