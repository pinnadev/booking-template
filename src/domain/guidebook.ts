import { z } from "zod";
import { TIME_PATTERN } from "@/lib/time";
import { imageUrlSchema } from "./images";
import { localizedSchema } from "./localized";

export const PLACE_CATEGORIES = ["eat", "drink", "see", "around", "practical"] as const;

/**
 * Everything the concierge writes for one property, tab by tab.
 * Stored as one validated JSON document so a new field is a schema change,
 * not a migration. Access details (door code, wifi) live in their own columns
 * because a business rule controls when they are visible.
 */
export const guidebookSchema = z.object({
  welcome: localizedSchema,
  /** The first photo is the cover: hero of the guest home screen. */
  photos: z.array(z.object({ url: imageUrlSchema, alt: localizedSchema })).max(12),
  arrival: z.object({
    steps: z.array(z.object({ text: localizedSchema, photoUrl: imageUrlSchema.optional() })),
    routes: z.array(z.object({ from: localizedSchema, directions: localizedSchema, duration: localizedSchema })),
    parking: localizedSchema,
  }),
  equipment: z.array(
    z.object({ name: localizedSchema, instructions: localizedSchema, photoUrl: imageUrlSchema.optional() }),
  ),
  warnings: z.array(localizedSchema),
  rules: z.object({
    pets: z.boolean(),
    smoking: z.boolean(),
    parties: z.boolean(),
    quietHours: z.object({ from: z.string().regex(TIME_PATTERN), to: z.string().regex(TIME_PATTERN) }),
  }),
  checkoutChecklist: z.array(localizedSchema),
  places: z.array(
    z.object({
      category: z.enum(PLACE_CATEGORIES),
      name: z.string(),
      description: localizedSchema,
      address: z.string(),
      walkMinutes: z.number().int().nonnegative().nullable(),
      photoUrl: imageUrlSchema.optional(),
    }),
  ),
  contacts: z.object({
    conciergePhone: z.string(),
    conciergeEmail: z.string(),
    openingHours: localizedSchema,
  }),
});
export type Guidebook = z.infer<typeof guidebookSchema>;
export type PlaceCategory = Guidebook["places"][number]["category"];

/**
 * The guidebook is edited in the same sections the guest sees. Each section owns
 * some top-level keys of the document: that is how an error from the server is
 * pointed at the right section.
 */
export const GUIDEBOOK_SECTIONS = [
  { id: "welcome", keys: ["welcome", "photos"] },
  { id: "arrival", keys: ["arrival"] },
  { id: "accommodation", keys: ["equipment", "warnings"] },
  { id: "rules", keys: ["rules", "checkoutChecklist"] },
  { id: "places", keys: ["places"] },
  { id: "contacts", keys: ["contacts"] },
] as const satisfies readonly { id: string; keys: readonly (keyof Guidebook)[] }[];
export type GuidebookSection = (typeof GUIDEBOOK_SECTIONS)[number]["id"];

const blank = () => ({ fr: "", en: "" });

/** Starting point for a new property: every section exists, every text is empty. */
export function emptyGuidebook(): Guidebook {
  return {
    welcome: blank(),
    photos: [],
    arrival: { steps: [], routes: [], parking: blank() },
    equipment: [],
    warnings: [],
    rules: { pets: false, smoking: false, parties: false, quietHours: { from: "22:00", to: "08:00" } },
    checkoutChecklist: [],
    places: [],
    contacts: { conciergePhone: "", conciergeEmail: "", openingHours: blank() },
  };
}

/** French emergency numbers. They are the same for every property. */
export const EMERGENCY_NUMBERS = [
  { number: "112", label: "europeanEmergency" },
  { number: "15", label: "medical" },
  { number: "18", label: "fire" },
  { number: "17", label: "police" },
  { number: "116 117", label: "doctorOnCall" },
] as const;
