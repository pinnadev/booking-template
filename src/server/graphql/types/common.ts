import type { ExtraKind } from "@/domain/extras";
import { EXTRA_KINDS } from "@/domain/extras";
import type { Localized } from "@/domain/localized";
import { LOCALES } from "@/domain/localized";
import type { StayPhase } from "@/domain/stay";
import type { Extra, Order, OrderLine } from "@/server/db/schema";
import { type Builder } from "../builder";

export function defineCommonTypes(builder: Builder) {
  const LocaleEnum = builder.enumType("Locale", { values: LOCALES });

  const StayPhaseEnum = builder.enumType("StayPhase", {
    values: [
      "upcoming",
      "dayBeforeArrival",
      "arrivalDay",
      "checkedIn",
      "duringStay",
      "dayBeforeDeparture",
      "departureDay",
      "ended",
    ] satisfies StayPhase[],
  });

  const ExtraKindEnum = builder.enumType("ExtraKind", { values: EXTRA_KINDS });

  const OrderStatusEnum = builder.enumType("OrderStatus", {
    values: ["pendingPayment", "paid", "delivered", "cancelled"] as const,
  });

  const LocalizedRef = builder.objectRef<Localized>("LocalizedText").implement({
    fields: (t) => ({ fr: t.exposeString("fr"), en: t.exposeString("en") }),
  });

  const ExtraRef = builder.objectRef<Extra & { bookableUntil?: Date | null }>("Extra").implement({
    fields: (t) => ({
      id: t.exposeID("id"),
      slug: t.exposeString("slug"),
      kind: t.field({ type: ExtraKindEnum, resolve: (extra) => extra.kind as ExtraKind }),
      name: t.field({ type: LocalizedRef, resolve: (extra) => extra.name }),
      description: t.field({ type: LocalizedRef, resolve: (extra) => extra.description }),
      imageUrl: t.exposeString("imageUrl", { nullable: true }),
      pricing: t.field({ type: "JSON", resolve: (extra) => extra.pricing }),
      includes: t.field({ type: [ExtraKindEnum], resolve: (extra) => extra.includes ?? [] }),
      bookableUntil: t.field({
        type: "DateTime",
        nullable: true,
        description: "Next booking deadline during the stay. Null when the extra can no longer be booked.",
        resolve: (extra) => extra.bookableUntil ?? null,
      }),
    }),
  });

  const OrderLineRef = builder.objectRef<OrderLine & { extra: Extra }>("OrderLine").implement({
    fields: (t) => ({
      id: t.exposeID("id"),
      serviceDay: t.exposeString("serviceDay"),
      totalCents: t.exposeInt("totalCents"),
      details: t.field({ type: "JSON", resolve: (line) => line.details }),
      extra: t.field({ type: ExtraRef, resolve: (line) => line.extra }),
    }),
  });

  const OrderRef = builder
    .objectRef<
      Order & { lines: (OrderLine & { extra: Extra })[]; reservation?: { reference: string; guestName: string } }
    >("Order")
    .implement({
      fields: (t) => ({
        id: t.exposeID("id"),
        number: t.exposeInt("number"),
        status: t.field({ type: OrderStatusEnum, resolve: (order) => order.status }),
        totalCents: t.exposeInt("totalCents"),
        paidAt: t.field({ type: "DateTime", nullable: true, resolve: (order) => order.paidAt }),
        deliveredAt: t.field({ type: "DateTime", nullable: true, resolve: (order) => order.deliveredAt }),
        lines: t.field({ type: [OrderLineRef], resolve: (order) => order.lines }),
        reservationReference: t.string({ nullable: true, resolve: (order) => order.reservation?.reference ?? null }),
        guestName: t.string({ nullable: true, resolve: (order) => order.reservation?.guestName ?? null }),
      }),
    });

  return { LocaleEnum, StayPhaseEnum, ExtraKindEnum, OrderStatusEnum, LocalizedRef, ExtraRef, OrderLineRef, OrderRef };
}

export type CommonTypes = ReturnType<typeof defineCommonTypes>;
