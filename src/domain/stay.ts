import { parisDay, parisDayOffset } from "@/lib/time";

/** What the guest needs to know about a stay to decide what the guidebook shows. */
export interface StayTimeline {
  arrivalAt: Date;
  departureAt: Date;
  checkedInAt: Date | null;
  checkedOutAt: Date | null;
}

/**
 * The moment of the stay. It drives the home screen:
 * - `upcoming`: more than one day before arrival
 * - `dayBeforeArrival`: access details become visible
 * - `arrivalDay`: step-by-step guide to the door
 * - `checkedIn`: the guest confirmed they are in, on arrival day
 * - `duringStay`: the days in between
 * - `dayBeforeDeparture`: prepare the departure
 * - `departureDay`: checklist and departure confirmation
 * - `ended`: after departure
 */
export type StayPhase =
  | "upcoming"
  | "dayBeforeArrival"
  | "arrivalDay"
  | "checkedIn"
  | "duringStay"
  | "dayBeforeDeparture"
  | "departureDay"
  | "ended";

export function getStayPhase(stay: StayTimeline, now: Date): StayPhase {
  const today = parisDay(now);
  const arrivalDay = parisDay(stay.arrivalAt);
  const departureDay = parisDay(stay.departureAt);

  if (stay.checkedOutAt || today > departureDay) return "ended";
  if (today === departureDay) return "departureDay";
  if (today < parisDayOffset(stay.arrivalAt, -1)) return "upcoming";
  if (today < arrivalDay) return "dayBeforeArrival";
  if (today === arrivalDay) return stay.checkedInAt ? "checkedIn" : "arrivalDay";
  if (today === parisDayOffset(stay.departureAt, -1)) return "dayBeforeDeparture";
  return "duringStay";
}

/**
 * Business rule 1: the door code and the wifi are visible from the day before
 * arrival until the day of departure (Paris days, both included), and never
 * after the guest has checked out.
 */
export function isAccessWindowOpen(stay: StayTimeline, now: Date): boolean {
  if (stay.checkedOutAt) return false;
  const today = parisDay(now);
  return today >= parisDayOffset(stay.arrivalAt, -1) && today <= parisDay(stay.departureAt);
}

/** The first day the access details become visible, as `yyyy-MM-dd` in Paris. */
export function accessWindowStartDay(stay: StayTimeline): string {
  return parisDayOffset(stay.arrivalAt, -1);
}

/** Paris days of the stay, arrival and departure included, as `yyyy-MM-dd`. */
export function stayDays(stay: Pick<StayTimeline, "arrivalAt" | "departureAt">): string[] {
  const days: string[] = [];
  const lastDay = parisDay(stay.departureAt);
  for (let offset = 0, day = parisDay(stay.arrivalAt); day <= lastDay; day = parisDayOffset(stay.arrivalAt, ++offset)) {
    days.push(day);
  }
  return days;
}
