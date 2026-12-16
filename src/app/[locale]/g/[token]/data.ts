import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { cache } from "react";
import { now } from "@/server/clock";
import { NotFoundError } from "@/domain/errors";
import { getGuestView } from "@/server/services/guest";

/** One database read per request, shared by the layout and the page. */
export const loadGuestView = cache(async (token: string) => {
  try {
    return await getGuestView(token, await now());
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});

/**
 * Tab title of a guest page: "Arrivée · Appartement Chartrons", or for the home page
 * (no `page`) "Appartement Chartrons · Livret d’accueil". The property is what the guest
 * recognises; "Guest Adam" alone said nothing.
 */
export async function guestTitle(
  params: Promise<{ locale: string; token: string }>,
  page?: (t: Awaited<ReturnType<typeof getTranslations<"guest">>>) => string,
): Promise<Metadata> {
  const { locale: requested, token } = await params;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const [view, t] = await Promise.all([loadGuestView(token), getTranslations({ locale, namespace: "guest" })]);
  const property = view.property.name;
  return { title: { absolute: page ? `${page(t)} · ${property}` : `${property} · ${t("meta.guidebook")}` } };
}
