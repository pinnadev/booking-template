import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { SkipLink } from "@/components/ui/route-focus";
import { Link } from "@/i18n/navigation";
import { AskButton, type Message } from "./ask-button";
import type { GuestLayout } from "@/domain/guest-layout";
import { CartButton, CartCountBadge, SidebarCartLink } from "./cart-button";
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
 * Guest layout, in the navigation chosen for the property (see `GUEST_LAYOUTS`).
 * Both keep five tabs at the bottom of a phone, under the thumb, and the assistant
 * button on every page.
 * - `menu` (the brief): phone, a top bar with the property, the cart and the language;
 *   computer, a menu on the left with every tab, the cart and the language.
 * - `story`: the guidebook reads like a book. Phone, no top bar (the cart count rides
 *   on the Extras tab); computer, no menu, only the property name, the cart once it
 *   holds something and the language. The home screen is the table of contents and
 *   every chapter ends on a link to the next one.
 */
export async function GuestShell({
  basePath,
  propertyName,
  layout,
  assistantHistory,
  children,
}: {
  basePath: string;
  propertyName: string;
  layout: GuestLayout;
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

  const menu = layout === "menu";
  const menuItems = [{ segment: "", icon: "home" as IconName, label: t("home") }, ...chapters];

  return (
    <div className={`min-h-dvh ${menu ? "lg:pl-64" : ""}`}>
      <SkipLink />
      {menu ? (
        <>
          <header
            style={{ viewTransitionName: "guest-header" }}
            className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-base-300 bg-base-100/95 px-4 backdrop-blur lg:hidden"
          >
            <Link href={basePath} className="min-w-0 truncate font-semibold">
              {propertyName}
            </Link>
            <div className="flex items-center gap-1">
              <CartButton alwaysVisible className="btn btn-ghost btn-square" />
              <LanguageSwitch variant="compact" />
            </div>
          </header>

          <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-4 border-r border-base-300 bg-base-100 p-4 lg:flex">
            <Link href={basePath} className="px-2 pt-2 font-semibold">
              {propertyName}
            </Link>
            <nav aria-label={t("label")}>
              <ul className="menu w-full gap-1 p-0">
                {menuItems.map((item) => (
                  <li key={item.segment}>
                    <GuestNavLink
                      basePath={basePath}
                      segment={item.segment}
                      order={menuItems.map((other) => other.segment)}
                      activeClassName="menu-active"
                    >
                      <Icon name={item.icon} />
                      {item.label}
                    </GuestNavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <ul className="menu w-full border-t border-base-300 p-0 pt-3">
              <li>
                <SidebarCartLink />
              </li>
            </ul>
            <div className="mt-auto px-2">
              <LanguageSwitch variant="compact" />
            </div>
          </aside>
        </>
      ) : (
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
      )}

      <GuestMain chapters={chapters} homeLabel={t("home")} nextLabel={t("next")} backLink={!menu}>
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
            {!menu && item.segment === "extras" && <CartCountBadge />}
          </GuestNavLink>
        ))}
      </nav>
    </div>
  );
}
