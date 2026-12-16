import type { Reservation } from "@/server/db/schema";
import {
  createReservation,
  guestLink,
  listReservations,
  regenerateGuestLink,
  RESERVATION_FILTERS,
  resetStayProgress,
  setReservationStatus,
  updateReservation,
} from "@/server/services/reservations";
import { requireAdmin, type Builder } from "../../builder";

import type { CommonTypes } from "../common";

export function defineReservationTypes(builder: Builder, { LocaleEnum }: CommonTypes) {
  const ReservationStatusEnum = builder.enumType("ReservationStatus", { values: ["confirmed", "cancelled"] as const });
  const ReservationFilterEnum = builder.enumType("ReservationFilter", { values: RESERVATION_FILTERS });

  const AdminReservationRef = builder
    .objectRef<Reservation & { property?: { name: string } }>("AdminReservation")
    .implement({
      fields: (t) => ({
        id: t.exposeID("id"),
        reference: t.exposeString("reference"),
        guestName: t.exposeString("guestName"),
        guestEmail: t.exposeString("guestEmail", { nullable: true }),
        guestCount: t.exposeInt("guestCount", { nullable: true }),
        locale: t.field({ type: LocaleEnum, resolve: (reservation) => reservation.locale }),
        status: t.field({ type: ReservationStatusEnum, resolve: (reservation) => reservation.status }),
        arrivalAt: t.field({ type: "DateTime", resolve: (reservation) => reservation.arrivalAt }),
        departureAt: t.field({ type: "DateTime", resolve: (reservation) => reservation.departureAt }),
        checkedInAt: t.field({ type: "DateTime", nullable: true, resolve: (reservation) => reservation.checkedInAt }),
        checkedOutAt: t.field({ type: "DateTime", nullable: true, resolve: (reservation) => reservation.checkedOutAt }),
        propertyName: t.string({ nullable: true, resolve: (reservation) => reservation.property?.name ?? null }),
        guestLink: t.string({
          description: "Link to send to the guest before the stay.",
          resolve: (reservation) => guestLink(reservation),
        }),
      }),
    });

  const ReservationInput = builder.inputType("ReservationInput", {
    fields: (t) => ({
      propertyId: t.id({ required: true }),
      reference: t.string({ required: true }),
      guestName: t.string({ required: true }),
      guestEmail: t.string(),
      guestCount: t.int(),
      locale: t.field({ type: LocaleEnum, required: true }),
      arrivalDay: t.string({ required: true, description: "yyyy-MM-dd, Paris" }),
      departureDay: t.string({ required: true, description: "yyyy-MM-dd, Paris" }),
    }),
  });

  builder.queryFields((t) => ({
    reservations: t.field({
      type: [AdminReservationRef],
      args: { filter: t.arg({ type: ReservationFilterEnum, defaultValue: "upcoming", required: true }) },
      resolve: (_, { filter }, context) => {
        requireAdmin(context);
        return listReservations(filter, context.now);
      },
    }),
  }));

  builder.mutationFields((t) => ({
    createReservation: t.field({
      type: AdminReservationRef,
      description:
        "Creates a reservation and its guest link. Fails with DUPLICATE_REFERENCE if the reference is taken.",
      args: { input: t.arg({ type: ReservationInput, required: true }) },
      resolve: (_, { input }, context) => {
        requireAdmin(context);
        return createReservation(input);
      },
    }),
    updateReservation: t.field({
      type: AdminReservationRef,
      description: "Changes the guest, the dates or the property. The guest link does not change.",
      args: { id: t.arg.id({ required: true }), input: t.arg({ type: ReservationInput, required: true }) },
      resolve: (_, { id, input }, context) => {
        requireAdmin(context);
        return updateReservation(id, input);
      },
    }),
    setReservationStatus: t.field({
      type: AdminReservationRef,
      description: "Cancelling closes the guest link at once; confirming again reopens it.",
      args: { id: t.arg.id({ required: true }), status: t.arg({ type: ReservationStatusEnum, required: true }) },
      resolve: (_, { id, status }, context) => {
        requireAdmin(context);
        return setReservationStatus(id, status);
      },
    }),
    resetStayProgress: t.field({
      type: AdminReservationRef,
      description: "Clears the guest's arrival and departure confirmations.",
      args: { id: t.arg.id({ required: true }) },
      resolve: (_, { id }, context) => {
        requireAdmin(context);
        return resetStayProgress(id);
      },
    }),
    regenerateGuestLink: t.field({
      type: AdminReservationRef,
      args: { reservationId: t.arg.id({ required: true }) },
      resolve: (_, { reservationId }, context) => {
        requireAdmin(context);
        return regenerateGuestLink(reservationId);
      },
    }),
  }));
}
