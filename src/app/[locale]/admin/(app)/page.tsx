import { getFormatter, getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon, type IconName } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { dayAsDate } from "@/lib/time";
import { now } from "@/server/clock";
import { getDashboard } from "@/server/services/dashboard";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.dashboard");
  return { title: t("title") };
}

/** Morning view: today's arrivals and departures, and what to deliver today and tomorrow. */
export default async function DashboardPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.dashboard");
  const format = await getFormatter();
  const l = localizer(locale);
  const data = await getDashboard(await now());

  const tiles: { label: string; value: number; icon: IconName; href: string }[] = [
    { label: t("arrivals"), value: data.arrivals.length, icon: "key", href: "/admin/reservations" },
    { label: t("departures"), value: data.departures.length, icon: "arrowLeft", href: "/admin/reservations" },
    { label: t("inHouse"), value: data.inHouse.length, icon: "bed", href: "/admin/reservations" },
    { label: t("toDeliver"), value: data.paidCount, icon: "truck", href: "/admin/orders" },
  ];

  const movements = [
    { title: t("arrivalsToday"), rows: data.arrivals, time: (row: (typeof data.arrivals)[number]) => row.arrivalAt },
    {
      title: t("departuresToday"),
      rows: data.departures,
      time: (row: (typeof data.arrivals)[number]) => row.departureAt,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <AdminPageHeader title={t("title")} description={format.dateTime(dayAsDate(data.today), "day")} />

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link
              href={tile.href}
              className="card gap-2 border border-base-300 bg-base-100 p-4 shadow-soft transition-colors hover:border-primary/30"
            >
              <span className="flex items-center gap-2 text-sm text-muted">
                <Icon name={tile.icon} className="size-4" />
                {tile.label}
              </span>
              <span className="text-3xl font-semibold tabular-nums">{tile.value}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-8 lg:grid-cols-2">
        {movements.map((block) => (
          <section key={block.title} className="card border border-base-300 bg-base-100">
            <h2 className="px-6 pt-6 font-semibold">{block.title}</h2>
            {block.rows.length === 0 ? (
              <p className="px-6 pt-2 pb-6 text-sm text-muted">{t("nobody")}</p>
            ) : (
              <ul className="list">
                {block.rows.map((row) => (
                  <li key={row.id}>
                    <Link href={`/admin/reservations/${row.id}`} className="list-row items-center hover:bg-base-200">
                      <span className="w-14 text-sm font-semibold tabular-nums">
                        {format.dateTime(block.time(row), "time")}
                      </span>
                      <span className="list-col-grow">
                        <span className="block font-semibold">{row.guestName}</span>
                        <span className="block text-sm text-muted">
                          {row.property.name} · {row.reference}
                        </span>
                      </span>
                      <Icon name="chevronRight" className="size-4 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <section className="card border border-base-300 bg-base-100">
        <div className="flex items-center justify-between px-6 pt-6">
          <h2 className="font-semibold">{t("deliveries")}</h2>
          <Link href="/admin/orders" className="btn btn-ghost btn-sm">
            {t("allOrders")}
          </Link>
        </div>
        {data.toDeliver.length === 0 ? (
          <EmptyState icon="truck" title={t("noDeliveries")} body={t("noDeliveriesBody")} />
        ) : (
          <ul className="list">
            {data.toDeliver.flatMap((order) =>
              order.lines.map((line) => (
                <li key={line.id} className="list-row items-center">
                  <span className={`badge ${line.serviceDay === data.today ? "badge-primary" : "badge-ghost"}`}>
                    {line.serviceDay === data.today ? t("today") : t("tomorrow")}
                  </span>
                  <span className="list-col-grow">
                    <span className="block font-semibold">{l(line.extra.name)}</span>
                    <span className="block text-sm text-muted">
                      {order.reservation.guestName} · {order.reservation.property.name} · #{order.number}
                    </span>
                  </span>
                  <span className="text-sm text-muted">{line.extra.provider?.name ?? t("noProvider")}</span>
                </li>
              )),
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
