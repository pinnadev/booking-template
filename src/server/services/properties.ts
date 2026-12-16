import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { DEFAULT_GUEST_LAYOUT, GUEST_LAYOUTS } from "@/domain/guest-layout";
import { ConflictError, NotFoundError } from "@/domain/errors";
import { emptyGuidebook, guidebookSchema, type Guidebook } from "@/domain/guidebook";
import { TIME_PATTERN } from "@/lib/time";
import { db } from "@/server/db/client";
import { extras, properties, reservations } from "@/server/db/schema";

/** Everything about a property except its guidebook content. */
export const propertyInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(200),
  doorCode: z.string().trim().min(1).max(40),
  wifiNetwork: z.string().trim().min(1).max(80),
  wifiPassword: z.string().trim().min(1).max(80),
  checkInTime: z.string().regex(TIME_PATTERN),
  checkOutTime: z.string().regex(TIME_PATTERN),
  guestLayout: z.enum(GUEST_LAYOUTS).default(DEFAULT_GUEST_LAYOUT),
});
export type PropertyInput = z.input<typeof propertyInputSchema>;

/** Properties with how many extras and reservations they have, newest first. */
export async function listProperties() {
  const rows = await db().select().from(properties).orderBy(desc(properties.createdAt));
  const [extraCounts, reservationCounts] = await Promise.all([
    db().select({ propertyId: extras.propertyId, total: count() }).from(extras).groupBy(extras.propertyId),
    db()
      .select({ propertyId: reservations.propertyId, total: count() })
      .from(reservations)
      .groupBy(reservations.propertyId),
  ]);
  const countFor = (list: { propertyId: string; total: number }[], id: string) =>
    list.find((row) => row.propertyId === id)?.total ?? 0;
  return rows.map((property) => ({
    ...property,
    extraCount: countFor(extraCounts, property.id),
    reservationCount: countFor(reservationCounts, property.id),
  }));
}

/** A property as the back-office edits it: access details included. */
export async function getProperty(id: string) {
  const property = await db().query.properties.findFirst({ where: eq(properties.id, id) });
  if (!property) throw new NotFoundError("Property not found");
  return property;
}

/** The latest reservation of the property, to open its guidebook as a guest sees it. */
export async function findPreviewReservation(propertyId: string) {
  return db().query.reservations.findFirst({
    where: eq(reservations.propertyId, propertyId),
    orderBy: desc(reservations.arrivalAt),
    columns: { accessToken: true, locale: true, status: true },
  });
}

async function assertSlugFree(slug: string, exceptId?: string) {
  const existing = await db().query.properties.findFirst({ where: eq(properties.slug, slug), columns: { id: true } });
  if (existing && existing.id !== exceptId) throw new ConflictError("DUPLICATE_SLUG", `Slug ${slug} is already used`);
}

/** Creates a property with an empty guidebook, to fill in from the editor. */
export async function createProperty(input: PropertyInput) {
  const data = propertyInputSchema.parse(input);
  await assertSlugFree(data.slug);
  const [created] = await db()
    .insert(properties)
    .values({ ...data, guidebook: emptyGuidebook() })
    .returning();
  return created;
}

/**
 * Updates the name, address, access details and standard times. Existing
 * reservations keep their arrival and departure times: only new ones use the new times.
 */
export async function updateProperty(id: string, input: PropertyInput) {
  const data = propertyInputSchema.parse(input);
  await assertSlugFree(data.slug, id);
  const [updated] = await db().update(properties).set(data).where(eq(properties.id, id)).returning();
  if (!updated) throw new NotFoundError("Property not found");
  return updated;
}

/** Replaces the guidebook content. The whole document is validated, so a guest page never reads a broken one. */
export async function updateGuidebook(id: string, guidebook: unknown): Promise<Guidebook> {
  const data = guidebookSchema.parse(guidebook);
  const [updated] = await db()
    .update(properties)
    .set({ guidebook: data })
    .where(eq(properties.id, id))
    .returning({ guidebook: properties.guidebook });
  if (!updated) throw new NotFoundError("Property not found");
  return updated.guidebook;
}
