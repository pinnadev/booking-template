import { getFormatter, getTranslations } from "next-intl/server";
import { ExtraActiveToggle } from "@/components/admin/extra-active-toggle";
import { GuidebookEditor } from "@/components/admin/guidebook-editor";
import { AdminPageHeader, LinkTabs } from "@/components/admin/page-header";
import { PropertyForm } from "@/components/admin/property-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import type { Pricing } from "@/domain/extras";
import { GUIDEBOOK_SECTIONS } from "@/domain/guidebook";
import { Link } from "@/i18n/navigation";
import { localizer, pageParams } from "@/i18n/page";
import { listPropertyExtras } from "@/server/services/extras";
import { findPreviewReservation } from "@/server/services/properties";
import { loadProperty } from "./data";
import { requireAdminPage } from "@/server/auth/require-admin";

const TABS = ["info", "guidebook", "extras"] as const;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/properties/[id]">) {
  const { id } = await params;
  return { title: (await loadProperty(id)).name };
}

function priceRange(pricing: Pricing): number[] {
  return "priceCents" in pricing ? [pricing.priceCents] : pricing.options.map((option) => option.priceCents);
}

export default async function PropertyPage({ params, searchParams }: PageProps<"/[locale]/admin/properties/[id]">) {
  const { locale, id } = await pageParams(params);
  await requireAdminPage();
  const { tab: requested, section: requestedSection } = await searchParams;
  const tab = TABS.find((candidate) => candidate === requested) ?? "info";
  const section = GUIDEBOOK_SECTIONS.find((candidate) => candidate.id === requestedSection)?.id ?? "welcome";
  const t = await getTranslations("admin.properties");
  const format = await getFormatter();
  const l = localizer(locale);
  const property = await loadProperty(id);
  const [preview, extras] = await Promise.all([
    findPreviewReservation(property.id),
    tab === "extras" ? listPropertyExtras(property.id) : Promise.resolve([]),
  ]);
  const price = (cents: number) => format.number(cents / 100, "price");

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={property.name}
        description={property.address}
        back={{ href: "/admin/properties", label: t("title") }}
        actions={
          preview && preview.status === "confirmed" ? (
            <Link href={`/g/${preview.accessToken}`} locale={preview.locale} className="btn" target="_blank">
              <Icon name="external" className="size-4" />
              {t("preview")}
            </Link>
          ) : (
            <span className="text-sm text-muted">{t("noReservation")}</span>
          )
        }
      />

      <LinkTabs
        label={t("sections")}
        current={tab}
        tabs={TABS.map((value) => ({
          value,
          label: t(`tabs.${value}`),
          href: { pathname: `/admin/properties/${property.id}`, query: { tab: value } },
        }))}
      />

      {tab === "info" && <PropertyForm propertyId={property.id} initial={property} />}

      {tab === "guidebook" && (
        <GuidebookEditor propertyId={property.id} initial={property.guidebook} initialSection={section} />
      )}

      {tab === "extras" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{t("extrasHint")}</p>
            <Link href={`/admin/properties/${property.id}/extras/new`} className="btn btn-primary">
              <Icon name="plus" />
              {t("newExtra")}
            </Link>
          </div>
          {extras.length === 0 ? (
            <div className="card border border-base-300 bg-base-100">
              <EmptyState icon="bag" title={t("noExtras")} body={t("noExtrasBody")} />
            </div>
          ) : (
            <ul className="list rounded-box border border-base-300 bg-base-100">
              {extras.map((extra) => {
                const prices = priceRange(extra.pricing);
                const min = Math.min(...prices);
                const max = Math.max(...prices);
                return (
                  <li key={extra.id} className="list-row items-center">
                    <span className="w-6 text-center text-sm text-muted tabular-nums">{extra.position}</span>
                    <div className="list-col-grow">
                      <Link
                        href={`/admin/properties/${property.id}/extras/${extra.id}`}
                        className="font-semibold link-hover"
                      >
                        {l(extra.name)}
                      </Link>
                      <p className="text-sm text-muted">
                        {min === max ? price(min) : `${price(min)} – ${price(max)}`} ·{" "}
                        {extra.provider?.name ?? t("noProvider")}
                      </p>
                    </div>
                    <ExtraActiveToggle id={extra.id} active={extra.active} name={l(extra.name)} />
                    <Link
                      href={`/admin/properties/${property.id}/extras/${extra.id}`}
                      className="btn btn-ghost btn-sm"
                      aria-label={t("editExtra", { name: l(extra.name) })}
                    >
                      <Icon name="edit" className="size-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
