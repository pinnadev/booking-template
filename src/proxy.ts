import { type NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { DEMO_NOW_COOKIE, parseDemoNow } from "./lib/demo-clock";
import { SESSION_COOKIE, verifySession } from "./server/auth/session-token";

const intl = createIntlMiddleware(routing);

/** `/fr/admin/...` except the login page. */
function isProtectedAdminPath(pathname: string): boolean {
  const [, , section, page] = pathname.split("/");
  return section === "admin" && page !== "login";
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (isProtectedAdminPath(pathname)) {
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value, process.env.AUTH_SECRET);
    if (!session) {
      const locale = pathname.split("/")[1] || routing.defaultLocale;
      const login = new URL(`/${locale}/admin/login`, request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
  }

  const response = intl(request);

  // Demo only: `?at=2027-01-08T15:00+01:00` sets the clock, `?at=now` resets it.
  const at = searchParams.get("at");
  if (process.env.ENABLE_TIME_TRAVEL === "true" && at) {
    if (at === "now") response.cookies.delete(DEMO_NOW_COOKIE);
    else if (parseDemoNow(at)) response.cookies.set(DEMO_NOW_COOKIE, at, { path: "/", sameSite: "lax" });
  }
  return response;
}

export const config = {
  // Pages only: skip API routes, Next internals and files with an extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
