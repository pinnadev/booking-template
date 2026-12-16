"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * After a client-side navigation the link the visitor used is often gone, and the
 * keyboard focus falls back to the top of the document: a screen reader user does not
 * know the page changed, a keyboard user starts again from the first link. This moves
 * the focus to the new page's heading, as a full page load would let them start there.
 * It does nothing on the first load, nor when the focus is still on something that
 * stayed (a tab of the bottom bar, say).
 */
export function FocusOnNavigate() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    // Wait for the page transition to put the new page in place.
    const timer = window.setTimeout(() => {
      const heading = document.querySelector<HTMLElement>("main h1");
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}

/** First stop of the keyboard on pages with a menu before the content: jumps to it. */
export function SkipLink() {
  const t = useTranslations("common");
  return (
    <a href="#main" className="btn btn-sm fixed top-2 left-2 z-50 -translate-y-16 focus-visible:translate-y-0">
      {t("skipToContent")}
    </a>
  );
}
