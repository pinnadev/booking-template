import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ProviderForm } from "@/components/admin/provider-form";
import { NotFoundError } from "@/domain/errors";
import { pageParams } from "@/i18n/page";
import { getProvider } from "@/server/services/providers";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/providers/[id]">) {
  const { id } = await params;
  return { title: (await getProvider(id).catch(() => null))?.name };
}

export default async function ProviderPage({ params }: PageProps<"/[locale]/admin/providers/[id]">) {
  const { id } = await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.providers");
  const provider = await getProvider(id).catch((error) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <AdminPageHeader title={provider.name} back={{ href: "/admin/providers", label: t("title") }} />
      <ProviderForm providerId={provider.id} initial={provider} />
    </div>
  );
}
