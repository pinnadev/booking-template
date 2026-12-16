import { getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";
import { listProperties } from "@/server/services/properties";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.properties");
  return { title: t("title") };
}

export default async function PropertiesPage({ params }: PageProps<"/[locale]/admin/properties">) {
  await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.properties");
  const properties = await listProperties();
  const addButton = (
    <Link href="/admin/properties/new" className="btn btn-primary">
      <Icon name="plus" />
      {t("new")}
    </Link>
  );

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title={t("title")} description={t("description")} actions={addButton} />
      {properties.length === 0 ? (
        <section className="card border border-base-300 bg-base-100">
          <EmptyState icon="bed" title={t("empty")} body={t("emptyBody")} action={addButton} />
        </section>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {properties.map((property) => (
            <li key={property.id}>
              <Link
                href={`/admin/properties/${property.id}`}
                className="card h-full gap-3 border border-base-300 bg-base-100 p-6 transition-colors hover:border-primary/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{property.name}</p>
                    <p className="text-sm text-muted">{property.address}</p>
                  </div>
                  <Icon name="chevronRight" className="size-5 text-muted" />
                </div>
                <p className="flex flex-wrap gap-2 text-sm">
                  <span className="badge badge-ghost">
                    {t("times", { checkIn: property.checkInTime, checkOut: property.checkOutTime })}
                  </span>
                  <span className="badge badge-ghost">{t("extraCount", { count: property.extraCount })}</span>
                  <span className="badge badge-ghost">
                    {t("reservationCount", { count: property.reservationCount })}
                  </span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
