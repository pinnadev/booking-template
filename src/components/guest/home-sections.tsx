import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import { ViewTransition, type ReactNode } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon, type IconName } from "@/components/ui/icon";
import { EXTRA_KINDS, startingPrice, type ExtraKind } from "@/domain/extras";
import { localize, type Locale } from "@/domain/localized";
import { wifiQrPayload } from "@/domain/wifi";
import { Link } from "@/i18n/navigation";
import type { GuestView } from "@/server/services/guest";
import { GUIDEBOOK_CHAPTERS } from "./chapters";
import { ExpressBookButton } from "./express-book-button";
import { LanguageSwitch } from "./language-switch";
import { extraPhotoName, NAV_FORWARD } from "./transitions";
import { SectionTitle } from "./page-title";

/**
 * Top of the home screen. On a phone the cover photo starts at the very top of the
 * screen (no app bar above it), with the property name and the language switch
 * floating on it; swipe for the other photos. On a computer, a gallery: the cover
 * large, two more beside it. Without photos, a simple title row. In the classic menu
 * layout the top bar already shows the name and the language: nothing floats on the photo.
 */
export async function CoverPhotos({ view }: { view: GuestView }) {
  const t = await getTranslations("guest.home");
  const locale = (await getLocale()) as Locale;
  const photos = view.property.guidebook.photos;
  const accommodation = `/g/${view.reservation.accessToken}/accommodation#photos`;
  const topBar = view.property.guestLayout === "menu";

  if (photos.length === 0) {
    if (topBar) return null;
    return (
      <div className="flex items-center justify-between gap-3 pt-2 lg:hidden">
        <span className="flex min-w-0 items-center gap-3">
          <span className="truncate font-semibold">{view.property.name}</span>
        </span>
        <LanguageSwitch variant="compact" />
      </div>
    );
  }

  const side = photos.slice(1, 3);
  const hidden = photos.length - 1 - side.length;
  return (
    <>
      <div className="relative -mx-4 lg:hidden">
        {/* Focusable, so the keyboard can scroll through the photos too. */}
        <ul
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] focus-visible:-outline-offset-2"
          aria-label={t("photos")}
          tabIndex={photos.length > 1 ? 0 : undefined}
        >
          {photos.map((photo, index) => (
            <li key={photo.url} className="w-full shrink-0 snap-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server */}
              <img
                src={photo.url}
                alt={localize(photo.alt, locale)}
                className="aspect-[4/3] w-full object-cover"
                fetchPriority={index === 0 ? "high" : undefined}
                loading={index === 0 ? "eager" : "lazy"}
              />
            </li>
          ))}
        </ul>
        {!topBar && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
            <span className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-full bg-base-100/90 px-4 py-1.5 shadow-soft backdrop-blur">
              <span className="truncate text-sm font-semibold">{view.property.name}</span>
            </span>
            <span className="pointer-events-auto">
              <LanguageSwitch variant="overlay" />
            </span>
          </div>
        )}
        {photos.length > 1 && (
          <span className="absolute right-3 bottom-3 rounded-full bg-neutral/70 px-3 py-1 text-xs text-neutral-content">
            {t("photoCount", { count: photos.length })}
          </span>
        )}
      </div>

      <div
        className={`hidden h-[420px] gap-2 overflow-hidden rounded-box lg:grid ${side.length ? "grid-cols-3 grid-rows-2" : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server */}
        <img
          src={photos[0].url}
          alt={localize(photos[0].alt, locale)}
          className={`size-full object-cover ${side.length ? "col-span-2 row-span-2" : ""}`}
          fetchPriority="high"
        />
        {side.map((photo, index) => (
          <div key={photo.url} className={`relative ${side.length === 1 ? "row-span-2" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server */}
            <img src={photo.url} alt={localize(photo.alt, locale)} className="size-full object-cover" />
            {hidden > 0 && index === side.length - 1 && (
              <Link
                href={accommodation}
                className="absolute right-3 bottom-3 rounded-full bg-base-100/90 px-4 py-2 text-sm font-semibold shadow-soft"
              >
                {t("morePhotos", { count: hidden })}
              </Link>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/** A photo at a fixed size (extra, place, equipment); nothing when there is none (no empty placeholder). */
export function Thumb({ src, className }: { src: string | null | undefined; className: string }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server
  return <img src={src} alt="" loading="lazy" className={`object-cover ${className}`} />;
}

/**
 * An extra's photo, named so that it moves from the card to the photo at the top of
 * the extra's page (and back). Nothing when the extra has no photo.
 */
export function ExtraPhoto({
  extra,
  className,
}: {
  extra: { id: string; imageUrl?: string | null };
  className: string;
}) {
  if (!extra.imageUrl) return null;
  return (
    <ViewTransition name={extraPhotoName(extra.id)} share="morph" default="none">
      <Thumb src={extra.imageUrl} className={className} />
    </ViewTransition>
  );
}

/** Headline of the home screen: a date line, the title and one sentence. `mark` is shown above, for peak moments. */
export function HomeHeading({
  eyebrow,
  title,
  body,
  mark,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  mark?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      {mark && <div className="mb-2">{mark}</div>}
      <p className="text-sm font-semibold text-primary">{eyebrow}</p>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {body && <p className="text-muted">{body}</p>}
    </section>
  );
}

export async function StayDates({ view }: { view: GuestView }) {
  const t = await getTranslations("guest.stay");
  const format = await getFormatter();
  const { reservation } = view;
  return (
    <section className="card border border-base-300 bg-base-100 shadow-soft">
      <div className="grid grid-cols-2 divide-x divide-base-300">
        <div className="flex flex-col gap-1 p-4">
          <p className="text-xs text-muted">{t("arrival")}</p>
          <p className="font-semibold">{format.dateTime(reservation.arrivalAt, "shortDay")}</p>
          <p className="text-sm text-muted">{t("from", { time: format.dateTime(reservation.arrivalAt, "time") })}</p>
        </div>
        <div className="flex flex-col gap-1 p-4">
          <p className="text-xs text-muted">{t("departure")}</p>
          <p className="font-semibold">{format.dateTime(reservation.departureAt, "shortDay")}</p>
          <p className="text-sm text-muted">
            {t("before", { time: format.dateTime(reservation.departureAt, "time") })}
          </p>
        </div>
      </div>
      <div className="flex justify-between border-t border-base-300 px-4 py-3 text-sm text-muted">
        <span>{reservation.guestCount ? t("guests", { count: reservation.guestCount }) : reservation.guestName}</span>
        <span>{t("reference", { reference: reservation.reference })}</span>
      </div>
    </section>
  );
}

/**
 * Wifi, large, for the first minutes in the apartment, with a QR code that joins the
 * network when scanned with a phone camera. On a computer the code sits beside the
 * password (scan it with the phone); on a phone, whose own camera cannot scan its
 * screen, it is folded away, to connect another device (a laptop, a travel companion).
 */
export async function WifiCard({ access }: { access: NonNullable<GuestView["access"]> }) {
  const t = await getTranslations("guest.access");
  const qr = await QRCode.toString(wifiQrPayload(access.wifiNetwork, access.wifiPassword), {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  });
  const code = (
    <span
      role="img"
      aria-label={t("qrLabel", { network: access.wifiNetwork })}
      className="block size-44 overflow-hidden rounded-box bg-white [&>svg]:size-full"
      // SVG built on the server by `qrcode` from the network name and password.
      dangerouslySetInnerHTML={{ __html: qr }}
    />
  );

  return (
    <section className="card bg-neutral text-neutral-content shadow-soft">
      <div className="card-body gap-4 lg:flex-row lg:items-center lg:gap-8">
        <div className="flex flex-1 flex-col gap-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <Icon name="wifi" />
            {t("wifi")}
          </h2>
          <div className="flex flex-col gap-1">
            <p className="text-xs opacity-70">{t("network")}</p>
            <p className="font-semibold">{access.wifiNetwork}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs opacity-70">{t("password")}</p>
            <p className="font-code text-2xl font-semibold break-all">{access.wifiPassword}</p>
          </div>
          <CopyButton value={access.wifiPassword} label={t("password")} className="btn w-full" />
          <details className="group lg:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-2 text-sm opacity-80">
              {t("qrOtherDevice")}
              <Icon name="chevronRight" className="size-4 rotate-90 transition-transform group-open:-rotate-90" />
            </summary>
            <div className="flex flex-col items-center gap-2 pt-3">
              {code}
              <p className="text-center text-xs opacity-70">{t("qrHint")}</p>
            </div>
          </details>
        </div>
        <div className="hidden flex-col items-center gap-2 lg:flex">
          {code}
          <p className="max-w-44 text-center text-xs opacity-70">{t("qrHint")}</p>
        </div>
      </div>
    </section>
  );
}

/**
 * Suggests extras on the home screen. Extras with nothing to configure are booked
 * directly (no cart); the others open their page in the catalogue.
 */
/**
 * Extras worth booking now, as cards: swiped sideways on a phone (the next card peeks
 * out, so the row reads as "more to see" without taking the whole screen), three
 * abreast on a computer. Name and price on one line, one clear action per card.
 */
export async function ExtraSuggestions({ view, kinds, title }: { view: GuestView; kinds: ExtraKind[]; title: string }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("guest.extras");
  const format = await getFormatter();
  const base = `/g/${view.reservation.accessToken}`;
  const suggestions = kinds
    .map((kind) => view.extras.find((extra) => extra.kind === kind && extra.bookableUntil))
    .filter((extra) => extra !== undefined);
  if (suggestions.length === 0) return null;

  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <SectionTitle>{title}</SectionTitle>
        <Link href={`${base}/extras`} className="text-sm font-semibold text-primary">
          {t("seeAll")}
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0">
        {suggestions.map((extra) => {
          const price = startingPrice(extra.pricing);
          const formatted = format.number(price.cents / 100, "price");
          return (
            <li
              key={extra.id}
              className="flex w-[80%] max-w-80 shrink-0 snap-start flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-soft lg:w-auto lg:max-w-none"
            >
              <ExtraPhoto extra={extra} className="aspect-[3/2] w-full" />
              <Link
                href={`${base}/extras/${extra.slug}`}
                transitionTypes={NAV_FORWARD}
                className="flex flex-1 flex-col gap-1 p-4 pb-3 focus-visible:-outline-offset-2"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="font-semibold">{localize(extra.name, locale)}</span>
                  <span className="font-semibold whitespace-nowrap tabular-nums">
                    {price.from ? t("priceFrom", { price: formatted }) : formatted}
                  </span>
                </span>
                <span className="line-clamp-2 text-sm text-muted">{localize(extra.description, locale)}</span>
                {extra.bookableUntil && (
                  <span className="mt-auto flex items-center gap-1 pt-2 text-xs text-warning">
                    <Icon name="calendar" className="size-3.5 shrink-0" />
                    {t("bookBy", { deadline: format.dateTime(extra.bookableUntil, "dayTime") })}
                  </span>
                )}
              </Link>
              <div className="px-4 pb-4">
                {extra.pricing.mode === "flat" ? (
                  <ExpressBookButton line={{ extraId: extra.id }} label={t("book")} />
                ) : (
                  <Link
                    href={`${base}/extras/${extra.slug}`}
                    transitionTypes={NAV_FORWARD}
                    className="btn btn-block btn-outline btn-primary"
                  >
                    {t("choose")}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The table of contents of the guidebook, at the bottom of the home screen. On a
 * computer it is the only menu; on a phone it also reaches the chapters that are
 * not in the tab bar.
 */
export async function GuidebookContents({ view }: { view: GuestView }) {
  const t = await getTranslations("guest");
  const base = `/g/${view.reservation.accessToken}`;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="guidebook-contents">
      <SectionTitle id="guidebook-contents">{t("home.contents")}</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        {GUIDEBOOK_CHAPTERS.map((chapter) => (
          <li key={chapter.segment}>
            <Link
              href={`${base}/${chapter.segment}`}
              transitionTypes={NAV_FORWARD}
              className="flex h-full flex-col gap-3 rounded-box border border-base-300 bg-base-100 p-4 transition-colors hover:border-primary/30 lg:flex-row lg:items-center lg:gap-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-field bg-primary/5 text-primary">
                <Icon name={chapter.icon} className="size-5" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">{t(`nav.${chapter.segment}`)}</span>
                <span className="text-sm text-muted">{t(`nav.hints.${chapter.segment}`)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function ShortcutLink({
  href,
  icon,
  title,
  body,
}: {
  href: string;
  icon: IconName;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      transitionTypes={NAV_FORWARD}
      className="card flex-row items-center gap-4 border border-base-300 bg-base-100 p-4 shadow-soft transition-colors hover:border-primary/30"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-field bg-primary/5 text-primary">
        <Icon name={icon} />
      </span>
      <span className="flex flex-1 flex-col gap-1">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted">{body}</span>
      </span>
      <Icon name="chevronRight" className="size-5 text-muted" />
    </Link>
  );
}

/** The kinds a bundle contains, as small labels. */
export async function BundleContents({ kinds }: { kinds: ExtraKind[] }) {
  const t = await getTranslations("guest.extras.kinds");
  const known = kinds.filter((kind) => (EXTRA_KINDS as readonly string[]).includes(kind));
  if (known.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {known.map((kind) => (
        <span key={kind} className="badge badge-sm bg-primary/5 text-primary">
          {t(kind)}
        </span>
      ))}
    </span>
  );
}
