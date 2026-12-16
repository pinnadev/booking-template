import { getTranslations } from "next-intl/server";
import { LanguageSwitch } from "@/components/guest/language-switch";
import { PageTitle } from "@/components/guest/page-title";
import { Icon, type IconName } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";
import { NAV_FORWARD } from "@/components/guest/transitions";
import { guestTitle } from "../data";

/** Phone only: the tabs that do not fit in the bottom bar. */
export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/more">) {
  return guestTitle(params, (t) => t("nav.more"));
}

export default async function MorePage({ params }: PageProps<"/[locale]/g/[token]/more">) {
  const { token } = await pageParams(params);
  const t = await getTranslations("guest.nav");

  const entries: { segment: string; icon: IconName; label: string }[] = [
    { segment: "rules", icon: "list", label: t("rules") },
    { segment: "neighborhood", icon: "pin", label: t("neighborhood") },
    { segment: "contacts", icon: "phone", label: t("contacts") },
    { segment: "extras/orders", icon: "bag", label: t("orders") },
  ];

  return (
    <>
      <PageTitle>{t("more")}</PageTitle>
      <ul className="menu w-full rounded-box border border-base-300 bg-base-100 p-1">
        {entries.map((entry) => (
          <li key={entry.segment}>
            <Link href={`/g/${token}/${entry.segment}`} transitionTypes={NAV_FORWARD} className="py-3">
              <Icon name={entry.icon} />
              <span className="flex-1">{entry.label}</span>
              <Icon name="chevronRight" className="size-4 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center justify-between">
        <span className="text-sm text-muted">{t("language")}</span>
        <LanguageSwitch />
      </div>
    </>
  );
}
