import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

const proofPattern = /^([0-9a-f]{32})\.([0-9a-f]{64})$/;
export type StoredDrawCodes = [guestId: string, proof: string][];

function digest(code: string, salt: string) {
  return createHash("sha256").update(`${salt}:${code}`).digest();
}

export function matchesDrawCode(code: string, proof: string) {
  const parts = proofPattern.exec(proof);
  return Boolean(parts && timingSafeEqual(digest(code, parts[1]), Buffer.from(parts[2], "hex")));
}

export function createDrawCode(previous?: string) {
  let code: string;
  do {
    code = String(randomInt(10_000)).padStart(4, "0");
  } while (previous && matchesDrawCode(code, previous));
  const salt = randomBytes(16).toString("hex");
  return { code, proof: `${salt}.${digest(code, salt).toString("hex")}` };
}

export function parseDrawCodes(value: unknown, pulled: readonly string[] = []): StoredDrawCodes {
  if (!Array.isArray(value)) throw new Error("Invalid stored draw codes.");
  const remaining = new Set(pulled);
  return value.map((entry) => {
    if (!Array.isArray(entry) || entry.length !== 2) throw new Error("Invalid stored draw code.");
    const [id, proof] = entry;
    if (typeof id !== "string" || !remaining.delete(id) || typeof proof !== "string" || !proofPattern.test(proof)) {
      throw new Error("Invalid stored draw code.");
    }
    return [id, proof];
  });
}
