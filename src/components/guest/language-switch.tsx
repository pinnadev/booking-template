"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const VARIANTS = {
  default: { group: "join", item: "btn join-item", active: "btn-active" },
  compact: { group: "join", item: "btn btn-ghost join-item px-3", active: "btn-active" },
  /** Over a photo: a small frosted pill that stays readable on any picture. */
  overlay: {
    group: "flex rounded-full bg-base-100/90 p-1 shadow-soft backdrop-blur",
    item: "grid h-9 min-w-11 place-items-center rounded-full px-3 text-sm font-semibold",
    active: "bg-neutral text-neutral-content",
  },
} as const;

/** Switches the guidebook language and keeps the current tab. */
export function LanguageSwitch({ variant = "default" }: { variant?: keyof typeof VARIANTS }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  const style = VARIANTS[variant];

  return (
    <div className={style.group} role="group" aria-label={t("language")}>
      {routing.locales.map((candidate) => (
        <Link
          key={candidate}
          href={pathname}
          locale={candidate}
          lang={candidate}
          hrefLang={candidate}
          aria-current={candidate === locale ? "true" : undefined}
          className={`${style.item} ${candidate === locale ? style.active : ""}`}
        >
          <span aria-hidden="true">{candidate.toUpperCase()}</span>
          <span className="sr-only">{t(`languageNames.${candidate}`)}</span>
        </Link>
      ))}
    </div>
  );
}
