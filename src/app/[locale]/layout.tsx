import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClientMessages } from "@/i18n/client-messages";
import { routing } from "@/i18n/routing";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: hasLocale(routing.locales, locale) ? locale : routing.defaultLocale,
    namespace: "app",
  });
  return { title: { default: t("name"), template: `%s · ${t("name")}` }, robots: { index: false } };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} data-theme="guestadam">
      <body className="min-h-dvh bg-base-200 font-sans text-base-content antialiased">
        {/* Shared texts only: the guest and admin layouts add their own (see `ClientMessages`). */}
        <ClientMessages namespaces={["app", "common"]}>{children}</ClientMessages>
      </body>
    </html>
  );
}
