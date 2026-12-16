"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { useHydrated } from "@/components/ui/use-hydrated";
import { useMutation } from "@/components/ui/use-mutation";
import { localize, type Locale } from "@/domain/localized";
import { gqlRequest } from "@/graphql/client";
import { Link } from "@/i18n/navigation";
import { selectCartTotal, useCartStore } from "@/stores/cart-store";
import { CheckoutError, StartCheckoutMutation } from "./express-book-button";
import { useGuest } from "./guest-context";

/** The cart and the "Pay" button, kept under the thumb. Prices are confirmed by the server at checkout. */
export function CartView() {
  const t = useTranslations("guest.cart");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const { token, basePath } = useGuest();
  const lines = useCartStore((state) => state.lines);
  const remove = useCartStore((state) => state.remove);
  const total = useCartStore(selectCartTotal);
  const hydrated = useHydrated();
  const checkout = useMutation(
    async () => {
      const { startCheckout } = await gqlRequest(StartCheckoutMutation, {
        token,
        locale,
        lines: lines.map((line) => line.input),
      });
      window.location.assign(startCheckout.checkoutUrl);
    },
    { refresh: false },
  );
  const price = (cents: number) => format.number(cents / 100, "price");

  if (!hydrated) return <div className="skeleton h-40 w-full" aria-label={t("loading")} />;

  if (lines.length === 0) {
    return (
      <div className="card border border-base-300 bg-base-100">
        <EmptyState
          icon="bag"
          title={t("empty")}
          body={t("emptyBody")}
          action={
            <Link href={`${basePath}/extras`} className="btn btn-primary">
              {t("browseExtras")}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="list rounded-box border border-base-300 bg-base-100">
        {lines.map((line) => (
          <li key={line.key} className="list-row items-center">
            <div className="list-col-grow">
              <p className="font-semibold">{localize(line.name, locale)}</p>
              {line.summary && <p className="text-sm text-muted">{line.summary}</p>}
            </div>
            <span className="font-semibold tabular-nums">{price(line.estimatedCents)}</span>
            <button
              type="button"
              className="btn btn-square btn-ghost"
              aria-label={t("removeLine", { name: localize(line.name, locale) })}
              onClick={() => remove(line.key)}
            >
              <Icon name="trash" className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2 text-sm text-muted">
        <Icon name="shield" className="size-4 shrink-0" />
        {t("confirmationRule")}
      </p>
      <Link href={`${basePath}/extras`} className="btn btn-ghost w-fit">
        <Icon name="plus" className="size-4" />
        {t("addMore")}
      </Link>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-box border border-base-300 bg-base-100 p-3 shadow-soft lg:bottom-4">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-muted">{t("total")}</p>
            <p className="text-2xl font-semibold tabular-nums">{price(total)}</p>
          </div>
          <button type="button" className="btn btn-primary" disabled={checkout.pending} onClick={() => checkout.run()}>
            {checkout.pending ? t("redirecting") : t("pay")}
          </button>
        </div>
        {checkout.errorCode && <CheckoutError code={checkout.errorCode} />}
        <p className="text-center text-xs text-muted">{t("securedBy")}</p>
      </div>
    </div>
  );
}
