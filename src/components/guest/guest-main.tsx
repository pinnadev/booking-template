"use client";

import { ViewTransition, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { FocusOnNavigate } from "@/components/ui/route-focus";
import { Link, usePathname } from "@/i18n/navigation";
import type { ChapterLink } from "./chapters";
import { useGuest } from "./guest-context";
import { NAV_BACK, NAV_FORWARD, PAGE_TRANSITION } from "./transitions";

/**
 * The home screen uses the full width (cover photos, extras, table of contents);
 * every other page is a reading column, as in a printed guidebook. A chapter page
 * starts with a way back to the contents (computer: the phone has its tab bar) and
 * ends with the next chapter.
 *
 * The page is keyed by its path, so a navigation makes the old page leave and the new
 * one enter (see the page transitions in globals.css); a refresh of the same page does
 * not animate.
 */
export function GuestMain({
  chapters,
  homeLabel,
  nextLabel,
  backLink,
  children,
}: {
  chapters: ChapterLink[];
  homeLabel: string;
  nextLabel: string;
  /** "‹ Home" above a chapter on a computer, where there is no menu to go back with. */
  backLink: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { basePath } = useGuest();
  const home = pathname === basePath;
  const index = chapters.findIndex((chapter) => pathname === `${basePath}/${chapter.segment}`);
  const next = index >= 0 ? chapters[index + 1] : undefined;

  return (
    <main
      id="main"
      className={`mx-auto w-full px-4 pt-4 pb-40 lg:px-8 lg:pt-8 lg:pb-24 ${home ? "max-w-5xl pt-0" : "max-w-3xl"}`}
    >
      <FocusOnNavigate />
      <ViewTransition key={pathname} enter={PAGE_TRANSITION} exit={PAGE_TRANSITION} default="none">
        <div>
          {backLink && index >= 0 && (
            <Link
              href={basePath}
              transitionTypes={NAV_BACK}
              className="mb-4 hidden items-center gap-1 text-sm text-muted transition-colors hover:text-base-content lg:inline-flex"
            >
              <Icon name="chevronLeft" className="size-4" />
              {homeLabel}
            </Link>
          )}
          {children}
          {next && (
            <Link
              href={`${basePath}/${next.segment}`}
              transitionTypes={NAV_FORWARD}
              className="mt-10 flex items-center gap-4 rounded-box border border-base-300 bg-base-100 p-4 transition-colors hover:border-primary/30"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-field bg-primary/5 text-primary">
                <Icon name={next.icon} className="size-5" />
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-xs text-muted">{nextLabel}</span>
                <span className="font-semibold">{next.label}</span>
              </span>
              <Icon name="arrowRight" className="size-5 text-muted" />
            </Link>
          )}
        </div>
      </ViewTransition>
    </main>
  );
}
