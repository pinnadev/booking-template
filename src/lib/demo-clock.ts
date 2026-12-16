import { parisDateTime } from "./time";

/**
 * Demo only: with ENABLE_TIME_TRAVEL, `?at=2027-01-08T15:00` (Paris time) replaces the
 * clock and `?at=now` resets it. The proxy writes the cookie, `server/clock.ts`
 * reads it. No Node-only import here: the proxy uses it too.
 */
export const DEMO_NOW_COOKIE = "ga_demo_now";

const PARIS_WALL_CLOCK = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?$/;

/**
 * Accepts a Paris day or wall-clock time (`2027-01-08`, `2027-01-08T15:00`), or any
 * date with an offset. In a URL a `+` reads as a space, so `…T15:00+01:00` typed in
 * the address bar arrives as `…T15:00 01:00`: the `+` is put back.
 */
export function parseDemoNow(value: string | null | undefined): Date | null {
  if (!value) return null;
  const text = value.trim().replace(/ (\d{2}:?\d{2})$/, "+$1");
  const wallClock = PARIS_WALL_CLOCK.exec(text);
  const date = wallClock ? parisDateTime(wallClock[1], wallClock[2] ?? "12:00") : new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}
