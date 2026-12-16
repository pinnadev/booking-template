import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gte, lt, ne, type SQL } from "drizzle-orm";
import { z } from "zod";
import { ConflictError, NotFoundError } from "@/domain/errors";
import { LOCALES } from "@/domain/localized";
import { getStayPhase } from "@/domain/stay";
import { env } from "@/lib/env";
import { DAY_PATTERN, parisDateTime, parisDay } from "@/lib/time";
import { db } from "@/server/db/client";
import { orders, properties, reservations, type Reservation, type ReservationStatus } from "@/server/db/schema";

const day = z.string().regex(DAY_PATTERN);

export const reservationInputSchema = z
  .object({
    propertyId: z.string().min(1),
    reference: z.string().trim().min(1).max(40),
    guestName: z.string().trim().min(1).max(120),
    guestEmail: z
      .string()
      .trim()
      .email()
      .nullish()
      .or(z.literal("").transform(() => undefined)),
    guestCount: z.coerce.number().int().positive().max(20).nullish(),
    locale: z.enum(LOCALES),
    arrivalDay: day,
    departureDay: day,
  })
  .refine((value) => value.departureDay > value.arrivalDay, {
    path: ["departureDay"],
    message: "Departure must be after arrival",
  });
export type ReservationInput = z.input<typeof reservationInputSchema>;

/** Tabs of the reservations list. */
export const RESERVATION_FILTERS = ["upcoming", "past", "cancelled"] as const;
export type ReservationFilter = (typeof RESERVATION_FILTERS)[number];

/** 24 random bytes (192 bits): a guest link cannot be guessed. */
function newAccessToken(): string {
  return randomBytes(24).toString("base64url");
}

/** The link the guest receives before the stay. It opens the guidebook in their language, without an account. */
export function guestLink(reservation: Pick<Reservation, "accessToken" | "locale">): string {
  return `${env().APP_URL}/${reservation.locale}/g/${reservation.accessToken}`;
}

/**
 * Upcoming and current stays first (soonest arrival first), past stays most recent first.
 * Each row carries its stay phase, for the status badge.
 */
export async function listReservations(filter: ReservationFilter, now: Date) {
  const where: Record<ReservationFilter, SQL | undefined> = {
    upcoming: and(ne(reservations.status, "cancelled"), gte(reservations.departureAt, now)),
    past: and(ne(reservations.status, "cancelled"), lt(reservations.departureAt, now)),
    cancelled: eq(reservations.status, "cancelled"),
  };
  const rows = await db().query.reservations.findMany({
    where: where[filter],
    with: { property: { columns: { id: true, name: true } } },
    orderBy: filter === "upcoming" ? asc(reservations.arrivalAt) : desc(reservations.arrivalAt),
  });
  return rows.map((reservation) => ({ ...reservation, phase: getStayPhase(reservation, now) }));
}

/** One reservation with its property and its confirmed orders, for the back-office detail page. */
export async function getReservation(id: string, now: Date) {
  const reservation = await db().query.reservations.findFirst({
    where: eq(reservations.id, id),
    with: {
      property: { columns: { id: true, name: true, checkInTime: true, checkOutTime: true } },
      orders: {
        where: ne(orders.status, "pendingPayment"),
        with: { lines: { with: { extra: true } } },
        orderBy: desc(orders.createdAt),
      },
    },
  });
  if (!reservation) throw new NotFoundError("Reservation not found");
  return { ...reservation, phase: getStayPhase(reservation, now) };
}

/** Reservations arriving or leaving on a Paris day, for the dashboard. */
export async function listMovementsOn(dayOfInterest: string) {
  const start = parisDateTime(dayOfInterest, "00:00");
  const end = new Date(start.getTime() + 36 * 3_600_000); // generous: filtered on the Paris day below
  const rows = await db().query.reservations.findMany({
    where: and(
      ne(reservations.status, "cancelled"),
      lt(reservations.arrivalAt, end),
      gte(reservations.departureAt, start),
    ),
    with: { property: { columns: { name: true } } },
    orderBy: asc(reservations.arrivalAt),
  });
  return {
    arrivals: rows.filter((row) => parisDay(row.arrivalAt) === dayOfInterest),
    departures: rows.filter((row) => parisDay(row.departureAt) === dayOfInterest),
    inHouse: rows.filter((row) => parisDay(row.arrivalAt) < dayOfInterest && parisDay(row.departureAt) > dayOfInterest),
  };
}

async function assertReferenceFree(reference: string, exceptId?: string) {
  const existing = await db().query.reservations.findFirst({
    where: exceptId
      ? and(eq(reservations.reference, reference), ne(reservations.id, exceptId))
      : eq(reservations.reference, reference),
    columns: { id: true },
  });
  if (existing) throw new ConflictError("DUPLICATE_REFERENCE", `Reference ${reference} is already used`);
}

/** Validates the form and turns days into instants, using the property's standard check-in and check-out times. */
async function toReservationValues(input: ReservationInput, exceptId?: string) {
  const data = reservationInputSchema.parse(input);
  const property = await db().query.properties.findFirst({ where: eq(properties.id, data.propertyId) });
  if (!property) throw new NotFoundError("Property not found");
  await assertReferenceFree(data.reference, exceptId);
  return {
    propertyId: property.id,
    reference: data.reference,
    guestName: data.guestName,
    guestEmail: data.guestEmail ?? null,
    guestCount: data.guestCount ?? null,
    locale: data.locale,
    arrivalAt: parisDateTime(data.arrivalDay, property.checkInTime),
    departureAt: parisDateTime(data.departureDay, property.checkOutTime),
  };
}

/** Creates a reservation and its guest link. */
export async function createReservation(input: ReservationInput) {
  const values = await toReservationValues(input);
  const [created] = await db()
    .insert(reservations)
    .values({ ...values, accessToken: newAccessToken() })
    .returning();
  return created;
}

/** Changes the guest, the dates or the property. The guest link stays the same. */
export async function updateReservation(id: string, input: ReservationInput) {
  const values = await toReservationValues(input, id);
  const [updated] = await db().update(reservations).set(values).where(eq(reservations.id, id)).returning();
  if (!updated) throw new NotFoundError("Reservation not found");
  return updated;
}

/** Cancelling closes the guest link at once (`findReservationByToken` ignores cancelled stays); restoring reopens it. */
export async function setReservationStatus(id: string, status: ReservationStatus) {
  const [updated] = await db().update(reservations).set({ status }).where(eq(reservations.id, id)).returning();
  if (!updated) throw new NotFoundError("Reservation not found");
  return updated;
}

/**
 * Forgets that the guest confirmed their arrival and their departure: the guidebook
 * goes back to the moment set by the dates (useful after a test or a demo, or when
 * a guest pressed the button too early).
 */
export async function resetStayProgress(id: string) {
  const [updated] = await db()
    .update(reservations)
    .set({ checkedInAt: null, checkedOutAt: null })
    .where(eq(reservations.id, id))
    .returning();
  if (!updated) throw new NotFoundError("Reservation not found");
  return updated;
}

/** Replaces the guest link, for instance when it was sent to the wrong person. The old link stops working at once. */
export async function regenerateGuestLink(reservationId: string) {
  const [updated] = await db()
    .update(reservations)
    .set({ accessToken: newAccessToken() })
    .where(eq(reservations.id, reservationId))
    .returning();
  if (!updated) throw new NotFoundError("Reservation not found");
  return updated;
}
