"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { authenticateWith } from "@/server/auth/passport";
import { endAdminSession, startAdminSession } from "@/server/auth/session";
import { hit, requestIp, reset } from "@/server/rate-limit";

export interface LoginState {
  error: "invalidCredentials" | "tooManyAttempts" | null;
  /** Sent back so the field is not emptied after a failed attempt (React resets forms after an action). */
  email: string;
}

/** Only redirect inside the back-office after login, never to another site. */
function safeNext(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value.replace(/^\/(fr|en)(?=\/)/, "") : "";
  const inBackOffice = path === "/admin" || path.startsWith("/admin/");
  return inBackOffice && !path.startsWith("//") ? path : "/admin";
}

const LOGIN_WINDOW_MS = 15 * 60_000;
/** Failed attempts allowed per account and address, then per address whatever the account. */
const MAX_ATTEMPTS_PER_ACCOUNT = 8;
const MAX_ATTEMPTS_PER_IP = 40;
/** Whatever the address (`x-forwarded-for` can be forged when no proxy rewrites it). */
const MAX_ATTEMPTS_PER_EMAIL = 30;

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").slice(0, 254);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const ip = await requestIp();
  const normalizedEmail = email.trim().toLowerCase();
  const accountKey = `login:${ip}:${normalizedEmail}`;
  // Count before checking the password, so a burst of parallel guesses is throttled too.
  const allowed =
    hit(`login:${ip}`, MAX_ATTEMPTS_PER_IP, LOGIN_WINDOW_MS) &&
    hit(accountKey, MAX_ATTEMPTS_PER_ACCOUNT, LOGIN_WINDOW_MS) &&
    hit(`login:email:${normalizedEmail}`, MAX_ATTEMPTS_PER_EMAIL, LOGIN_WINDOW_MS);
  if (!allowed) return { error: "tooManyAttempts", email };

  const user = await authenticateWith("admin-local", { email, password });
  if (!user) return { error: "invalidCredentials", email };

  reset(accountKey);
  await startAdminSession(user);
  redirect({ href: safeNext(formData.get("next")), locale: await getLocale() });
  return { error: null, email };
}

export async function logout() {
  await endAdminSession();
  redirect({ href: "/admin/login", locale: await getLocale() });
}
