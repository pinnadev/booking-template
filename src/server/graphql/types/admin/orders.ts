import {
  ADMIN_ORDER_FILTERS,
  cancelOrder,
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

  builder.queryFields((t) => ({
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
