import { getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ProviderForm } from "@/components/admin/provider-form";
import { pageParams } from "@/i18n/page";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.providers");
  return { title: t("new") };
}

export default async function NewProviderPage({ params }: PageProps<"/[locale]/admin/providers/new">) {
  await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.providers");
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <AdminPageHeader title={t("new")} back={{ href: "/admin/providers", label: t("title") }} />
      <ProviderForm />
    </div>
  );
}
