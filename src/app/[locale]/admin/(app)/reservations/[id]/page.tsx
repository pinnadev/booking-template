import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import {
  RegenerateLinkButton,
  ReservationStatusButton,
  ResetStayProgressButton,
} from "@/components/admin/reservation-actions";
import { ReservationForm } from "@/components/admin/reservation-form";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { StayStatusBadge } from "@/components/admin/stay-status-badge";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icon";
import { NotFoundError } from "@/domain/errors";
import { localizer, pageParams } from "@/i18n/page";
import { parisDay } from "@/lib/time";
import { now } from "@/server/clock";
import { listProperties } from "@/server/services/properties";
import { getReservation, guestLink } from "@/server/services/reservations";
import { AssistantExchange } from "@/components/admin/assistant-exchange";
import { listConversation } from "@/server/services/assistant";
import { requireAdminPage } from "@/server/auth/require-admin";

async function load(id: string) {
  try {
    return await getReservation(id, await now());
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/reservations/[id]">) {
  const { id } = await params;
  const reservation = await load(id);
  return { title: `${reservation.reference} · ${reservation.guestName}` };
}

export default async function ReservationPage({ params }: PageProps<"/[locale]/admin/reservations/[id]">) {
  const { locale, id } = await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.reservations");
  const format = await getFormatter();
  const l = localizer(locale);
  const [reservation, properties] = await Promise.all([load(id), listProperties()]);
  const conversation = await listConversation(reservation.id);
  const ta = await getTranslations("admin.assistant");
  const link = guestLink(reservation);
  const cancelled = reservation.status === "cancelled";

  // A planned step is done once its time has passed, or once the guest confirmed it earlier
  // (early check-in, early departure). The demo clock (`?at=`) applies here too.
  const current = await now();
  const timeline = [
    {
      label: t("timeline.arrival"),
      at: reservation.arrivalAt,
      done: reservation.arrivalAt <= current || Boolean(reservation.checkedInAt),
    },
    { label: t("timeline.checkedIn"), at: reservation.checkedInAt, done: Boolean(reservation.checkedInAt) },
    {
      label: t("timeline.departure"),
      at: reservation.departureAt,
      done: reservation.departureAt <= current || Boolean(reservation.checkedOutAt),
    },
    { label: t("timeline.checkedOut"), at: reservation.checkedOutAt, done: Boolean(reservation.checkedOutAt) },
  ];

  return (
    <div className="flex flex-col gap-8">
      <AdminPageHeader
        title={reservation.guestName}
        description={`${reservation.reference} · ${reservation.property.name}`}
        back={{ href: "/admin/reservations", label: t("title") }}
        actions={<StayStatusBadge phase={reservation.phase} status={reservation.status} />}
      />

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">{t("details")}</h2>
            <ReservationForm
              properties={properties}
              reservationId={reservation.id}
              initial={{
                propertyId: reservation.propertyId,
                reference: reservation.reference,
                guestName: reservation.guestName,
                guestEmail: reservation.guestEmail ?? "",
                guestCount: reservation.guestCount,
                locale: reservation.locale,
                arrivalDay: parisDay(reservation.arrivalAt),
                departureDay: parisDay(reservation.departureAt),
              }}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">{t("ordersTitle")}</h2>
            {reservation.orders.length === 0 ? (
              <p className="card border border-base-300 bg-base-100 p-6 text-sm text-muted">{t("noOrders")}</p>
            ) : (
              <ul className="list rounded-box border border-base-300 bg-base-100">
                {reservation.orders.map((order) => (
                  <li key={order.id} className="list-row items-center">
                    <span className="font-semibold tabular-nums">#{order.number}</span>
                    <span className="list-col-grow">{order.lines.map((line) => l(line.extra.name)).join(", ")}</span>
                    <OrderStatusBadge status={order.status} />
                    <span className="font-semibold tabular-nums">{format.number(order.totalCents / 100, "price")}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">{ta("reservationTitle")}</h2>
            {conversation.length === 0 ? (
              <p className="card border border-base-300 bg-base-100 p-6 text-sm text-muted">{ta("reservationEmpty")}</p>
            ) : (
              <ul className="list rounded-box border border-base-300 bg-base-100">
                {conversation.map((exchange) => (
                  <li key={exchange.id} className="list-row block">
                    <AssistantExchange exchange={exchange} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className="card border border-base-300 bg-base-100">
            <div className="card-body gap-3">
              <h2 className="font-semibold">{t("guestLinkTitle")}</h2>
              {cancelled ? (
                <p className="text-sm text-muted">{t("linkClosed")}</p>
              ) : (
                <>
                  <code className="rounded-field bg-base-200 p-3 text-xs break-all">{link}</code>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton value={link} label={t("columns.link")} className="btn btn-primary btn-sm" />
                    <a href={link} target="_blank" rel="noreferrer" className="btn btn-sm">
                      <Icon name="external" className="size-4" />
                      {t("openGuidebook")}
                    </a>
                    <RegenerateLinkButton reservationId={reservation.id} className="btn btn-ghost btn-sm" />
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="card border border-base-300 bg-base-100">
            <div className="card-body gap-3">
              <h2 className="font-semibold">{t("timelineTitle")}</h2>
              <ul className="timeline timeline-vertical timeline-compact -ml-2">
                {timeline.map((step, index) => (
                  <li key={step.label}>
                    {index > 0 && <hr className={step.done ? "bg-success" : undefined} />}
                    <div className="timeline-middle">
                      <span
                        className={`grid size-5 place-items-center rounded-full ${step.done ? "bg-success text-success-content" : "bg-base-300"}`}
                      >
                        {step.done && <Icon name="check" className="size-3" />}
                      </span>
                    </div>
                    <div className="timeline-end py-2">
                      <p className="text-sm font-semibold">{step.label}</p>
                      <p className="text-xs text-muted">
                        {step.at ? format.dateTime(step.at, "dayTime") : t("timeline.notYet")}
                      </p>
                    </div>
                    {index < timeline.length - 1 && (
                      <hr className={timeline[index + 1].done ? "bg-success" : undefined} />
                    )}
                  </li>
                ))}
              </ul>
              {(reservation.checkedInAt || reservation.checkedOutAt) && (
                <ResetStayProgressButton reservationId={reservation.id} />
              )}
            </div>
          </section>

          <section className="card border border-base-300 bg-base-100">
            <div className="card-body gap-3">
              <h2 className="font-semibold">{cancelled ? t("cancelledTitle") : t("cancelSection")}</h2>
              <p className="text-sm text-muted">{cancelled ? t("restoreHint") : t("cancelHint")}</p>
              <ReservationStatusButton reservationId={reservation.id} cancelled={cancelled} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
