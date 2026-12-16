import { getTranslations } from "next-intl/server";
import { ExtraEditor } from "@/components/admin/extra-editor";
import { AdminPageHeader } from "@/components/admin/page-header";
import { pageParams } from "@/i18n/page";
import { listPropertyExtras } from "@/server/services/extras";
import { listProviders } from "@/server/services/providers";
import { loadProperty } from "../../data";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.extras");
  return { title: t("new") };
}

export default async function NewExtraPage({ params }: PageProps<"/[locale]/admin/properties/[id]/extras/new">) {
  const { id } = await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.extras");
  const [property, providers, extras] = await Promise.all([loadProperty(id), listProviders(), listPropertyExtras(id)]);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <AdminPageHeader
        title={t("new")}
        description={property.name}
        back={{ href: `/admin/properties/${property.id}?tab=extras`, label: property.name }}
      />
      <ExtraEditor
        propertyId={property.id}
        providers={providers}
        initial={{
          slug: "",
          kind: "earlyCheckIn",
          name: { fr: "", en: "" },
          description: { fr: "", en: "" },
          imageUrl: null,
          pricing: { mode: "flat", priceCents: 0 },
          deadline: { type: "dayBefore", anchor: "arrival", daysBefore: 1, time: "18:00" },
          includes: [],
          providerId: null,
          position: extras.length,
          active: true,
        }}
      />
    </div>
  );
}
