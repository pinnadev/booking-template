import { z } from "zod";

export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** A piece of content written once per supported language. */
export const localizedSchema = z.object({ fr: z.string(), en: z.string() });
export type Localized = z.infer<typeof localizedSchema>;

/** Picks the text for `locale`, falling back to French when a translation is missing. */
export function localize(text: Localized, locale: Locale): string {
  return text[locale] || text[DEFAULT_LOCALE];
}
