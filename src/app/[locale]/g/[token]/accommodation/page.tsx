import { getFormatter, getTranslations } from "next-intl/server";
import { WifiCard } from "@/components/guest/home-sections";
import { PageTitle, SectionTitle } from "@/components/guest/page-title";
import { Icon } from "@/components/ui/icon";
import { localizer, pageParams } from "@/i18n/page";
import { dayAsDate } from "@/lib/time";
import { loadGuestView, guestTitle } from "../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/accommodation">) {
  return guestTitle(params, (t) => t("accommodation.title"));
}

export default async function AccommodationPage({ params }: PageProps<"/[locale]/g/[token]/accommodation">) {
  const { locale, token } = await pageParams(params);
  const view = await loadGuestView(token);
  const t = await getTranslations("guest.accommodation");
  const format = await getFormatter();
  const l = localizer(locale);
  const book = view.property.guidebook;

  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <div className="flex flex-col gap-8">
        {book.photos.length > 0 && (
          <section id="photos" className="flex scroll-mt-24 flex-col gap-3" aria-label={t("photos")}>
            {/* Focusable on a phone, where it scrolls sideways, so the keyboard can scroll it too. */}
            <ul
              tabIndex={book.photos.length > 1 ? 0 : undefined}
              className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 [scrollbar-width:none] focus-visible:-outline-offset-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0"
            >
              {book.photos.map((photo, index) => (
                <li
                  key={photo.url}
                  className={`w-[85%] shrink-0 snap-center sm:w-auto ${index === 0 ? "sm:col-span-2" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server */}
                  <img
                    src={photo.url}
                    alt={l(photo.alt)}
                    loading={index === 0 ? "eager" : "lazy"}
                    className={`aspect-[4/3] w-full rounded-box object-cover ${index === 0 ? "sm:aspect-video" : ""}`}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {view.access ? (
          <WifiCard access={view.access} />
        ) : (
          <p className="flex items-center gap-3 rounded-box border border-base-300 bg-base-100 p-4 text-sm text-muted">
            <Icon name="lock" />
            {view.phase === "ended"
              ? t("wifiClosed")
              : t("wifiLocked", { day: format.dateTime(dayAsDate(view.accessVisibleFrom), "day") })}
          </p>
        )}

        <section className="flex flex-col gap-3">
          <SectionTitle>{t("equipment")}</SectionTitle>
          <div className="join join-vertical w-full">
            {book.equipment.map((item) => (
              <details
                key={item.name.fr}
                className="collapse collapse-arrow join-item border border-base-300 bg-base-100"
              >
                <summary className="collapse-title flex items-center gap-3 font-semibold">
                  {item.photoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server
                    <img src={item.photoUrl} alt="" loading="lazy" className="size-10 rounded-field object-cover" />
                  )}
                  {l(item.name)}
                </summary>
                <div className="collapse-content flex flex-col gap-3 text-sm">
                  <p className="whitespace-pre-line">{l(item.instructions)}</p>
                  {item.photoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server
                    <img
                      src={item.photoUrl}
                      alt={l(item.name)}
                      loading="lazy"
                      className="w-full max-w-sm rounded-field"
                    />
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>

        {book.warnings.length > 0 && (
          <section className="flex flex-col gap-3">
            <SectionTitle>{t("warnings")}</SectionTitle>
            {book.warnings.map((warning) => (
              <div key={warning.fr} role="note" className="alert alert-warning alert-soft">
                <Icon name="alert" />
                <span>{l(warning)}</span>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
