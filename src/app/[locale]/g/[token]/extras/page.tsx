import { getFormatter, getTranslations } from "next-intl/server";
import { CartButton } from "@/components/guest/cart-button";
import { BundleContents, ExtraPhoto } from "@/components/guest/home-sections";
import { NAV_FORWARD } from "@/components/guest/transitions";
import { PageTitle } from "@/components/guest/page-title";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { startingPrice } from "@/domain/extras";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { loadGuestView, guestTitle } from "../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/extras">) {
  return guestTitle(params, (t) => t("extras.title"));
}

export default async function ExtrasPage({ params }: PageProps<"/[locale]/g/[token]/extras">) {
  const { locale, token } = await pageParams(params);
  const view = await loadGuestView(token);
  const t = await getTranslations("guest.extras");
  const format = await getFormatter();
  const l = localizer(locale);

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <PageTitle description={t("description")}>{t("title")}</PageTitle>
        {/* The phone has no top bar: the cart is reached from here (and from the badge on this tab). */}
        <CartButton className="btn btn-outline btn-primary shrink-0 lg:hidden" />
      </div>
      {view.extras.length === 0 ? (
        <div className="card border border-base-300 bg-base-100">
          <EmptyState icon="bag" title={t("empty")} />
        </div>
      ) : (
        <ul className="list rounded-box border border-base-300 bg-base-100">
          {view.extras.map((extra) => {
            const price = startingPrice(extra.pricing);
            const formatted = format.number(price.cents / 100, "price");
            const content = (
              <>
                <ExtraPhoto extra={extra} className="size-16 rounded-field" />
                <div className="list-col-grow flex flex-col gap-1">
                  <p className="font-semibold">{l(extra.name)}</p>
                  <p className="text-sm text-muted">{l(extra.description)}</p>
                  {extra.kind === "bundle" && extra.includes && <BundleContents kinds={extra.includes} />}
                  <p className={`text-xs ${extra.bookableUntil ? "text-warning" : "text-muted"}`}>
                    {extra.bookableUntil
                      ? t("bookBy", { deadline: format.dateTime(extra.bookableUntil, "dayTime") })
                      : t("closed")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-semibold whitespace-nowrap tabular-nums">
                    {price.from ? t("priceFrom", { price: formatted }) : formatted}
                  </span>
                  {extra.bookableUntil && <Icon name="chevronRight" className="size-5 text-muted" />}
                </div>
              </>
            );
            return (
              <li key={extra.id}>
                {/* A closed extra is not a link at all: no dead tap, no keyboard stop. */}
                {extra.bookableUntil ? (
                  <Link
                    href={`/g/${token}/extras/${extra.slug}`}
                    transitionTypes={NAV_FORWARD}
                    className="list-row hover:bg-base-200"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="list-row opacity-60">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Link href={`/g/${token}/extras/orders`} className="btn mt-6 w-full">
        {t("myOrders")}
      </Link>
    </>
  );
}
