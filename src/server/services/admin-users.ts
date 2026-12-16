import "server-only";
import { asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { ConflictError, DomainError, NotFoundError } from "@/domain/errors";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "@/server/auth/password";
import { db } from "@/server/db/client";
import { adminUsers } from "@/server/db/schema";

const password = z.string().min(MIN_PASSWORD_LENGTH).max(200);

export const adminUserInputSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().min(1).max(80),
  password,
});
export type AdminUserInput = z.input<typeof adminUserInputSchema>;

/** Back-office accounts. Never returns password hashes. */
export async function listAdminUsers() {
  return db()
    .select({ id: adminUsers.id, email: adminUsers.email, name: adminUsers.name, createdAt: adminUsers.createdAt })
    .from(adminUsers)
    .orderBy(asc(adminUsers.createdAt));
}

/** Creates an account, or with `overwrite` resets the name and password of an existing one (used by the CLI). */
export async function createAdminUser(input: AdminUserInput, { overwrite = false } = {}) {
  const data = adminUserInputSchema.parse(input);
  const existing = await db().query.adminUsers.findFirst({ where: eq(adminUsers.email, data.email) });
  if (existing && !overwrite) throw new ConflictError("DUPLICATE_EMAIL", `${data.email} already has an account`);
  const passwordHash = await hashPassword(data.password);
  const [user] = await db()
    .insert(adminUsers)
    .values({ email: data.email, name: data.name, passwordHash })
    .onConflictDoUpdate({ target: adminUsers.email, set: { name: data.name, passwordHash } })
    .returning({ id: adminUsers.id, email: adminUsers.email, name: adminUsers.name, createdAt: adminUsers.createdAt });
  return user;
}

/** Returns the updated account, so the caller can start a new session (the old ones end with the old password). */
export async function changeAdminPassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await db().query.adminUsers.findFirst({ where: eq(adminUsers.id, userId) });
  if (!user) throw new NotFoundError("Account not found");
  if (!(await verifyPassword(currentPassword, user.passwordHash))) throw new DomainError("WRONG_PASSWORD");
  const passwordHash = await hashPassword(password.parse(newPassword));
  await db().update(adminUsers).set({ passwordHash }).where(eq(adminUsers.id, userId));
  return { id: user.id, email: user.email, name: user.name, passwordHash };
}

/** Removes an account. One cannot remove oneself, so the back-office always keeps at least one account. */
export async function deleteAdminUser(id: string, currentUserId: string) {
  if (id === currentUserId) throw new ConflictError("CANNOT_DELETE_SELF");
  const [{ total }] = await db().select({ total: count() }).from(adminUsers);
  if (total <= 1) throw new ConflictError("LAST_ADMIN");
  const deleted = await db().delete(adminUsers).where(eq(adminUsers.id, id)).returning({ id: adminUsers.id });
  if (deleted.length === 0) throw new NotFoundError("Account not found");
}
