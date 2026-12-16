"use client";

import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { NAV_BACK, NAV_FORWARD } from "./transitions";

function isActive(pathname: string, basePath: string, segment: string) {
  const href = segment ? `${basePath}/${segment}` : basePath;
  return segment ? pathname === href || pathname.startsWith(`${href}/`) : pathname === basePath;
}

/**
 * Tab of the bottom bar (or entry of the side menu) that knows whether it is the current one. `order` is the
 * list of tabs: a tab to the right of the current one slides the page forward, one
 * to the left slides it back.
 */
export function GuestNavLink({
  basePath,
  segment,
  order,
  className = "",
  activeClassName = "dock-active text-primary",
  children,
}: {
  basePath: string;
  segment: string;
  order: string[];
  className?: string;
  /** Classes of the current tab: the bottom bar's by default, `menu-active` in the side menu. */
  activeClassName?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const href = segment ? `${basePath}/${segment}` : basePath;
  const active = isActive(pathname, basePath, segment);
  const current = order.findIndex((other) => isActive(pathname, basePath, other));
  const target = order.indexOf(segment);
  const types = current < 0 || current === target ? undefined : target > current ? NAV_FORWARD : NAV_BACK;

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      transitionTypes={types}
      className={`${className} ${active ? activeClassName : ""}`}
    >
      {children}
    </Link>
  );
}
