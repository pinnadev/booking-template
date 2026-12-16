import type { ReactNode } from "react";

export function PageTitle({ children, description }: { children: ReactNode; description?: string }) {
  return (
    <header className="mb-6 flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
      {description && <p className="text-muted">{description}</p>}
    </header>
  );
}

/** Section label inside a page: small, quiet, so the content under it carries the weight. */
export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="text-sm font-semibold tracking-wide text-muted uppercase">
      {children}
    </h2>
  );
}
