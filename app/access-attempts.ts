import "server-only";
import type { Redis } from "@upstash/redis";

const incrementWithExpiry = `
  local attempts = redis.call("INCR", KEYS[1])
  if attempts == 1 then redis.call("EXPIRE", KEYS[1], ARGV[1]) end
  return attempts
`;

export function countWindowedAttempt(redis: Redis, key: string, seconds: number) {
  return redis.eval<string[], number>(incrementWithExpiry, [key], [String(seconds)]);
}
