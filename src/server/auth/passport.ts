import "server-only";
import { eq } from "drizzle-orm";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { db } from "@/server/db/client";
import { adminUsers } from "@/server/db/schema";
import { hashPassword, verifyPassword } from "./password";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  /** Server side only: the session fingerprints it (see `session.ts`). */
  passwordHash: string;
}

// A hash compared when the email is unknown, so a wrong email and a wrong
// password take the same time and cannot be told apart.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password"));

let configured = false;

/**
 * Registers the Passport strategies once. To add a provider (Google, Microsoft…),
 * register another strategy here and call `authenticateWith("<name>", …)`.
 */
function configurePassport() {
  if (configured) return;
  passport.use(
    "admin-local",
    new LocalStrategy(
      { usernameField: "email", passwordField: "password", session: false },
      async (email, password, done) => {
        try {
          const user = await db().query.adminUsers.findFirst({
            where: eq(adminUsers.email, email.trim().toLowerCase()),
          });
          const valid = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
          if (!user || !valid) return done(null, false);
          return done(null, {
            id: user.id,
            email: user.email,
            name: user.name,
            passwordHash: user.passwordHash,
          } satisfies AuthenticatedAdmin);
        } catch (error) {
          return done(error);
        }
      },
    ),
  );
  configured = true;
}

/**
 * Runs a Passport strategy outside Express. Passport only reads `req.body` and
 * `req.query` for the local strategy, and with a callback it never touches `res`.
 * Sessions are not Passport's job here: see `session.ts`.
 */
export function authenticateWith(
  strategy: "admin-local",
  body: Record<string, string>,
): Promise<AuthenticatedAdmin | null> {
  configurePassport();
  return new Promise((resolve, reject) => {
    const req = { body, query: {} };
    const middleware = passport.authenticate(
      strategy,
      { session: false },
      (error: unknown, user: AuthenticatedAdmin | false) => (error ? reject(error) : resolve(user || null)),
    );
    middleware(req, {}, (error: unknown) => reject(error ?? new Error("Passport called next() unexpectedly")));
  });
}
