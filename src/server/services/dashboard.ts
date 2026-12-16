import "server-only";
import { parisDay, parisDayOffset } from "@/lib/time";
import { countOrders, listOrdersToDeliver } from "./orders";
import { listMovementsOn } from "./reservations";

/** What the concierge needs first thing in the morning: who arrives, who leaves, what to deliver. */
export async function getDashboard(now: Date) {
  const today = parisDay(now);
  const tomorrow = parisDayOffset(now, 1);
  const [movements, toDeliver, paidCount] = await Promise.all([
    listMovementsOn(today),
    listOrdersToDeliver([today, tomorrow]),
    countOrders("paid"),
  ]);
  return { today, tomorrow, ...movements, toDeliver, paidCount };
}
