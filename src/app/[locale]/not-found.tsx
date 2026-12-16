import { getTranslations } from "next-intl/server";

/** Unknown page, or a guest link that does not exist or was replaced. */
export default async function LocaleNotFound() {
  const t = await getTranslations("guest.notFound");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 p-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="text-muted">{t("body")}</p>
    </main>
  );
}
