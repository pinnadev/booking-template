import { getFormatter, getTranslations } from "next-intl/server";
import { AdminPageHeader, LinkTabs } from "@/components/admin/page-header";
import { StayStatusBadge } from "@/components/admin/stay-status-badge";
import { CopyButton } from "@/components/ui/copy-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";
import { now } from "@/server/clock";
import { guestLink, listReservations, RESERVATION_FILTERS } from "@/server/services/reservations";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.reservations");
  return { title: t("title") };
}

export default async function ReservationsPage({ params, searchParams }: PageProps<"/[locale]/admin/reservations">) {
  await pageParams(params);
  await requireAdminPage();
  const { filter: requested } = await searchParams;
  const t = await getTranslations("admin.reservations");
  const format = await getFormatter();
  const filter = RESERVATION_FILTERS.find((candidate) => candidate === requested) ?? "upcoming";
  const reservations = await listReservations(filter, await now());

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Link href="/admin/reservations/new" className="btn btn-primary">
            <Icon name="plus" />
            {t("new")}
          </Link>
        }
      />

      <LinkTabs
        label={t("filter")}
        current={filter}
        tabs={RESERVATION_FILTERS.map((value) => ({
          value,
          label: t(`filters.${value}`),
          href: { pathname: "/admin/reservations", query: { filter: value } },
        }))}
      />

      <section className="card overflow-x-auto border border-base-300 bg-base-100">
        {reservations.length === 0 ? (
          <EmptyState
            icon="calendar"
            title={t(`empty.${filter}`)}
            body={filter === "upcoming" ? t("emptyBody") : undefined}
            action={
              filter === "upcoming" ? (
                <Link href="/admin/reservations/new" className="btn btn-primary">
                  {t("new")}
                </Link>
              ) : undefined
            }
          />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t("columns.reference")}</th>
                <th scope="col">{t("columns.guest")}</th>
                <th scope="col">{t("columns.stay")}</th>
                <th scope="col">{t("columns.status")}</th>
                <th scope="col">
                  <span className="sr-only">{t("columns.link")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((reservation) => (
                <tr key={reservation.id} className="hover:bg-base-200">
                  <th scope="row">
                    <Link href={`/admin/reservations/${reservation.id}`} className="link link-hover">
                      {reservation.reference}
                    </Link>
                  </th>
                  <td>
                    <span className="font-semibold">{reservation.guestName}</span>
                    <span className="block text-xs text-muted">
                      {reservation.property.name} · {reservation.locale.toUpperCase()}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {format.dateTimeRange(reservation.arrivalAt, reservation.departureAt, "shortDay")}
                  </td>
                  <td>
                    <StayStatusBadge phase={reservation.phase} status={reservation.status} />
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      {reservation.status === "confirmed" && (
                        <CopyButton value={guestLink(reservation)} label={t("columns.link")} compact />
                      )}
                      <Link
                        href={`/admin/reservations/${reservation.id}`}
                        className="btn btn-ghost btn-sm"
                        aria-label={t("open", { reference: reservation.reference })}
                      >
                        <Icon name="chevronRight" className="size-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
