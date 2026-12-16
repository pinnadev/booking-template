import "server-only";
import { cookies } from "next/headers";
import { DEMO_NOW_COOKIE, parseDemoNow } from "@/lib/demo-clock";
import { env } from "@/lib/env";

/**
 * The current instant for business rules. Always read the time through this
 * function so a demo can show any moment of a stay with `?at=2027-01-08T15:00+01:00`.
 */
export async function now(): Promise<Date> {
  if (!env().ENABLE_TIME_TRAVEL) return new Date();
  const store = await cookies();
  return parseDemoNow(store.get(DEMO_NOW_COOKIE)?.value) ?? new Date();
}
