import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, max, sql } from "drizzle-orm";
import { DomainError } from "@/domain/errors";
import { orderLineInputSchema, quoteLine, type OrderLineInput } from "@/domain/extras";
import { localize, type Locale } from "@/domain/localized";
import { env } from "@/lib/env";
import { db } from "@/server/db/client";
import { extras, orderLines, orders, type OrderStatus } from "@/server/db/schema";
import { createCheckoutSession, isPaymentConfigured, PaymentsNotConfiguredError } from "@/server/integrations/stripe";
import { findReservationByToken } from "./guest";

export class InvalidOrderError extends DomainError<"INVALID_ORDER"> {
  constructor(message: string) {
    super("INVALID_ORDER", message);
  }
}

/** Order statuses the back-office lists. Unpaid carts (`pendingPayment`) are not orders yet. */
export const ADMIN_ORDER_FILTERS = ["paid", "delivered", "cancelled"] as const;
export type AdminOrderFilter = (typeof ADMIN_ORDER_FILTERS)[number];

/**
 * Turns the guest's cart into an order waiting for payment and opens a Stripe
 * Checkout session. Prices and deadlines are computed here, never taken from
 * the browser. The order is confirmed later by the Stripe webhook (business rule 2).
 */
export async function startCheckout(params: { token: string; lines: OrderLineInput[]; locale: Locale; now: Date }) {
  if (!isPaymentConfigured()) throw new PaymentsNotConfiguredError();
  if (params.lines.length === 0) throw new InvalidOrderError("The cart is empty");

  const reservation = await findReservationByToken(params.token);
  const lines = params.lines.map((line) => orderLineInputSchema.parse(line));
  const catalogue = await db()
    .select()
    .from(extras)
    .where(
      and(
        eq(extras.propertyId, reservation.propertyId),
        inArray(
          extras.id,
          lines.map((line) => line.extraId),
        ),
      ),
    );

  const quoted = lines.map((input) => {
    const extra = catalogue.find((candidate) => candidate.id === input.extraId);
    if (!extra) throw new InvalidOrderError(`Unknown extra ${input.extraId}`);
    return { extra, input, ...quoteLine(extra, reservation, input, params.now) };
  });
  const totalCents = quoted.reduce((sum, line) => sum + line.totalCents, 0);

  const order = await db().transaction(async (tx) => {
    const [{ last }] = await tx.select({ last: max(orders.number) }).from(orders);
    const [created] = await tx
      .insert(orders)
      .values({ number: (last ?? 0) + 1, reservationId: reservation.id, totalCents })
      .returning();
    await tx.insert(orderLines).values(
      quoted.map((line) => ({
        orderId: created.id,
        extraId: line.extra.id,
        serviceDay: line.serviceDay,
        details: line.input,
        totalCents: line.totalCents,
      })),
    );
    return created;
  });

  const guestUrl = `${env().APP_URL}/${params.locale}/g/${params.token}`;
  let session: { id: string; url: string };
  try {
    session = await createCheckoutSession({
      orderId: order.id,
      lines: quoted.map((line) => ({ name: localize(line.extra.name, params.locale), totalCents: line.totalCents })),
      customerEmail: reservation.guestEmail,
      locale: params.locale,
      successUrl: `${guestUrl}/extras/orders?paid=${order.id}`,
      cancelUrl: `${guestUrl}/cart`,
    });
  } catch (error) {
    // No payment page, so this order can never be paid: close it instead of leaving it pending forever.
    await db().update(orders).set({ status: "cancelled" }).where(eq(orders.id, order.id));
    throw error;
  }
  await db().update(orders).set({ stripeSessionId: session.id }).where(eq(orders.id, order.id));

  return { orderId: order.id, checkoutUrl: session.url };
}

/**
 * Called by the Stripe webhook. Idempotent: Stripe may deliver the same event twice.
 * The order is confirmed only if Stripe collected exactly its total, in euros.
 * Returns false when nothing matched (unknown session, wrong amount, already paid).
 */
export async function markOrderPaid(params: {
  orderId: string;
  stripeSessionId: string;
  amountCents: number | null;
  currency: string | null;
  paidAt: Date;
}): Promise<boolean> {
  if (params.amountCents === null || params.currency?.toLowerCase() !== "eur") return false;
  const updated = await db()
    .update(orders)
    .set({ status: "paid", paidAt: params.paidAt })
    .where(
      and(
        eq(orders.id, params.orderId),
        eq(orders.stripeSessionId, params.stripeSessionId),
        eq(orders.totalCents, params.amountCents),
        eq(orders.status, "pendingPayment"),
      ),
    )
    .returning({ id: orders.id });
  return updated.length > 0;
}

export async function markOrderDelivered(orderId: string, now: Date) {
  const [updated] = await db()
    .update(orders)
    .set({ status: "delivered", deliveredAt: now })
    .where(and(eq(orders.id, orderId), eq(orders.status, "paid")))
    .returning();
  if (!updated) throw new InvalidOrderError("Only a paid order can be marked as delivered");
  return updated;
}

/**
 * The concierge cancels a paid order (the guest changed plans, the provider cannot come).
 * The refund itself is made in the Stripe dashboard: the order only records the decision.
 */
export async function cancelOrder(orderId: string) {
  const [updated] = await db()
    .update(orders)
    .set({ status: "cancelled" })
    .where(and(eq(orders.id, orderId), eq(orders.status, "paid")))
    .returning();
  if (!updated) throw new InvalidOrderError("Only a paid order can be cancelled");
  return updated;
}

const orderDetails = {
  reservation: { with: { property: { columns: { name: true } } } },
  lines: { with: { extra: { with: { provider: true } } } },
} as const;

/**
 * Orders the concierge works on. To deliver: soonest service first. Others: latest payment first.
 * Each line carries its extra and the provider who delivers it.
 */
export async function listOrders(status: AdminOrderFilter) {
  const rows = await db().query.orders.findMany({
    where: eq(orders.status, status),
    with: orderDetails,
    orderBy: status === "paid" ? asc(orders.paidAt) : desc(orders.paidAt),
  });
  if (status !== "paid") return rows;
  const firstDay = (order: (typeof rows)[number]) =>
    order.lines.map((line) => line.serviceDay).sort()[0] ?? "9999-12-31";
  return rows.sort((a, b) => firstDay(a).localeCompare(firstDay(b)));
}

/** Paid orders with a line on one of these Paris days, for the dashboard. */
export async function listOrdersToDeliver(days: string[]) {
  const rows = await db().query.orders.findMany({ where: eq(orders.status, "paid"), with: orderDetails });
  return rows
    .map((order) => ({ ...order, lines: order.lines.filter((line) => days.includes(line.serviceDay)) }))
    .filter((order) => order.lines.length > 0);
}

export async function countOrders(status: OrderStatus) {
  const [{ total }] = await db()
    .select({ total: sql<number>`count(*)` })
    .from(orders)
    .where(eq(orders.status, status));
  return total;
}

/** Revenue and best sellers from paid and delivered orders. */
export async function getSalesStats() {
  const confirmed = inArray(orders.status, ["paid", "delivered"]);
  const [totals] = await db()
    .select({ revenueCents: sql<number>`coalesce(sum(${orders.totalCents}), 0)`, orderCount: sql<number>`count(*)` })
    .from(orders)
    .where(confirmed);
  const topExtras = await db()
    .select({
      extraId: orderLines.extraId,
      name: extras.name,
      sold: sql<number>`count(*)`,
      revenueCents: sql<number>`sum(${orderLines.totalCents})`,
    })
    .from(orderLines)
    .innerJoin(orders, eq(orderLines.orderId, orders.id))
    .innerJoin(extras, eq(orderLines.extraId, extras.id))
    .where(confirmed)
    .groupBy(orderLines.extraId)
    .orderBy(desc(sql`sum(${orderLines.totalCents})`));
  return { ...totals, topExtras };
}

/**
 * What the back-office polls to raise an alert: how many orders wait for delivery,
 * and the last order paid (its number tells the browser whether it is new).
 */
export async function getOrderFeed() {
  const [toDeliver, latest] = await Promise.all([
    countOrders("paid"),
    db().query.orders.findFirst({
      where: isNotNull(orders.paidAt),
      orderBy: desc(orders.paidAt),
      columns: { id: true, number: true, totalCents: true, paidAt: true },
      with: { reservation: { columns: { guestName: true } } },
    }),
  ]);
  return {
    toDeliver: Number(toDeliver),
    latest: latest
      ? { id: latest.id, number: latest.number, totalCents: latest.totalCents, guestName: latest.reservation.guestName }
      : null,
  };
}
