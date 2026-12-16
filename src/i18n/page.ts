import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { localize, type Locale, type Localized } from "@/domain/localized";
import { routing } from "./routing";

/**
 * First line of every page and layout: reads the route params, narrows the
 * locale (the `[locale]` layout already rejected unknown ones) and enables
 * static rendering for next-intl.
 *
 *   const { locale, token } = await pageParams(params);
 */
export async function pageParams<TParams extends { locale: string }>(
  params: Promise<TParams>,
): Promise<Omit<TParams, "locale"> & { locale: Locale }> {
  const { locale, ...rest } = await params;
  const narrowed = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  setRequestLocale(narrowed);
  return { ...rest, locale: narrowed };
}

/** `const l = localizer(locale)`, then `l(extra.name)`. */
export function localizer(locale: Locale): (text: Localized) => string {
  return (text) => localize(text, locale);
}
