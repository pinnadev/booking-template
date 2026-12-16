import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ExtraEditor } from "@/components/admin/extra-editor";
import { AdminPageHeader } from "@/components/admin/page-header";
import { NotFoundError } from "@/domain/errors";
import { localizer, pageParams } from "@/i18n/page";
import { getExtra } from "@/server/services/extras";
import { listProviders } from "@/server/services/providers";
import { loadProperty } from "../../data";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/properties/[id]/extras/[extraId]">) {
  const { locale, extraId } = await params;
  const extra = await getExtra(extraId).catch(() => null);
  return { title: extra ? localizer(locale === "en" ? "en" : "fr")(extra.name) : undefined };
}

export default async function EditExtraPage({ params }: PageProps<"/[locale]/admin/properties/[id]/extras/[extraId]">) {
  const { locale, id, extraId } = await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.extras");
  const l = localizer(locale);
  const [property, providers, extra] = await Promise.all([
    loadProperty(id),
    listProviders(),
    getExtra(extraId).catch((error) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    }),
  ]);
  if (extra.propertyId !== property.id) notFound();

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <AdminPageHeader
        title={l(extra.name)}
        description={t("pricesApplyToNewOrders")}
        back={{ href: `/admin/properties/${property.id}?tab=extras`, label: property.name }}
      />
      <ExtraEditor
        propertyId={property.id}
        extraId={extra.id}
        providers={providers}
        initial={{
          slug: extra.slug,
          kind: extra.kind,
          name: extra.name,
          description: extra.description,
          imageUrl: extra.imageUrl,
          pricing: extra.pricing,
          deadline: extra.deadline,
          includes: extra.includes ?? [],
          providerId: extra.providerId,
          position: extra.position,
          active: extra.active,
        }}
      />
    </div>
  );
}
