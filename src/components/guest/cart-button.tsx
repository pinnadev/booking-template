"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import { useHydrated } from "@/components/ui/use-hydrated";
import { Link } from "@/i18n/navigation";
import { selectCartCount, useCartStore } from "@/stores/cart-store";
import { useGuest } from "./guest-context";

/** Number of extras waiting in the cart; 0 until the stored cart is read (it lives in localStorage). */
export function useCartCount() {
  const count = useCartStore(selectCartCount);
  return useHydrated() ? count : 0;
}

/** Shown only once the cart holds something: an empty cart is noise. */
export function CartButton({ className = "btn btn-ghost" }: { className?: string }) {
  const t = useTranslations("guest.cart");
  const { basePath } = useGuest();
  const count = useCartCount();
  if (count === 0) return null;

  return (
    <Link href={`${basePath}/cart`} className={className} aria-label={t("openWithCount", { count })}>
      <Icon name="cart" />
      <span className="badge badge-primary badge-sm">{count}</span>
    </Link>
  );
}

/** The cart count on the Extras tab of the bottom bar (phone), where the cart is reached from. */
export function CartCountBadge() {
  const t = useTranslations("guest.cart");
  const count = useCartCount();
  if (count === 0) return null;
  return (
    <span
      className="badge badge-primary badge-xs absolute top-1 left-1/2 ml-2"
      aria-label={t("countInCart", { count })}
    >
      {count}
    </span>
  );
}
