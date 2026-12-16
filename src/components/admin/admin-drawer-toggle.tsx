"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/icon";
import { usePathname } from "@/i18n/navigation";

export const ADMIN_DRAWER_ID = "admin-drawer";
const MENU_BUTTON_ID = "admin-menu-button";

function drawer() {
  return document.getElementById(ADMIN_DRAWER_ID) as HTMLInputElement | null;
}

/**
 * The checkbox behind daisyUI's drawer. It is only the mechanism: hidden from
 * assistive technology, driven by the menu button. A CSS-only drawer stays open after
 * a client-side navigation, so this closes it whenever the page changes, and on
 * Escape (focus then goes back to the menu button).
 */
export function AdminDrawerToggle() {
  const pathname = usePathname();
  const checkbox = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (checkbox.current) checkbox.current.checked = false;
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !checkbox.current?.checked) return;
      checkbox.current.checked = false;
      document.getElementById(MENU_BUTTON_ID)?.focus();
    };
    // A link to the page already shown does not change the path: close on the click itself.
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest("#admin-menu a") && checkbox.current) checkbox.current.checked = false;
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <input
      ref={checkbox}
      id={ADMIN_DRAWER_ID}
      type="checkbox"
      className="drawer-toggle"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}

/** The menu is still hidden while its slide-in starts: try again for a short while until the focus takes. */
function focusFirstLink(attempt = 0) {
  const link = document.querySelector<HTMLElement>("#admin-menu a");
  link?.focus();
  if (link && document.activeElement !== link && attempt < 20) window.setTimeout(() => focusFirstLink(attempt + 1), 25);
}

/** Opens the menu on a phone and puts the keyboard focus on its first link. */
export function AdminMenuButton({ label }: { label: string }) {
  return (
    <button
      id={MENU_BUTTON_ID}
      type="button"
      className="btn btn-square btn-ghost"
      aria-label={label}
      aria-controls="admin-menu"
      onClick={() => {
        const input = drawer();
        if (!input) return;
        input.checked = true;
        focusFirstLink();
      }}
    >
      <Icon name="list" />
    </button>
  );
}
