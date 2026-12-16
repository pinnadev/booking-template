import "server-only";
import { asc, eq } from "drizzle-orm";
import { NotFoundError } from "@/domain/errors";
import { providerInputSchema, type ProviderInput } from "@/domain/providers";
import { db } from "@/server/db/client";
import { extras, providers } from "@/server/db/schema";

/** Partners who deliver the extras, and the cleaning staff, with the extras they deliver. */
export async function listProviders() {
  const [rows, assigned] = await Promise.all([
    db().select().from(providers).orderBy(asc(providers.name)),
    db().select({ providerId: extras.providerId, name: extras.name }).from(extras),
  ]);
  return rows.map((provider) => ({
    ...provider,
    extras: assigned.filter((extra) => extra.providerId === provider.id).map((extra) => extra.name),
  }));
}

export async function getProvider(id: string) {
  const provider = await db().query.providers.findFirst({ where: eq(providers.id, id) });
  if (!provider) throw new NotFoundError("Provider not found");
  return provider;
}

export async function createProvider(input: ProviderInput) {
  const [created] = await db().insert(providers).values(providerInputSchema.parse(input)).returning();
  return created;
}

export async function updateProvider(id: string, input: ProviderInput) {
  const [updated] = await db()
    .update(providers)
    .set(providerInputSchema.parse(input))
    .where(eq(providers.id, id))
    .returning();
  if (!updated) throw new NotFoundError("Provider not found");
  return updated;
}

/** The extras this provider delivered keep existing, with no provider assigned. */
export async function deleteProvider(id: string) {
  await db().transaction(async (tx) => {
    await tx.update(extras).set({ providerId: null }).where(eq(extras.providerId, id));
    const deleted = await tx.delete(providers).where(eq(providers.id, id)).returning({ id: providers.id });
    if (deleted.length === 0) throw new NotFoundError("Provider not found");
  });
}
