"use client";

import { useLocale, useTranslations } from "next-intl";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import type { OrderLineInput } from "@/domain/extras";
import { useGuest } from "./guest-context";
import { useMutation } from "@/components/ui/use-mutation";

export const StartCheckoutMutation = graphql(`
  mutation StartCheckout($token: String!, $locale: Locale!, $lines: [OrderLineInput!]!) {
    startCheckout(token: $token, locale: $locale, lines: $lines) {
      orderId
      checkoutUrl
    }
  }
`);

/**
 * Books one extra straight from a suggestion on the home screen: no cart,
 * the guest goes directly to payment. Used for extras with nothing to configure.
 */
export function ExpressBookButton({ line, label }: { line: OrderLineInput; label: string }) {
  const t = useTranslations("guest.checkout");
  const locale = useLocale();
  const { token } = useGuest();
  const checkout = useMutation(
    async () => {
      const { startCheckout } = await gqlRequest(StartCheckoutMutation, { token, locale, lines: [line] });
      window.location.assign(startCheckout.checkoutUrl);
    },
    { refresh: false },
  );

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        className="btn btn-block btn-primary"
        disabled={checkout.pending}
        onClick={() => checkout.run()}
      >
        {checkout.pending ? t("redirecting") : label}
      </button>
      {checkout.errorCode && <CheckoutError code={checkout.errorCode} />}
    </div>
  );
}

export function CheckoutError({ code }: { code: string }) {
  const t = useTranslations("guest.checkout.errors");
  const known = [
    "NETWORK_ERROR",
    "PAYMENTS_NOT_CONFIGURED",
    "DEADLINE_PASSED",
    "EXTRA_INACTIVE",
    "INVALID_SERVICE_DAY",
    "EMPTY_SELECTION",
  ] as const;
  const key = (known as readonly string[]).includes(code) ? (code as (typeof known)[number]) : "UNKNOWN";
  return (
    <p role="alert" className="text-sm text-error">
      {t(key)}
    </p>
  );
}
