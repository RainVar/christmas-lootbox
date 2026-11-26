import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { getRedis } from "../roster-storage";

const cookieName = "manito-organizer";
const sessionSeconds = 8 * 60 * 60;
const attemptLimit = 6;
const attemptWindowSeconds = 15 * 60;
const countAttempt = `
  local attempts = redis.call("INCR", KEYS[1])
  if attempts == 1 then redis.call("EXPIRE", KEYS[1], ARGV[1]) end
  return attempts
`;

function adminConfig() {
  const pin = process.env.MANITO_MANITA_ADMIN_PIN?.trim();
  const secret = process.env.MANITO_MANITA_DRAW_ADMIN_KEY?.trim();
  return pin && /^\d{8,12}$/.test(pin) && secret && secret.length >= 32 ? { pin, secret } : null;
}

function signSession(expires: string, config: { pin: string; secret: string }) {
  return createHmac("sha256", config.secret).update(`organizer:${config.pin}:${expires}`).digest();
}

export async function hasOrganizerSession() {
  const value = (await cookies()).get(cookieName)?.value ?? "";
  const config = adminConfig();
  if (!config) return false;
  const session = /^(\d{1,13})\.([0-9a-f]{64})$/.exec(value);
  if (!session || Number(session[1]) <= Date.now()) return false;
  return timingSafeEqual(signSession(session[1], config), Buffer.from(session[2], "hex"));
}

export async function signInOrganizer(pin: FormDataEntryValue | null) {
  const config = adminConfig();
  if (!config) return "Organizer access is unavailable.";
  if (typeof pin !== "string" || !/^\d{8,12}$/.test(pin)) return "Enter a PIN of 8 to 12 digits.";

  const redis = getRedis();
  if (!redis) return "Organizer access is unavailable.";
  // Vercel supplies this header at its edge. Other hosts share a single attempt limit.
  const client = process.env.VERCEL === "1"
    ? (await headers()).get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown"
    : "local";
  const clientKey = createHmac("sha256", config.secret).update(client).digest("hex");
  const attemptKey = `santa-shuffle:organizer-attempts:${clientKey}`;
  const attempts = await redis.eval<string[], number>(countAttempt, [attemptKey], [String(attemptWindowSeconds)]);
  if (attempts > attemptLimit) return "Too many PIN attempts. Try again in 15 minutes.";

  const expected = createHash("sha256").update(config.pin).digest();
  const submitted = createHash("sha256").update(pin).digest();
  if (!timingSafeEqual(expected, submitted)) return "That PIN is incorrect.";

  await redis.del(attemptKey);
  const expires = String(Date.now() + sessionSeconds * 1000);
  const signed = signSession(expires, config).toString("hex");
  (await cookies()).set(cookieName, `${expires}.${signed}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: sessionSeconds,
  });
  return null;
}

export async function clearOrganizerSession() {
  (await cookies()).delete(cookieName);
}
