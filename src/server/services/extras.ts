import "server-only";
import { and, asc, eq, ne } from "drizzle-orm";
import { ConflictError, NotFoundError } from "@/domain/errors";
import { extraInputSchema, type ExtraInput } from "@/domain/extras";
import { db } from "@/server/db/client";
import { extras, properties } from "@/server/db/schema";

/** The extras catalogue of a property, in the order guests see it, with their provider. */
export async function listPropertyExtras(propertyId: string) {
  return db().query.extras.findMany({
    where: eq(extras.propertyId, propertyId),
    with: { provider: { columns: { id: true, name: true } } },
    orderBy: asc(extras.position),
  });
}

export async function getExtra(id: string) {
  const extra = await db().query.extras.findFirst({ where: eq(extras.id, id) });
  if (!extra) throw new NotFoundError("Extra not found");
  return extra;
}

/** The slug is the extra's address in the guidebook (`/extras/<slug>`): unique within a property. */
async function assertSlugFree(propertyId: string, slug: string, exceptId?: string) {
  const existing = await db().query.extras.findFirst({
    where: and(
      eq(extras.propertyId, propertyId),
      eq(extras.slug, slug),
      exceptId ? ne(extras.id, exceptId) : undefined,
    ),
    columns: { id: true },
  });
  if (existing) throw new ConflictError("DUPLICATE_SLUG", `Slug ${slug} is already used by this property`);
}

function toValues(input: ExtraInput) {
  const data = extraInputSchema.parse(input);
  return {
    ...data,
    includes: data.kind === "bundle" ? (data.includes ?? []) : null,
    providerId: data.providerId ?? null,
    imageUrl: data.imageUrl ?? null,
  };
}

export async function createExtra(propertyId: string, input: ExtraInput) {
  const values = toValues(input);
  const property = await db().query.properties.findFirst({
    where: eq(properties.id, propertyId),
    columns: { id: true },
  });
  if (!property) throw new NotFoundError("Property not found");
  await assertSlugFree(propertyId, values.slug);
  const [created] = await db()
    .insert(extras)
    .values({ ...values, propertyId })
    .returning();
  return created;
}

/**
 * Prices apply to new orders only: an order keeps the price it was paid at.
 * To stop selling an extra, deactivate it rather than deleting it, so past orders keep their line.
 */
export async function updateExtra(id: string, input: ExtraInput) {
  const values = toValues(input);
  const current = await getExtra(id);
  await assertSlugFree(current.propertyId, values.slug, id);
  const [updated] = await db().update(extras).set(values).where(eq(extras.id, id)).returning();
  return updated;
}

export async function setExtraActive(id: string, active: boolean) {
  const [updated] = await db().update(extras).set({ active }).where(eq(extras.id, id)).returning();
  if (!updated) throw new NotFoundError("Extra not found");
  return updated;
}
