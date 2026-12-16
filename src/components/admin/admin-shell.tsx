import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { logout } from "@/app/[locale]/admin/login/actions";
import { BrandMark } from "@/components/ui/brand-mark";
import { Icon, type IconName } from "@/components/ui/icon";
import { FocusOnNavigate, SkipLink } from "@/components/ui/route-focus";
import { ADMIN_DRAWER_ID, AdminDrawerToggle, AdminMenuButton } from "./admin-drawer-toggle";
import { AdminNavLink } from "./admin-nav-link";
import { OrderAlert, OrdersToDeliverBadge } from "./order-alert";

interface NavItem {
  href: string;
  icon: IconName;
  label: string;
  exact?: boolean;
  badge?: ReactNode;
}

/** Back-office layout: grouped side menu on a computer, a drawer opened from the top bar on a phone. */
export async function AdminShell({ userName, children }: { userName: string; children: ReactNode }) {
  const t = await getTranslations("admin.nav");
  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: t("daily"),
      items: [
        { href: "/admin", icon: "sun", label: t("dashboard"), exact: true },
        { href: "/admin/reservations", icon: "key", label: t("reservations") },
        { href: "/admin/orders", icon: "inbox", label: t("orders"), badge: <OrdersToDeliverBadge /> },
        { href: "/admin/questions", icon: "chat", label: t("questions") },
      ],
    },
    {
      label: t("setup"),
      items: [
        { href: "/admin/properties", icon: "edit", label: t("properties") },
        { href: "/admin/providers", icon: "truck", label: t("providers") },
        { href: "/admin/stats", icon: "chart", label: t("stats") },
        { href: "/admin/team", icon: "users", label: t("team") },
      ],
    },
  ];

  return (
    <div className="drawer lg:drawer-open">
      <SkipLink />
      <AdminDrawerToggle />
      <div className="drawer-content min-w-0">
        <header className="navbar sticky top-0 z-20 gap-2 border-b border-base-300 bg-base-100 px-4 lg:hidden">
          <AdminMenuButton label={t("openMenu")} />
          <span className="font-semibold">Guest Adam</span>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl p-4 lg:p-8">
          <FocusOnNavigate />
          {children}
          <OrderAlert />
        </main>
      </div>
      <div className="drawer-side z-30">
        {/* Mouse and touch close the menu by tapping beside it; the keyboard uses Escape. */}
        <label htmlFor={ADMIN_DRAWER_ID} className="drawer-overlay" aria-hidden="true" />
        <aside id="admin-menu" className="flex min-h-full w-64 flex-col gap-4 border-r border-base-300 bg-base-100 p-4">
          <div className="flex items-center gap-3 px-2">
            <BrandMark />
            <div>
              <p className="font-semibold">Guest Adam</p>
              <p className="text-xs text-muted">{t("backOffice")}</p>
            </div>
          </div>
          <nav aria-label={t("backOffice")} className="flex flex-col gap-2">
            {groups.map((group) => (
              <ul key={group.label} className="menu w-full p-0">
                <li className="menu-title">{group.label}</li>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <AdminNavLink href={item.href} exact={item.exact}>
                      <Icon name={item.icon} />
                      {item.label}
                      {item.badge}
                    </AdminNavLink>
                  </li>
                ))}
              </ul>
            ))}
          </nav>
          <form action={logout} className="mt-auto flex items-center justify-between border-t border-base-300 pt-3">
            <span className="text-sm font-semibold">{userName}</span>
            <button className="btn btn-ghost btn-sm">{t("logout")}</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
