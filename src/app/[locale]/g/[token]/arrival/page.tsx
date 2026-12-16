import { getFormatter, getTranslations } from "next-intl/server";
import { PageTitle, SectionTitle } from "@/components/guest/page-title";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icon";
import { localizer, pageParams } from "@/i18n/page";
import { dayAsDate } from "@/lib/time";
import { loadGuestView, guestTitle } from "../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/arrival">) {
  return guestTitle(params, (t) => t("arrival.title"));
}

export default async function ArrivalPage({ params }: PageProps<"/[locale]/g/[token]/arrival">) {
  const { locale, token } = await pageParams(params);
  const view = await loadGuestView(token);
  const t = await getTranslations("guest.arrival");
  const format = await getFormatter();
  const l = localizer(locale);
  const { arrival } = view.property.guidebook;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(view.property.address)}`;

  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <div className="flex flex-col gap-8">
        <section className="card border border-base-300 bg-base-100 shadow-soft">
          <div className="card-body gap-3">
            <h2 className="text-sm text-muted">{t("address")}</h2>
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold">{view.property.address}</p>
              <CopyButton value={view.property.address} label={t("address")} className="btn" />
            </div>
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="btn">
              <Icon name="pin" />
              {t("openDirections")}
            </a>
          </div>
        </section>

        {view.access ? (
          <section className="card border border-primary/20 bg-base-100 shadow-soft">
            <div className="card-body gap-3">
              <h2 className="text-sm text-muted">{t("doorCode")}</h2>
              <div className="flex items-center justify-between gap-3">
                <p className="font-code text-2xl font-semibold">{view.access.doorCode}</p>
                <CopyButton value={view.access.doorCode} label={t("doorCode")} className="btn btn-primary" />
              </div>
            </div>
          </section>
        ) : (
          <section className="card flex-row items-center gap-4 border border-base-300 bg-base-100 p-4">
            <Icon name="lock" className="size-6 text-muted" />
            <div>
              <p className="font-semibold">{t("doorCode")}</p>
              <p className="text-sm text-muted">
                {view.phase === "ended"
                  ? t("codeClosed")
                  : t("codeLocked", { day: format.dateTime(dayAsDate(view.accessVisibleFrom), "day") })}
              </p>
            </div>
          </section>
        )}

        <section className="flex flex-col gap-3">
          <SectionTitle>{t("findIt")}</SectionTitle>
          <ol className="list rounded-box border border-base-300 bg-base-100">
            {arrival.steps.map((step, index) => (
              <li key={index} className="list-row">
                <span className="grid size-8 place-items-center rounded-full bg-primary/5 text-sm font-semibold text-primary">
                  {index + 1}
                </span>
                <div className="flex flex-col gap-3">
                  <p>{l(step.text)}</p>
                  {step.photoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server
                    <img
                      src={step.photoUrl}
                      alt=""
                      loading="lazy"
                      className="aspect-video w-full max-w-md rounded-field object-cover"
                    />
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle>{t("gettingHere")}</SectionTitle>
          <ul className="list rounded-box border border-base-300 bg-base-100">
            {arrival.routes.map((route) => (
              <li key={route.from.fr} className="list-row">
                <div className="list-col-grow">
                  <p className="font-semibold">{l(route.from)}</p>
                  <p className="text-sm text-muted">{l(route.directions)}</p>
                </div>
                <span className="text-sm text-muted">{l(route.duration)}</span>
              </li>
            ))}
            <li className="list-row">
              <div className="list-col-grow">
                <p className="font-semibold">{t("parking")}</p>
                <p className="text-sm text-muted">{l(arrival.parking)}</p>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
