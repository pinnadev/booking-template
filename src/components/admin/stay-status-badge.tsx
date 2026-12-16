import { getTranslations } from "next-intl/server";
import type { StayPhase } from "@/domain/stay";
import type { ReservationStatus } from "@/server/db/schema";

const TONE: Record<StayPhase, string> = {
  upcoming: "badge-ghost",
  dayBeforeArrival: "badge-info badge-soft",
  arrivalDay: "badge-primary badge-soft",
  checkedIn: "badge-success badge-soft",
  duringStay: "badge-success badge-soft",
  dayBeforeDeparture: "badge-warning badge-soft",
  departureDay: "badge-warning badge-soft",
  ended: "badge-ghost",
};

/** Where the stay is today, as the guest's home screen sees it. */
export async function StayStatusBadge({ phase, status }: { phase: StayPhase; status: ReservationStatus }) {
  const t = await getTranslations("admin.phases");
  if (status === "cancelled") return <span className="badge badge-error badge-soft">{t("cancelled")}</span>;
  return <span className={`badge whitespace-nowrap ${TONE[phase]}`}>{t(phase)}</span>;
}
