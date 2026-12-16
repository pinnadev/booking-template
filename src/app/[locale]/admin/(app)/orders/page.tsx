import { getFormatter, getTranslations } from "next-intl/server";
import { OrderActions } from "@/components/admin/order-actions";
import { OrderLineSummary } from "@/components/admin/order-line-summary";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { AdminPageHeader, LinkTabs } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { ADMIN_ORDER_FILTERS, listOrders } from "@/server/services/orders";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.orders");
  return { title: t("title") };
}

export default async function OrdersPage({ params, searchParams }: PageProps<"/[locale]/admin/orders">) {
  const { locale } = await pageParams(params);
  await requireAdminPage();
  const { status } = await searchParams;
  const t = await getTranslations("admin.orders");
  const format = await getFormatter();
  const l = localizer(locale);
  const filter = ADMIN_ORDER_FILTERS.find((candidate) => candidate === status) ?? "paid";
  const orders = await listOrders(filter);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title={t("title")} description={t("description")} />

      <LinkTabs
        label={t("filter")}
        current={filter}
        tabs={ADMIN_ORDER_FILTERS.map((value) => ({
          value,
          label: t(`filters.${value}`),
          href: { pathname: "/admin/orders", query: { status: value } },
        }))}
      />

      {orders.length === 0 ? (
        <section className="card border border-base-300 bg-base-100">
          <EmptyState icon="inbox" title={t(`empty.${filter}`)} />
        </section>
      ) : (
        <ul className="flex flex-col gap-4">
          {orders.map((order) => (
            <li key={order.id} className="card border border-base-300 bg-base-100">
              <div className="card-body gap-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <p className="flex items-center gap-2 font-semibold">
                      #{order.number}
                      <OrderStatusBadge status={order.status} />
                    </p>
                    <Link
                      href={`/admin/reservations/${order.reservationId}`}
                      className="link link-hover text-sm text-muted"
                    >
                      {order.reservation.guestName} · {order.reservation.reference} · {order.reservation.property.name}
                    </Link>
                    {order.paidAt && (
                      <p className="text-xs text-muted">
                        {t("paidAt", { date: format.dateTime(order.paidAt, "dayTime") })}
                      </p>
                    )}
                  </div>
                  <p className="text-xl font-semibold tabular-nums">{format.number(order.totalCents / 100, "price")}</p>
                </div>
                <ul className="list rounded-field border border-base-300">
                  {order.lines.map((line) => (
                    <li key={line.id} className="list-row items-center">
                      <div className="list-col-grow">
                        <p className="font-semibold">{l(line.extra.name)}</p>
                        <OrderLineSummary
                          pricing={line.extra.pricing}
                          details={line.details}
                          serviceDay={line.serviceDay}
                          locale={locale}
                        />
                      </div>
                      <div className="text-right text-sm">
                        <p>{line.extra.provider?.name ?? t("noProvider")}</p>
                        {line.extra.provider?.phone && (
                          <a href={`tel:${line.extra.provider.phone.replaceAll(" ", "")}`} className="link text-muted">
                            {line.extra.provider.phone}
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                {order.status === "paid" && <OrderActions orderId={order.id} number={order.number} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
