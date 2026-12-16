import { getTranslations } from "next-intl/server";
import type { OrderStatus } from "@/server/db/schema";

const TONE: Record<OrderStatus, string> = {
  pendingPayment: "badge-ghost",
  paid: "badge-warning badge-soft",
  delivered: "badge-success badge-soft",
  cancelled: "badge-error badge-soft",
};

export async function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const t = await getTranslations("admin.orderStatus");
  return <span className={`badge whitespace-nowrap ${TONE[status]}`}>{t(status)}</span>;
}
