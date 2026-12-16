import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { pageParams } from "@/i18n/page";
import { getAdminSession } from "@/server/auth/session";

/** The proxy already redirects visitors without a session; this check also covers direct server renders. */
export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await pageParams(params);
  const session = await getAdminSession();
  if (!session) redirect(`/${locale}/admin/login`);

  return <AdminShell userName={session.name}>{children}</AdminShell>;
}
