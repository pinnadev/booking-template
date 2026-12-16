import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ExtraForm } from "@/components/guest/extra-form";
import { BundleContents, ExtraPhoto } from "@/components/guest/home-sections";
import { NAV_BACK } from "@/components/guest/transitions";
import { PageTitle } from "@/components/guest/page-title";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { localize } from "@/domain/localized";
import { stayDays } from "@/domain/stay";
import { loadGuestView, guestTitle } from "../../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/extras/[slug]">) {
  const { locale, token, slug } = await params;
  const view = await loadGuestView(token);
  const extra = view.extras.find((candidate) => candidate.slug === slug);
  return guestTitle(params, (t) => (extra ? localize(extra.name, locale === "en" ? "en" : "fr") : t("extras.title")));
}

export default async function ExtraPage({ params }: PageProps<"/[locale]/g/[token]/extras/[slug]">) {
  const { locale, token, slug } = await pageParams(params);
  const l = localizer(locale);
  const view = await loadGuestView(token);
  const extra = view.extras.find((candidate) => candidate.slug === slug);
  if (!extra) notFound();
  const t = await getTranslations("guest.extras");
  const format = await getFormatter();

  return (
    <>
      <Link
        href={`/g/${token}/extras`}
        transitionTypes={NAV_BACK}
        className="mb-4 flex w-fit items-center gap-1 text-sm text-muted"
      >
        <Icon name="arrowLeft" className="size-4" />
        {t("title")}
      </Link>
      <ExtraPhoto extra={extra} className="mb-6 aspect-[16/9] w-full rounded-box" />
      <PageTitle description={l(extra.description)}>{l(extra.name)}</PageTitle>
      {extra.kind === "bundle" && extra.includes && (
        <div className="-mt-2 mb-6">
          <BundleContents kinds={extra.includes} />
        </div>
      )}
      {extra.bookableUntil ? (
        <>
          <p className="mb-6 flex items-center gap-2 text-sm text-warning">
            <Icon name="calendar" className="size-4" />
            {t("bookBy", { deadline: format.dateTime(extra.bookableUntil, "dayTime") })}
          </p>
          <ExtraForm extra={extra} stayDays={stayDays(view.reservation)} />
        </>
      ) : (
        <p className="alert">{t("closed")}</p>
      )}
    </>
  );
}
