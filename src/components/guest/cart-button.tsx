"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import { useHydrated } from "@/components/ui/use-hydrated";
import { Link, usePathname } from "@/i18n/navigation";
import { selectCartCount, useCartStore } from "@/stores/cart-store";
import { useGuest } from "./guest-context";

/** Number of extras waiting in the cart; 0 until the stored cart is read (it lives in localStorage). */
export function useCartCount() {
  const count = useCartStore(selectCartCount);
  return useHydrated() ? count : 0;
}

/**
 * Cart in a top bar. By default shown only once the cart holds something (an empty
 * cart is noise); `alwaysVisible` keeps it in place, as the classic menu layout does.
 */
export function CartButton({
  className = "btn btn-ghost",
  alwaysVisible = false,
}: {
  className?: string;
  alwaysVisible?: boolean;
}) {
  const t = useTranslations("guest.cart");
  const { basePath } = useGuest();
  const count = useCartCount();
  if (count === 0 && !alwaysVisible) return null;

  return (
    <Link href={`${basePath}/cart`} className={className} aria-label={t("openWithCount", { count })}>
      <Icon name="cart" />
      {count > 0 && <span className="badge badge-primary badge-sm">{count}</span>}
    </Link>
  );
}

/** The cart as an entry of the side menu (computer, classic menu layout). */
export function SidebarCartLink() {
  const t = useTranslations("guest.cart");
  const { basePath } = useGuest();
  const pathname = usePathname();
  const count = useCartCount();
  const href = `${basePath}/cart`;
  const active = pathname === href;

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={active ? "menu-active" : undefined}>
      <Icon name="cart" />
      <span className="flex-1">{t("title")}</span>
      {count > 0 && (
        <span className="badge badge-primary badge-sm" aria-label={t("countInCart", { count })}>
          {count}
        </span>
      )}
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
