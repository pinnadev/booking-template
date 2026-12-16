/**
 * Demo only: with ENABLE_TIME_TRAVEL, `?at=2027-01-08T15:00+01:00` replaces the
 * clock and `?at=now` resets it. The proxy writes the cookie, `server/clock.ts`
 * reads it. No Node-only import here: the proxy uses it too.
 */
export const DEMO_NOW_COOKIE = "ga_demo_now";

export function parseDemoNow(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
