import { redirect } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";

/** There is no public home page: guests arrive through their link, staff through the back-office. */
export default async function LocaleIndex({ params }: PageProps<"/[locale]">) {
  const { locale } = await pageParams(params);
  redirect({ href: "/admin", locale });
}
