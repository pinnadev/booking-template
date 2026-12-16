import "server-only";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { AdminSession } from "./session-token";
import { getAdminSession } from "./session";

/**
 * First check of every back-office page. The layout checks too, but a layout does
 * not re-render on client navigation and does not stop its page from rendering:
 * the check belongs next to the data (see the Next.js authentication guide).
 */
export async function requireAdminPage(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) return redirect({ href: "/admin/login", locale: await getLocale() });
  return session;
}
