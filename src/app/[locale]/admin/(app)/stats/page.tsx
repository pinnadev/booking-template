import { getFormatter, getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { localizer, pageParams } from "@/i18n/page";
import { getSalesStats } from "@/server/services/orders";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.stats");
  return { title: t("title") };
}

export default async function StatsPage({ params }: PageProps<"/[locale]/admin/stats">) {
  const { locale } = await pageParams(params);
  await requireAdminPage();
  const l = localizer(locale);
  const t = await getTranslations("admin.stats");
  const format = await getFormatter();
  const stats = await getSalesStats();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title={t("title")} description={t("description")} />
      <div className="stats stats-vertical border border-base-300 bg-base-100 sm:stats-horizontal">
        <div className="stat">
          <div className="stat-title">{t("revenue")}</div>
          <div className="stat-value text-3xl font-semibold tabular-nums">
            {format.number(stats.revenueCents / 100, "price")}
          </div>
        </div>
        <div className="stat">
          <div className="stat-title">{t("orders")}</div>
          <div className="stat-value text-3xl font-semibold tabular-nums">{stats.orderCount}</div>
        </div>
      </div>
      <section className="card overflow-x-auto border border-base-300 bg-base-100">
        <h2 className="px-6 pt-6 font-semibold">{t("topExtras")}</h2>
        {stats.topExtras.length === 0 ? (
          <EmptyState icon="chart" title={t("empty")} />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t("columns.extra")}</th>
                <th scope="col" className="text-right">
                  {t("columns.sold")}
                </th>
                <th scope="col" className="text-right">
                  {t("columns.revenue")}
                </th>
              </tr>
            </thead>
            <tbody>
              {stats.topExtras.map((row) => (
                <tr key={row.extraId}>
                  <th scope="row">{l(row.name)}</th>
                  <td className="text-right tabular-nums">{row.sold}</td>
                  <td className="text-right font-semibold tabular-nums">
                    {format.number(row.revenueCents / 100, "price")}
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
