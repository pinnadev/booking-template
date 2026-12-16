import { getFormatter, getTranslations } from "next-intl/server";
import { ClearCartOnPaid } from "@/components/guest/clear-cart-on-paid";
import { PageTitle } from "@/components/guest/page-title";
import { SuccessMark } from "@/components/guest/success-mark";
import { EmptyState } from "@/components/ui/empty-state";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { dayAsDate } from "@/lib/time";
import type { OrderStatus } from "@/server/db/schema";
import { listGuestOrders } from "@/server/services/guest";
import { guestTitle } from "../../data";

/** Where an order stands, as a two-step timeline: confirmed (paid), then delivered. */
function OrderTimeline({ status, labels }: { status: OrderStatus; labels: { paid: string; delivered: string } }) {
  if (status === "cancelled") return null;
  return (
    <ul className="steps steps-horizontal w-full text-xs">
      <li className="step step-success">{labels.paid}</li>
      <li className={`step ${status === "delivered" ? "step-success" : ""}`}>{labels.delivered}</li>
    </ul>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/extras/orders">) {
  return guestTitle(params, (t) => t("orders.title"));
}

export default async function GuestOrdersPage({
  params,
  searchParams,
}: PageProps<"/[locale]/g/[token]/extras/orders">) {
  const { locale, token } = await pageParams(params);
  const { paid } = await searchParams;
  const t = await getTranslations("guest.orders");
  const format = await getFormatter();
  const l = localizer(locale);
  const orders = await listGuestOrders(token);
  const justPaid = typeof paid === "string";
  const paidOrder = justPaid ? orders.find((order) => order.id === paid) : undefined;

  return (
    <>
      {justPaid && <ClearCartOnPaid />}
      {justPaid ? (
        // The peak of the purchase: say clearly that it worked and what happens next.
        <section role="status" className="mb-8 flex flex-col items-center gap-3 text-center">
          {paidOrder ? (
            <>
              <SuccessMark />
              <h1 className="text-2xl font-semibold tracking-tight">{t("paidTitle")}</h1>
              <p className="max-w-sm text-muted">{t("paidBody")}</p>
            </>
          ) : (
            <>
              <span className="loading loading-spinner loading-lg text-primary" aria-hidden="true" />
              <h1 className="text-2xl font-semibold tracking-tight">{t("processingTitle")}</h1>
              {/* Stripe redirects before its webhook may have arrived: say so instead of showing a stale list. */}
              <p className="max-w-sm text-muted">{t("processing")}</p>
              <Link href={{ pathname: `/g/${token}/extras/orders`, query: { paid } }} className="btn btn-ghost">
                {t("refresh")}
              </Link>
            </>
          )}
        </section>
      ) : (
        <PageTitle>{t("title")}</PageTitle>
      )}

      {orders.length === 0 ? (
        <div className="card border border-base-300 bg-base-100">
          <EmptyState
            icon="bag"
            title={t("empty")}
            body={t("emptyBody")}
            action={
              <Link href={`/g/${token}/extras`} className="btn btn-primary">
                {t("browseExtras")}
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {orders.map((order) => (
            <li
              key={order.id}
              className={`card border bg-base-100 ${order.id === paid ? "border-success/40 shadow-soft" : "border-base-300"}`}
            >
              <div className="card-body gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <p className="font-semibold">{order.lines.map((line) => l(line.extra.name)).join(", ")}</p>
                    <p className="text-sm text-muted">
                      {t("number", { number: order.number })} ·{" "}
                      {order.lines.map((line) => format.dateTime(dayAsDate(line.serviceDay), "shortDay")).join(", ")}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{format.number(order.totalCents / 100, "price")}</p>
                </div>
                {order.status === "cancelled" ? (
                  <span className="badge badge-ghost">{t("status.cancelled")}</span>
                ) : (
                  <OrderTimeline
                    status={order.status}
                    labels={{ paid: t("status.paid"), delivered: t("status.delivered") }}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
