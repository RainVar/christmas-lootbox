import { connection } from "next/server";
import { setTimeout as wait } from "node:timers/promises";
import { isDrawOpen } from "./draw-config";
import Exchange from "./exchange";
import { readSharedRoster } from "./roster-storage";

export default async function Home() {
  await connection();
  const rosterRequest = readSharedRoster().catch((error: unknown) => {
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
    <main className="stage">
      <Exchange demoDrawOpen={isDrawOpen()} initialRoster={initialRoster}
        pendingRoster={initialRoster === undefined ? rosterRequest : undefined} />
    </main>
  );
}
