import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/ui/icon";

/** Title of a back-office page, with an optional way back and actions on the right. */
export function AdminPageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-2">
      {back && (
        <Link href={back.href} className="flex w-fit items-center gap-1 text-sm text-muted hover:text-base-content">
          <Icon name="arrowLeft" className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** Tabs as links, so the current tab lives in the URL and survives a reload. */
export function LinkTabs<T extends string>({
  label,
  current,
  tabs,
}: {
  label: string;
  current: T;
  tabs: { value: T; label: string; href: string | { pathname: string; query: Record<string, string> } }[];
}) {
  return (
    <nav className="tabs tabs-box w-fit max-w-full overflow-x-auto" aria-label={label}>
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          href={tab.href}
          aria-current={tab.value === current ? "page" : undefined}
          className={`tab whitespace-nowrap ${tab.value === current ? "tab-active" : ""}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
