import "server-only";
import { headers } from "next/headers";

/**
 * Fixed-window counter kept in memory. Enough for one Node process (the app is
 * deployed as a single instance); behind several instances, move it to a shared store.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}

/** Counts one hit on `key`. Returns false once `limit` hits happened within `windowMs`. */
export function hit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

/** Forgets `key`, e.g. after a successful login. */
export function reset(key: string): void {
  buckets.delete(key);
}

/** Client address as seen by the reverse proxy (first `x-forwarded-for` entry), or "unknown". */
export function clientIp(source: Headers): string {
  return source.get("x-forwarded-for")?.split(",")[0]?.trim() || source.get("x-real-ip")?.trim() || "unknown";
}

export async function requestIp(): Promise<string> {
  return clientIp(await headers());
}
