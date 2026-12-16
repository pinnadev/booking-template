import { getTranslations } from "next-intl/server";
import { CartView } from "@/components/guest/cart-view";
import { PageTitle } from "@/components/guest/page-title";
import { pageParams } from "@/i18n/page";
import { guestTitle } from "../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/cart">) {
  return guestTitle(params, (t) => t("cart.title"));
}

export default async function CartPage({ params }: PageProps<"/[locale]/g/[token]/cart">) {
  await pageParams(params);
  const t = await getTranslations("guest.cart");
  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <CartView />
    </>
  );
}
