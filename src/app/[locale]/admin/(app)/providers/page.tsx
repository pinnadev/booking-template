import { getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { listProviders } from "@/server/services/providers";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.providers");
  return { title: t("title") };
}

export default async function ProvidersPage({ params }: PageProps<"/[locale]/admin/providers">) {
  const { locale } = await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.providers");
  const l = localizer(locale);
  const rows = await listProviders();
  const addButton = (
    <Link href="/admin/providers/new" className="btn btn-primary">
      <Icon name="plus" />
      {t("new")}
    </Link>
  );

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title={t("title")} description={t("description")} actions={addButton} />
      <section className="card overflow-x-auto border border-base-300 bg-base-100">
        {rows.length === 0 ? (
          <EmptyState icon="truck" title={t("empty")} body={t("emptyBody")} action={addButton} />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t("columns.name")}</th>
                <th scope="col">{t("columns.role")}</th>
                <th scope="col">{t("columns.contact")}</th>
                <th scope="col">{t("columns.extras")}</th>
                <th scope="col">
                  <span className="sr-only">{t("edit")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((provider) => (
                <tr key={provider.id} className="hover:bg-base-200">
                  <th scope="row">{provider.name}</th>
                  <td>
                    <span className="badge badge-ghost">{t(`roles.${provider.role}`)}</span>
                  </td>
                  <td className="text-muted">
                    {[provider.phone, provider.email].filter(Boolean).join(" · ") || t("noContact")}
                  </td>
                  <td className="text-sm text-muted">{provider.extras.map(l).join(", ") || "–"}</td>
                  <td className="text-right">
                    <Link href={`/admin/providers/${provider.id}`} className="btn btn-ghost btn-sm">
                      {t("edit")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
