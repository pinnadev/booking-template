import { getFormatter, getTranslations } from "next-intl/server";
import { ArrivalGuide } from "@/components/guest/arrival-guide";
import { DepartureChecklist } from "@/components/guest/departure-checklist";
import {
  CoverPhotos,
  ExtraSuggestions,
  GuidebookContents,
  HomeHeading,
  ShortcutLink,
  StayDates,
  WifiCard,
} from "@/components/guest/home-sections";
import { SectionTitle } from "@/components/guest/page-title";
import { SuccessMark } from "@/components/guest/success-mark";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { dayAsDate } from "@/lib/time";
import { now } from "@/server/clock";
import { listGuestOrders } from "@/server/services/guest";
import { loadGuestView, guestTitle } from "./data";

/**
 * The home screen changes with the moment of the stay (see `getStayPhase`).
 * Two moments get special care, because they are the ones a guest remembers:
 * getting the keys (the peak) and the end of the stay.
 */
export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]">) {
  return guestTitle(params);
}

export default async function GuestHome({ params }: PageProps<"/[locale]/g/[token]">) {
  const { locale, token } = await pageParams(params);
  const view = await loadGuestView(token);
  const t = await getTranslations("guest.home");
  const format = await getFormatter();
  const l = localizer(locale);
  const book = view.property.guidebook;
  const name = view.reservation.guestName.split(" ")[0];
  const base = `/g/${token}`;

  return (
    <div className="flex flex-col gap-6 lg:gap-10">
      <CoverPhotos view={view} />
      {await phaseContent()}
      {view.phase !== "ended" && <GuidebookContents view={view} />}
    </div>
  );

  async function phaseContent() {
    switch (view.phase) {
      case "upcoming":
      case "dayBeforeArrival":
        return (
          <div className="flex flex-col gap-6 lg:gap-10">
            <div className="grid gap-6 lg:grid-cols-[3fr_2fr] lg:items-end lg:gap-10">
              <HomeHeading
                eyebrow={format.dateTime(view.reservation.arrivalAt, "day")}
                title={
                  view.phase === "dayBeforeArrival"
                    ? t("dayBeforeArrival.title", { name })
                    : t("upcoming.title", { name })
                }
                body={
                  view.access
                    ? t("dayBeforeArrival.body")
                    : t("upcoming.body", { day: format.dateTime(dayAsDate(view.accessVisibleFrom), "day") })
                }
              />
              <StayDates view={view} />
            </div>
            <ShortcutLink
              href={`${base}/arrival`}
              icon="key"
              title={t("prepareArrival")}
              body={t("prepareArrivalBody")}
            />
            <ExtraSuggestions
              view={view}
              kinds={["bundle", "earlyCheckIn", "transfer"]}
              title={t("bookBeforeArrival")}
            />
          </div>
        );

      case "arrivalDay":
        return (
          <div className="mx-auto flex w-full flex-col gap-6 lg:max-w-2xl">
            <HomeHeading
              eyebrow={t("arrivalDay.eyebrow", { time: view.property.checkInTime })}
              title={t("arrivalDay.title")}
              body={t("arrivalDay.body")}
            />
            <ArrivalGuide
              steps={book.arrival.steps.map((step) => ({ text: l(step.text), photoUrl: step.photoUrl }))}
              doorCode={view.access?.doorCode ?? null}
            />
          </div>
        );

      case "checkedIn":
        return (
          <div className="mx-auto flex w-full flex-col gap-6 lg:max-w-2xl">
            <HomeHeading
              mark={<SuccessMark />}
              eyebrow={t("checkedIn.eyebrow")}
              title={t("checkedIn.title", { name })}
              body={t("checkedIn.body")}
            />
            {view.access && <WifiCard access={view.access} />}
            <section className="flex flex-col gap-3">
              <SectionTitle>{t("checkedIn.firstMinutes")}</SectionTitle>
              <ul className="list rounded-box border border-base-300 bg-base-100">
                {book.warnings.map((warning) => (
                  <li key={warning.fr} className="list-row items-center bg-warning/5">
                    <Icon name="alert" className="size-5 text-warning" />
                    <p className="text-sm">{l(warning)}</p>
                  </li>
                ))}
                {book.equipment.map((item) => (
                  <li key={item.name.fr} className="list-row">
                    <div className="flex flex-col gap-1">
                      <p className="font-semibold">{l(item.name)}</p>
                      <p className="text-sm text-muted">{l(item.instructions)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        );

      case "duringStay":
        return (
          <div className="flex flex-col gap-6 lg:gap-10">
            <HomeHeading eyebrow={format.dateTime(await now(), "day")} title={t("duringStay.title", { name })} />
            <ExtraSuggestions
              view={view}
              kinds={["breakfast", "dinner", "bikeRental", "lateCheckOut", "transfer"]}
              title={t("duringStay.prepare")}
            />
            <ShortcutLink
              href={`${base}/neighborhood`}
              icon="pin"
              title={t("duringStay.neighborhood")}
              body={t("duringStay.neighborhoodBody")}
            />
          </div>
        );

      case "dayBeforeDeparture":
        return (
          <div className="flex flex-col gap-6 lg:gap-10">
            <HomeHeading
              eyebrow={t("dayBeforeDeparture.eyebrow", { time: view.property.checkOutTime })}
              title={t("dayBeforeDeparture.title")}
              body={t("dayBeforeDeparture.body")}
            />
            <ExtraSuggestions
              view={view}
              kinds={["lateCheckOut", "transfer"]}
              title={t("dayBeforeDeparture.moreTime")}
            />
            <DepartureChecklist items={book.checkoutChecklist.map(l)} confirmable={false} />
          </div>
        );

      case "departureDay":
        return (
          <div className="mx-auto flex w-full flex-col gap-6 lg:max-w-2xl">
            <HomeHeading
              eyebrow={t("departureDay.eyebrow", { time: view.property.checkOutTime })}
              title={t("departureDay.title")}
              body={t("departureDay.body")}
            />
            <DepartureChecklist items={book.checkoutChecklist.map(l)} confirmable />
          </div>
        );

      case "ended": {
        const orders = await listGuestOrders(token);
        const nights = Math.max(
          1,
          Math.round((view.reservation.departureAt.getTime() - view.reservation.arrivalAt.getTime()) / 86_400_000),
        );
        return (
          <div className="mx-auto flex w-full flex-col gap-6 lg:max-w-2xl">
            <HomeHeading
              mark={view.reservation.checkedOutAt ? <SuccessMark /> : undefined}
              eyebrow={t("ended.eyebrow")}
              title={t("ended.title", { name })}
              body={t("ended.body")}
            />

            {/* The last impression: a short summary of the stay, not just "goodbye". */}
            <section className="card border border-base-300 bg-base-100 shadow-soft">
              <div className="card-body gap-4">
                <SectionTitle>{t("ended.summary")}</SectionTitle>
                <p className="text-2xl font-semibold">{t("ended.nights", { count: nights })}</p>
                <p className="text-sm text-muted">
                  {view.property.name} ·{" "}
                  {format.dateTimeRange(view.reservation.arrivalAt, view.reservation.departureAt, "shortDay")}
                </p>
                {orders.length > 0 && (
                  <ul className="list -mx-2">
                    {orders.map((order) => (
                      <li key={order.id} className="list-row items-center px-2">
                        <div className="list-col-grow flex flex-col gap-1">
                          <p className="font-semibold">{order.lines.map((line) => l(line.extra.name)).join(", ")}</p>
                          <p className="text-xs text-muted">{t("ended.orderNumber", { number: order.number })}</p>
                        </div>
                        <span className="font-semibold tabular-nums">
                          {format.number(order.totalCents / 100, "price")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <Link href={`${base}/contacts`} className="btn">
              <Icon name="phone" />
              {t("ended.forgotSomething")}
            </Link>
            <p className="flex items-center gap-2 text-sm text-muted">
              <Icon name="lock" className="size-4" />
              {t("ended.accessClosed")}
            </p>
          </div>
        );
      }
    }
  }
}
