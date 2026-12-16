import "server-only";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { NotFoundError } from "@/domain/errors";
import { bookingDeadline, resolveServiceDay, type ExtraDefinition } from "@/domain/extras";
import { accessWindowStartDay, getStayPhase, isAccessWindowOpen, stayDays, type StayPhase } from "@/domain/stay";
import { db } from "@/server/db/client";
import { extras, orders, reservations, type Extra, type Property, type Reservation } from "@/server/db/schema";

export interface AccessDetails {
  doorCode: string;
  wifiNetwork: string;
  wifiPassword: string;
}

export interface GuestExtra extends Extra {
  /** Next deadline for this extra during the stay, or null when it can no longer be booked. */
  bookableUntil: Date | null;
}

/** Everything a guest may see, already filtered by the business rules. */
export interface GuestView {
  reservation: Reservation;
  property: Omit<Property, "doorCode" | "wifiNetwork" | "wifiPassword">;
  phase: StayPhase;
  /** Null outside the access window (business rule 1): the secret never leaves the server. */
  access: AccessDetails | null;
  accessVisibleFrom: string;
  extras: GuestExtra[];
}

export async function findReservationByToken(token: string) {
  const reservation = await db().query.reservations.findFirst({
    where: and(eq(reservations.accessToken, token), ne(reservations.status, "cancelled")),
    with: { property: true },
  });
  if (!reservation) throw new NotFoundError("Reservation not found");
  return reservation;
}

/** Earliest deadline still ahead of `now` across the stay days, or null if the extra cannot be booked anymore. */
function nextBookableDeadline(extra: Extra, reservation: Reservation, now: Date): Date | null {
  const definition: ExtraDefinition = extra;
  const deadlines = stayDays(reservation)
    .map((serviceDay) => {
      try {
        const resolved = resolveServiceDay(definition, reservation, { extraId: extra.id, serviceDay });
        return bookingDeadline(definition, reservation, resolved);
      } catch {
        return null;
      }
    })
    .filter((deadline): deadline is Date => deadline !== null && deadline > now)
    .sort((a, b) => a.getTime() - b.getTime());
  return deadlines[0] ?? null;
}

export async function getGuestView(token: string, now: Date): Promise<GuestView> {
  const { property, ...reservation } = await findReservationByToken(token);
  const { doorCode, wifiNetwork, wifiPassword, ...publicProperty } = property;

  const propertyExtras = await db()
    .select()
    .from(extras)
    .where(and(eq(extras.propertyId, property.id), eq(extras.active, true)))
    .orderBy(asc(extras.position));

  return {
    reservation,
    property: publicProperty,
    phase: getStayPhase(reservation, now),
    access: isAccessWindowOpen(reservation, now) ? { doorCode, wifiNetwork, wifiPassword } : null,
    accessVisibleFrom: accessWindowStartDay(reservation),
    extras: propertyExtras.map((extra) => ({ ...extra, bookableUntil: nextBookableDeadline(extra, reservation, now) })),
  };
}

export async function listGuestOrders(token: string) {
  const reservation = await findReservationByToken(token);
  return db().query.orders.findMany({
    where: and(eq(orders.reservationId, reservation.id), ne(orders.status, "pendingPayment")),
    with: { lines: { with: { extra: true } } },
    orderBy: desc(orders.createdAt),
  });
}

/** Records the first time the guest confirms a step. Confirming again keeps the first time. */
async function confirmOnce(token: string, field: "checkedInAt" | "checkedOutAt", now: Date) {
  const reservation = await findReservationByToken(token);
  if (reservation[field]) return reservation;
  const [updated] = await db()
    .update(reservations)
    .set({ [field]: now })
    .where(eq(reservations.id, reservation.id))
    .returning();
  return updated;
}

export const confirmCheckIn = (token: string, now: Date) => confirmOnce(token, "checkedInAt", now);
export const confirmCheckOut = (token: string, now: Date) => confirmOnce(token, "checkedOutAt", now);
