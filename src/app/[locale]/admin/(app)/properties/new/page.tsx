import { getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PropertyForm } from "@/components/admin/property-form";
import { pageParams } from "@/i18n/page";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.properties");
  return { title: t("new") };
}

export default async function NewPropertyPage({ params }: PageProps<"/[locale]/admin/properties/new">) {
  await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.properties");
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <AdminPageHeader
        title={t("new")}
        description={t("newDescription")}
        back={{ href: "/admin/properties", label: t("title") }}
      />
      <PropertyForm />
    </div>
  );
}
