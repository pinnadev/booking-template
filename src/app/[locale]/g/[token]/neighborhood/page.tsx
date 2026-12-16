import { getTranslations } from "next-intl/server";
import { PageTitle } from "@/components/guest/page-title";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { PLACE_CATEGORIES } from "@/domain/guidebook";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { loadGuestView, guestTitle } from "../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/neighborhood">) {
  return guestTitle(params, (t) => t("neighborhood.title"));
}

export default async function NeighborhoodPage({
  params,
  searchParams,
}: PageProps<"/[locale]/g/[token]/neighborhood">) {
  const { locale, token } = await pageParams(params);
  const { category } = await searchParams;
  const view = await loadGuestView(token);
  const t = await getTranslations("guest.neighborhood");
  const places = view.property.guidebook.places;
  const available = PLACE_CATEGORIES.filter((candidate) => places.some((place) => place.category === candidate));
  const active = available.find((candidate) => candidate === category) ?? available[0];

  return (
    <>
      <PageTitle description={t("description")}>{t("title")}</PageTitle>
      {available.length === 0 ? (
        <div className="card border border-base-300 bg-base-100">
          <EmptyState icon="pin" title={t("empty")} />
        </div>
      ) : (
        <>
          <nav className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1" aria-label={t("categories")}>
            {available.map((candidate) => (
              <Link
                key={candidate}
                href={{ pathname: `/g/${token}/neighborhood`, query: { category: candidate } }}
                aria-current={candidate === active ? "page" : undefined}
                className={`btn shrink-0 rounded-full ${candidate === active ? "btn-neutral" : ""}`}
              >
                {t(`category.${candidate}`)}
              </Link>
            ))}
          </nav>
          <ul className="flex flex-col gap-3">
            {places
              .filter((place) => place.category === active)
              .map((place) => (
                <li key={place.name} className="card overflow-hidden border border-base-300 bg-base-100">
                  {place.photoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server
                    <img src={place.photoUrl} alt="" loading="lazy" className="aspect-[2/1] w-full object-cover" />
                  )}
                  <div className="flex flex-col gap-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-semibold">{place.name}</h2>
                      {place.walkMinutes !== null && (
                        <span className="badge shrink-0 bg-primary/5 text-primary">
                          {t("walk", { minutes: place.walkMinutes })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm">{localizer(locale)(place.description)}</p>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-fit items-center gap-1 text-xs text-muted hover:text-base-content"
                    >
                      <Icon name="pin" className="size-3.5" />
                      {place.address}
                    </a>
                  </div>
                </li>
              ))}
          </ul>
        </>
      )}
    </>
  );
}
