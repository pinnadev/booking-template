import { jwtVerify, SignJWT } from "jose";

/**
 * Admin session as a signed cookie (HS256 JWT). Kept free of Node-only imports
 * so the proxy can verify it before the request reaches a page.
 */
export const SESSION_COOKIE = "ga_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

export interface AdminSession {
  userId: string;
  email: string;
  name: string;
  /**
   * Fingerprint of the account's password hash when the session started. Checked
   * against the database on each request (`session.ts`): changing the password or
   * deleting the account ends every session at once.
   */
  passwordVersion: string;
}

const key = (secret: string) => new TextEncoder().encode(secret);

export async function signSession(session: AdminSession, secret: string): Promise<string> {
  return new SignJWT({ email: session.email, name: session.name, pwv: session.passwordVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(key(secret));
}

export async function verifySession(
  token: string | undefined,
  secret: string | undefined,
): Promise<AdminSession | null> {
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"] });
    const { sub, email, name, pwv } = payload;
    if (!sub || typeof email !== "string" || typeof name !== "string" || typeof pwv !== "string") return null;
    return { userId: sub, email, name, passwordVersion: pwv };
  } catch {
    return null;
  }
}
