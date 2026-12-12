import { connection } from "next/server";
import { setTimeout as wait } from "node:timers/promises";
import { isDrawOpen } from "./draw-config";
import Exchange from "./exchange";
import { ExchangeProvider } from "./exchange-context";
import type { ExchangeId } from "./exchange-id";
import { readSharedRoster } from "./roster-storage";

export default async function ExchangeLanding({ exchange }: { exchange: ExchangeId }) {
  await connection();
  const rosterRequest = readSharedRoster(exchange).catch((error: unknown) => {
    console.error("Couldn’t load the initial guest roster.", error instanceof Error ? error.name : "Unknown error");
    return undefined;
  });
  const deadline = new AbortController();
  const initialRoster = await Promise.race([
    rosterRequest,
    wait(250, undefined, { signal: deadline.signal }),
  ]);
  deadline.abort();

  return (
    <main className="stage" data-exchange={exchange}>
      <ExchangeProvider exchange={exchange}>
        <Exchange demoDrawOpen={exchange === "main" && isDrawOpen()} initialRoster={initialRoster}
          pendingRoster={initialRoster === undefined ? rosterRequest : undefined} />
      </ExchangeProvider>
    </main>
  );
}
