import { TZDate } from "@date-fns/tz";
import { addDays, format } from "date-fns";

/** Every date shown to guests and staff is expressed in Paris time (business rule 3). */
export const APP_TIME_ZONE = "Europe/Paris";

/** Calendar day of an instant in Paris, as `yyyy-MM-dd`. Comparing these strings compares days. */
export function parisDay(instant: Date): string {
  return format(new TZDate(instant, APP_TIME_ZONE), "yyyy-MM-dd");
}

/** The Paris calendar day `days` after (or before, if negative) the day of `instant`. */
export function parisDayOffset(instant: Date, days: number): string {
  return format(addDays(new TZDate(instant, APP_TIME_ZONE), days), "yyyy-MM-dd");
}

/** Builds the UTC instant of a Paris wall-clock time, e.g. `parisDateTime("2027-01-08", "16:00")`. */
export function parisDateTime(day: string, time: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(new TZDate(year, month - 1, date, hours, minutes, APP_TIME_ZONE).getTime());
}

/**
 * A `Date` to pass to a formatter for a Paris calendar day (`yyyy-MM-dd`).
 * Noon UTC falls on the same day in Paris all year, so the day never shifts.
 */
export function dayAsDate(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

/** `HH:mm`, 24-hour clock. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
/** `yyyy-MM-dd`. */
export const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
