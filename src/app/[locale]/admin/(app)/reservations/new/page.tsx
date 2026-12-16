import { getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ReservationForm } from "@/components/admin/reservation-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Link } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";
import { listProperties } from "@/server/services/properties";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.reservations");
  return { title: t("new") };
}

export default async function NewReservationPage({ params }: PageProps<"/[locale]/admin/reservations/new">) {
  await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.reservations");
  const properties = await listProperties();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <AdminPageHeader
        title={t("new")}
        description={t("newDescription")}
        back={{ href: "/admin/reservations", label: t("title") }}
      />
      {properties.length === 0 ? (
        <section className="card border border-base-300 bg-base-100">
          <EmptyState
            icon="bed"
            title={t("noProperty")}
            action={
              <Link href="/admin/properties/new" className="btn btn-primary">
                {t("addProperty")}
              </Link>
            }
          />
        </section>
      ) : (
        <ReservationForm properties={properties} />
      )}
    </div>
  );
}
