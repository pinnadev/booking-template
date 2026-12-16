import { getFormatter, getTranslations } from "next-intl/server";
import type { OrderLineInput, Pricing } from "@/domain/extras";
import { localize, type Locale } from "@/domain/localized";
import { dayAsDate } from "@/lib/time";

/**
 * What the guest chose, in words, for the person who delivers it:
 * "2 × Croissant, 1 × Baguette", "Gare Saint-Jean, aller-retour, 14:30"…
 */
export async function OrderLineSummary({
  pricing,
  details,
  serviceDay,
  locale,
}: {
  pricing: Pricing;
  details: Record<string, unknown>;
  serviceDay: string;
  locale: Locale;
}) {
  const t = await getTranslations("admin.orders.line");
  const format = await getFormatter();
  const input = details as OrderLineInput;
  const optionName = (id: string | undefined) =>
    "options" in pricing
      ? localize(pricing.options.find((option) => option.id === id)?.name ?? { fr: "?", en: "?" }, locale)
      : "";

  const parts: string[] = [format.dateTime(dayAsDate(serviceDay), "shortDay")];
  switch (pricing.mode) {
    case "items":
      parts.push((input.items ?? []).map((item) => `${item.quantity} × ${optionName(item.optionId)}`).join(", "));
      break;
    case "optionPerPerson":
      parts.push(`${optionName(input.optionId)} · ${t("people", { count: input.quantity ?? 1 })}`);
      break;
    case "route":
      parts.push(optionName(input.optionId));
      if (input.roundTrip) parts.push(t("roundTrip"));
      if (input.serviceTime) parts.push(input.serviceTime);
      break;
    case "perUnitPerDay":
      parts.push(t("units", { count: input.quantity ?? 1 }), t("days", { count: input.days ?? 1 }));
      break;
    case "flat":
      break;
  }
  return <span className="block text-sm text-muted">{parts.filter(Boolean).join(" · ")}</span>;
}
