"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { Icon } from "@/components/ui/icon";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import type { OrderFeedQuery as OrderFeedResult } from "@/graphql/generated/graphql";
import { Link, useRouter } from "@/i18n/navigation";

const OrderFeedQuery = graphql(`
  query OrderFeed {
    orderFeed {
      toDeliver
      latest {
        id
        number
        totalCents
        guestName
      }
    }
  }
`);

type LatestOrder = NonNullable<OrderFeedResult["orderFeed"]["latest"]>;

/** How often the back-office asks for new orders, while the tab is visible. */
const POLL_MS = 20_000;
/** Number of the last order this browser has been told about. */
const LAST_SEEN_KEY = "ga_last_order_seen";

/** Paid orders waiting for delivery, shared by the alert (writer) and the menu badge (reader). */
const useOrdersToDeliver = create<{ count: number | null; set: (count: number) => void }>((set) => ({
  count: null,
  set: (count) => set({ count }),
}));

/**
 * Alerts the concierge on each new paid order, on every back-office page: a toast with
 * the guest and the amount, the count on "Orders" in the menu, and the page data
 * refreshed. The first visit only records the latest order, so old orders never alert.
 */
export function OrderAlert() {
  const t = useTranslations("admin.orderAlert");
  const format = useFormatter();
  const router = useRouter();
  const setCount = useOrdersToDeliver((state) => state.set);
  const [alerts, setAlerts] = useState<LatestOrder[]>([]);

  useEffect(() => {
    async function poll() {
      if (document.visibilityState !== "visible") return;
      let feed: OrderFeedResult["orderFeed"];
      try {
        feed = (await gqlRequest(OrderFeedQuery)).orderFeed;
      } catch {
        return; // Offline or signed out: the next poll tries again.
      }
      setCount(feed.toDeliver);
      // Absent: first visit in this browser, nothing to alert on. "0": no order existed yet.
      const seen = localStorage.getItem(LAST_SEEN_KEY);
      const latest = feed.latest;
      localStorage.setItem(LAST_SEEN_KEY, String(latest?.number ?? 0));
      if (!latest || seen === null || latest.number <= Number(seen)) return;
      setAlerts((current) => [...current.filter((alert) => alert.id !== latest.id), latest]);
      router.refresh();
    }

    void poll();
    const timer = window.setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [router, setCount]);

  if (alerts.length === 0) return null;
  const dismiss = (id: string) => setAlerts((current) => current.filter((alert) => alert.id !== id));

  return (
    <div className="toast toast-end toast-bottom z-50" role="status" aria-live="polite">
      {alerts.map((alert) => (
        <div key={alert.id} className="alert flex items-start gap-3 border border-base-300 bg-base-100 shadow-soft">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-success/10 text-success">
            <Icon name="inbox" className="size-5" />
          </span>
          <div className="flex flex-col gap-1 text-left">
            <p className="font-semibold">{t("title", { number: alert.number })}</p>
            <p className="text-sm text-muted">
              {alert.guestName} · {format.number(alert.totalCents / 100, "price")}
            </p>
            <Link href="/admin/orders" className="link text-sm" onClick={() => dismiss(alert.id)}>
              {t("open")}
            </Link>
          </div>
          <button
            type="button"
            className="btn btn-square btn-ghost btn-sm"
            aria-label={t("dismiss")}
            onClick={() => dismiss(alert.id)}
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Count of orders to deliver, next to "Orders" in the menu. Hidden at zero and before the first poll. */
export function OrdersToDeliverBadge() {
  const t = useTranslations("admin.orderAlert");
  const count = useOrdersToDeliver((state) => state.count);
  if (!count) return null;
  return (
    <span className="badge badge-primary badge-sm ml-auto" aria-label={t("toDeliver", { count })}>
      {count}
    </span>
  );
}
