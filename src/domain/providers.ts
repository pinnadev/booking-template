import { z } from "zod";

export const PROVIDER_ROLES = ["transport", "bikes", "catering", "bakery", "cleaning"] as const;
export type ProviderRole = (typeof PROVIDER_ROLES)[number];

const optionalText = z
  .string()
  .trim()
  .max(200)
  .transform((value) => value || null)
  .nullish()
  .transform((value) => value ?? null);

/** A partner who delivers extras, or the cleaning staff. */
export const providerInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.enum(PROVIDER_ROLES),
  phone: optionalText,
  email: z
    .string()
    .trim()
    .email()
    .nullish()
    .or(z.literal("").transform(() => null))
    .transform((value) => value ?? null),
});
export type ProviderInput = z.input<typeof providerInputSchema>;
