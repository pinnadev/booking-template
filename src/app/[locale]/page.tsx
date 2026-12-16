import { getTranslations } from "next-intl/server";
import { LanguageSwitch } from "@/components/guest/language-switch";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";

export async function generateMetadata() {
  const t = await getTranslations("home");
  return { title: { absolute: t("metaTitle") }, description: t("body") };
}

/**
 * Public home page. Guests open their own guidebook with the personal link the
 * concierge sends them; someone landing here without it learns where to find it.
 * Staff reach the back-office from the discreet link at the bottom.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  await pageParams(params);
  const t = await getTranslations("home");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-6 py-6">
      <header className="flex items-center justify-between gap-3">
        <span className="font-semibold">Guest Adam</span>
        <LanguageSwitch variant="compact" />
      </header>

      <div className="flex flex-1 flex-col justify-center gap-8 py-12">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-primary">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance">{t("title")}</h1>
          <p className="text-lg text-muted">{t("body")}</p>
        </div>

        <ul className="list rounded-box border border-base-300 bg-base-100 shadow-soft">
          {(["link", "content", "help"] as const).map((item) => (
            <li key={item} className="list-row items-start">
              <span className="grid size-10 place-items-center rounded-field bg-primary/5 text-primary">
                <Icon name={ICONS[item]} className="size-5" />
              </span>
              <div className="flex flex-col gap-1">
                <p className="font-semibold">{t(`${item}.title`)}</p>
                <p className="text-sm text-muted">{t(`${item}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-4 text-sm text-muted">
        <span>{t("footer")}</span>
        <Link href="/admin/login" className="link link-hover">
          {t("staff")}
        </Link>
      </footer>
    </main>
  );
}

const ICONS = { link: "key", content: "bed", help: "phone" } as const;
