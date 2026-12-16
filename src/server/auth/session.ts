import "server-only";
import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { db } from "@/server/db/client";
import { adminUsers } from "@/server/db/schema";
import {
  type AdminSession,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSession,
  verifySession,
} from "./session-token";

/** Short keyed digest of a password hash: it changes whenever the password does. */
export function passwordVersion(passwordHash: string): string {
  return createHmac("sha256", env().AUTH_SECRET).update(passwordHash).digest("base64url").slice(0, 22);
}

/**
 * Verifies the signed cookie, then checks that the account still exists and that
 * its password has not changed since the session started. The signature alone
 * would keep a deleted colleague signed in until the cookie expires.
 */
export async function resolveAdminSession(token: string | undefined): Promise<AdminSession | null> {
  const session = await verifySession(token, env().AUTH_SECRET);
  if (!session) return null;
  const user = await db().query.adminUsers.findFirst({
    where: eq(adminUsers.id, session.userId),
    columns: { id: true, email: true, name: true, passwordHash: true },
  });
  if (!user || passwordVersion(user.passwordHash) !== session.passwordVersion) return null;
  return { userId: user.id, email: user.email, name: user.name, passwordVersion: session.passwordVersion };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return resolveAdminSession(store.get(SESSION_COOKIE)?.value);
}

export async function startAdminSession(user: {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
}): Promise<void> {
  const store = await cookies();
  const session: AdminSession = {
    userId: user.id,
    email: user.email,
    name: user.name,
    passwordVersion: passwordVersion(user.passwordHash),
  };
  store.set(SESSION_COOKIE, await signSession(session, env().AUTH_SECRET), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
