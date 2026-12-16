import { getTranslations } from "next-intl/server";
import { PageTitle, SectionTitle } from "@/components/guest/page-title";
import { Icon } from "@/components/ui/icon";
import { EMERGENCY_NUMBERS } from "@/domain/guidebook";
import { localizer, pageParams } from "@/i18n/page";
import { loadGuestView, guestTitle } from "../data";

export async function generateMetadata({ params }: PageProps<"/[locale]/g/[token]/contacts">) {
  return guestTitle(params, (t) => t("contacts.title"));
}

export default async function ContactsPage({ params }: PageProps<"/[locale]/g/[token]/contacts">) {
  const { locale, token } = await pageParams(params);
  const view = await loadGuestView(token);
  const t = await getTranslations("guest.contacts");
  const { contacts } = view.property.guidebook;

  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <div className="flex flex-col gap-8">
        <section className="card border border-base-300 bg-base-100 shadow-soft">
          <div className="card-body gap-3">
            <h2 className="font-semibold">{t("concierge")}</h2>
            <p className="text-sm text-muted">{localizer(locale)(contacts.openingHours)}</p>
            {contacts.conciergePhone || contacts.conciergeEmail ? (
              <div className="grid grid-cols-2 gap-2">
                {contacts.conciergePhone && (
                  <a href={`tel:${contacts.conciergePhone.replaceAll(" ", "")}`} className="btn btn-primary">
                    <Icon name="phone" />
                    {t("call")}
                  </a>
                )}
                {contacts.conciergeEmail && (
                  <a href={`mailto:${contacts.conciergeEmail}`} className="btn">
                    {t("email")}
                  </a>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">{t("missing")}</p>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle>{t("emergencies")}</SectionTitle>
          <ul className="list rounded-box border border-base-300 bg-base-100">
            {EMERGENCY_NUMBERS.map((item) => (
              <li key={item.number}>
                <a href={`tel:${item.number.replaceAll(" ", "")}`} className="list-row items-center hover:bg-base-200">
                  <span className="w-20 font-code font-semibold text-error">{item.number}</span>
                  <span>{t(`numbers.${item.label}`)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
