import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { AskButton, type Message } from "./ask-button";
import { CartButton, CartCountBadge } from "./cart-button";
import { GUIDEBOOK_CHAPTERS, type ChapterLink } from "./chapters";
import { GuestMain } from "./guest-main";
import { GuestNavLink } from "./guest-nav-link";
import { LanguageSwitch } from "./language-switch";

interface DockItem {
  segment: string;
  icon: IconName;
  label: string;
}

/**
 * Guest layout. The guidebook reads like a book, not an app console: the home screen
 * is the table of contents and every chapter ends on a link to the next one.
 * - phone: no top bar; five tabs at the bottom, under the thumb (the usual pattern
 *   of guest apps). The cart count rides on the Extras tab.
 * - computer: no menu at all, only the property name (back to the home screen),
 *   the cart when it holds something, and the language.
 */
export async function GuestShell({
  basePath,
  propertyName,
  assistantHistory,
  children,
}: {
  basePath: string;
  propertyName: string;
  /** Earlier questions to the assistant, so the conversation survives a reload. */
  assistantHistory: Message[];
  children: ReactNode;
}) {
  const t = await getTranslations("guest.nav");
  const chapters: ChapterLink[] = GUIDEBOOK_CHAPTERS.map((chapter) => ({ ...chapter, label: t(chapter.segment) }));
  const dockItems: DockItem[] = [
    { segment: "", icon: "home", label: t("home") },
    { segment: "arrival", icon: "key", label: t("arrival") },
    { segment: "accommodation", icon: "bed", label: t("accommodation") },
    { segment: "extras", icon: "bag", label: t("extras") },
    { segment: "more", icon: "more", label: t("more") },
  ];

  return (
    <div className="min-h-dvh">
      <header
        style={{ viewTransitionName: "guest-header" }}
        className="sticky top-0 z-20 hidden border-b border-base-300 bg-base-100/95 backdrop-blur lg:block"
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-6 px-8">
          <Link href={basePath} className="flex min-w-0 items-center gap-3">
            <span className="truncate font-semibold">{propertyName}</span>
          </Link>
          <div className="flex items-center gap-2">
            <CartButton />
            <LanguageSwitch variant="compact" />
          </div>
        </div>
      </header>

      <GuestMain chapters={chapters} homeLabel={t("home")} nextLabel={t("next")}>
        {children}
      </GuestMain>

      <AskButton history={assistantHistory} />

      <nav
        style={{ viewTransitionName: "guest-dock" }}
        className="dock dock-md z-20 border-t border-base-300 bg-base-100/95 backdrop-blur lg:hidden"
        aria-label={t("label")}
      >
        {dockItems.map((item) => (
          <GuestNavLink
            key={item.segment}
            basePath={basePath}
            segment={item.segment}
            order={dockItems.map((dock) => dock.segment)}
            className="relative"
          >
            <Icon name={item.icon} />
            <span className="dock-label">{item.label}</span>
            {item.segment === "extras" && <CartCountBadge />}
          </GuestNavLink>
        ))}
      </nav>
    </div>
  );
}
