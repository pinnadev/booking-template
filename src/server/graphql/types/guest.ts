import { orderLineInputSchema } from "@/domain/extras";
import {
  confirmCheckIn,
  confirmCheckOut,
  getGuestView,
  listGuestOrders,
  type AccessDetails,
  type GuestView,
} from "@/server/services/guest";
import { GraphQLError } from "graphql";
import { startCheckout } from "@/server/services/orders";
import { hit } from "@/server/rate-limit";
import { type Builder } from "../builder";

import type { CommonTypes } from "./common";

const MAX_CART_LINES = 30;

export function defineGuestTypes(builder: Builder, { ExtraRef, LocaleEnum, OrderRef, StayPhaseEnum }: CommonTypes) {
  const AccessRef = builder.objectRef<AccessDetails>("AccessDetails").implement({
    description: "Door code and wifi. Only returned inside the access window (business rule 1).",
    fields: (t) => ({
      doorCode: t.exposeString("doorCode"),
      wifiNetwork: t.exposeString("wifiNetwork"),
      wifiPassword: t.exposeString("wifiPassword"),
    }),
  });

  const GuestReservationRef = builder.objectRef<GuestView["reservation"]>("GuestReservation").implement({
    fields: (t) => ({
      reference: t.exposeString("reference"),
      guestName: t.exposeString("guestName"),
      guestCount: t.exposeInt("guestCount", { nullable: true }),
      locale: t.field({ type: LocaleEnum, resolve: (reservation) => reservation.locale }),
      arrivalAt: t.field({ type: "DateTime", resolve: (reservation) => reservation.arrivalAt }),
      departureAt: t.field({ type: "DateTime", resolve: (reservation) => reservation.departureAt }),
      checkedInAt: t.field({ type: "DateTime", nullable: true, resolve: (reservation) => reservation.checkedInAt }),
      checkedOutAt: t.field({ type: "DateTime", nullable: true, resolve: (reservation) => reservation.checkedOutAt }),
    }),
  });

  const GuestPropertyRef = builder.objectRef<GuestView["property"]>("GuestProperty").implement({
    fields: (t) => ({
      name: t.exposeString("name"),
      address: t.exposeString("address"),
      checkInTime: t.exposeString("checkInTime"),
      checkOutTime: t.exposeString("checkOutTime"),
      guidebook: t.field({ type: "JSON", resolve: (property) => property.guidebook }),
    }),
  });

  const GuestViewRef = builder.objectRef<GuestView>("GuestView").implement({
    fields: (t) => ({
      phase: t.field({ type: StayPhaseEnum, resolve: (view) => view.phase }),
      reservation: t.field({ type: GuestReservationRef, resolve: (view) => view.reservation }),
      property: t.field({ type: GuestPropertyRef, resolve: (view) => view.property }),
      access: t.field({ type: AccessRef, nullable: true, resolve: (view) => view.access }),
      accessVisibleFrom: t.exposeString("accessVisibleFrom", {
        description: "Paris day (yyyy-MM-dd) the access details become visible.",
      }),
      extras: t.field({ type: [ExtraRef], resolve: (view) => view.extras }),
    }),
  });

  builder.queryFields((t) => ({
    guestView: t.field({
      type: GuestViewRef,
      description:
        "The guidebook of one reservation, filtered by the business rules. The token comes from the guest link.",
      args: { token: t.arg.string({ required: true }) },
      resolve: (_, { token }, context) => getGuestView(token, context.now),
    }),
    guestOrders: t.field({
      type: [OrderRef],
      args: { token: t.arg.string({ required: true }) },
      resolve: (_, { token }) => listGuestOrders(token),
    }),
  }));

  const OrderLineInput = builder.inputType("OrderLineInput", {
    description: "One configured extra. Prices are computed on the server.",
    fields: (t) => ({
      extraId: t.id({ required: true }),
      serviceDay: t.string(),
      serviceTime: t.string(),
      quantity: t.int(),
      days: t.int(),
      optionId: t.string(),
      roundTrip: t.boolean(),
      items: t.field({ type: [OrderItemInput] }),
    }),
  });
  const OrderItemInput = builder.inputType("OrderItemInput", {
    fields: (t) => ({ optionId: t.string({ required: true }), quantity: t.int({ required: true }) }),
  });

  const CheckoutPayload = builder.objectRef<{ orderId: string; checkoutUrl: string }>("CheckoutPayload").implement({
    fields: (t) => ({ orderId: t.exposeID("orderId"), checkoutUrl: t.exposeString("checkoutUrl") }),
  });

  builder.mutationFields((t) => ({
    confirmCheckIn: t.field({
      type: GuestReservationRef,
      args: { token: t.arg.string({ required: true }) },
      resolve: (_, { token }, context) => confirmCheckIn(token, context.now),
    }),
    confirmCheckOut: t.field({
      type: GuestReservationRef,
      args: { token: t.arg.string({ required: true }) },
      resolve: (_, { token }, context) => confirmCheckOut(token, context.now),
    }),
    startCheckout: t.field({
      type: CheckoutPayload,
      description: "Creates an order waiting for payment and returns the Stripe Checkout URL.",
      args: {
        token: t.arg.string({ required: true }),
        locale: t.arg({ type: LocaleEnum, required: true }),
        lines: t.arg({ type: [OrderLineInput], required: true }),
      },
      resolve: (_, args, context) => {
        if (args.lines.length > MAX_CART_LINES) {
          throw new GraphQLError("Too many lines", { extensions: { code: "INVALID_INPUT", fields: ["lines"] } });
        }
        // Each call writes an order and opens a Stripe session: cap them per guest link.
        if (!hit(`checkout:${args.token}`, 10, 10 * 60_000)) {
          throw new GraphQLError("Too many requests", { extensions: { code: "RATE_LIMITED" } });
        }
        return startCheckout({
          token: args.token,
          locale: args.locale,
          now: context.now,
          lines: args.lines.map((line) => orderLineInputSchema.parse(stripNulls(line))),
        });
      },
    }),
  }));

  /** GraphQL sends `null` for omitted optional inputs; zod expects `undefined`. */
  function stripNulls<T extends object>(value: T): T {
    return JSON.parse(JSON.stringify(value, (_, field) => (field === null ? undefined : field)));
  }
}
