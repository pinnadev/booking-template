import {
  ADMIN_ORDER_FILTERS,
  cancelOrder,
  getOrderFeed,
  getSalesStats,
  listOrders,
  markOrderDelivered,
} from "@/server/services/orders";
import type { Localized } from "@/domain/localized";
import { requireAdmin, type Builder } from "../../builder";

import type { CommonTypes } from "../common";

export function defineOrderTypes(builder: Builder, { LocalizedRef, OrderRef }: CommonTypes) {
  const OrderStatusFilter = builder.enumType("OrderStatusFilter", { values: ADMIN_ORDER_FILTERS });

  const TopExtraRef = builder
    .objectRef<{ extraId: string; name: Localized; sold: number; revenueCents: number }>("TopExtra")
    .implement({
      fields: (t) => ({
        extraId: t.exposeID("extraId"),
        name: t.field({ type: LocalizedRef, resolve: (row) => row.name }),
        sold: t.exposeInt("sold"),
        revenueCents: t.exposeInt("revenueCents"),
      }),
    });

  const SalesStatsRef = builder.objectRef<Awaited<ReturnType<typeof getSalesStats>>>("SalesStats").implement({
    fields: (t) => ({
      revenueCents: t.exposeInt("revenueCents"),
      orderCount: t.exposeInt("orderCount"),
      topExtras: t.field({ type: [TopExtraRef], resolve: (stats) => stats.topExtras }),
    }),
  });

  const OrderAlertRef = builder
    .objectRef<{ id: string; number: number; totalCents: number; guestName: string }>("OrderAlert")
    .implement({
      fields: (t) => ({
        id: t.exposeID("id"),
        number: t.exposeInt("number"),
        totalCents: t.exposeInt("totalCents"),
        guestName: t.exposeString("guestName"),
      }),
    });

  const OrderFeedRef = builder.objectRef<Awaited<ReturnType<typeof getOrderFeed>>>("OrderFeed").implement({
    description: "Polled by the back-office to alert on each new order.",
    fields: (t) => ({
      toDeliver: t.exposeInt("toDeliver", { description: "Paid orders not delivered yet." }),
      latest: t.field({
        type: OrderAlertRef,
        nullable: true,
        description: "The last order paid. A higher number than the last one seen is a new order.",
        resolve: (feed) => feed.latest,
      }),
    }),
  });

  builder.queryFields((t) => ({
    orderFeed: t.field({
      type: OrderFeedRef,
      resolve: (_, __, context) => {
        requireAdmin(context);
        return getOrderFeed();
      },
    }),
    orders: t.field({
      type: [OrderRef],
      args: { status: t.arg({ type: OrderStatusFilter, defaultValue: "paid", required: true }) },
      resolve: (_, { status }, context) => {
        requireAdmin(context);
        return listOrders(status);
      },
    }),
    salesStats: t.field({
      type: SalesStatsRef,
      resolve: (_, __, context) => {
        requireAdmin(context);
        return getSalesStats();
      },
    }),
  }));

  builder.mutationFields((t) => ({
    markOrderDelivered: t.field({
      type: OrderRef,
      args: { orderId: t.arg.id({ required: true }) },
      resolve: async (_, { orderId }, context) => {
        requireAdmin(context);
        return { ...(await markOrderDelivered(orderId, context.now)), lines: [] };
      },
    }),
    cancelOrder: t.field({
      type: OrderRef,
      description: "Records that a paid order will not be delivered. Refund it in the Stripe dashboard.",
      args: { orderId: t.arg.id({ required: true }) },
      resolve: async (_, { orderId }, context) => {
        requireAdmin(context);
        return { ...(await cancelOrder(orderId)), lines: [] };
      },
    }),
  }));
}
