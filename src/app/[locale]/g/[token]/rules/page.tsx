import { getTranslations } from "next-intl/server";
import { DepartureChecklist } from "@/components/guest/departure-checklist";
import { PageTitle } from "@/components/guest/page-title";
import { Icon } from "@/components/ui/icon";
import { localizer, pageParams } from "@/i18n/page";
import { loadGuestView, guestTitle } from "../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/rules">) {
  return guestTitle(params, (t) => t("rules.title"));
}

export default async function RulesPage({ params }: PageProps<"/[locale]/g/[token]/rules">) {
  const { locale, token } = await pageParams(params);
  const view = await loadGuestView(token);
  const t = await getTranslations("guest.rules");
  const { rules, checkoutChecklist } = view.property.guidebook;

  const items = [
    { key: "pets", allowed: rules.pets },
    { key: "smoking", allowed: rules.smoking },
    { key: "parties", allowed: rules.parties },
  ] as const;

  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <div className="flex flex-col gap-8">
        {/* Red is kept for real emergencies: a rule is shown with an icon, not an alarm colour. */}
        <ul className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <li key={item.key} className="card gap-2 border border-base-300 bg-base-100 p-4">
              <span
                className={`grid size-8 place-items-center rounded-full ${item.allowed ? "bg-success/10 text-success" : "bg-base-200 text-muted"}`}
              >
                <Icon name={item.allowed ? "check" : "close"} className="size-4" />
              </span>
              <p className="font-semibold">{t(`${item.key}.label`)}</p>
              <p className="text-sm text-muted">{t(`${item.key}.${item.allowed ? "allowed" : "forbidden"}`)}</p>
            </li>
          ))}
          <li className="card gap-2 border border-base-300 bg-base-100 p-4">
            <span className="grid size-8 place-items-center rounded-full bg-base-200 text-muted">
              <Icon name="lock" className="size-4" />
            </span>
            <p className="font-semibold">{t("quietHours")}</p>
            <p className="text-sm text-muted">{t("quietHoursRange", rules.quietHours)}</p>
          </li>
        </ul>
        <p className="text-sm text-muted">{t("departureAt", { time: view.property.checkOutTime })}</p>
        <DepartureChecklist
          items={checkoutChecklist.map(localizer(locale))}
          confirmable={view.phase === "departureDay"}
        />
      </div>
    </>
  );
}
