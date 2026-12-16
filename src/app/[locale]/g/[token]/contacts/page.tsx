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
  const l = localizer(locale);
  const hours = l(contacts.openingHours).trim();
  const hasContact = Boolean(contacts.conciergePhone.trim() || contacts.conciergeEmail.trim());

  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <div className="flex flex-col gap-8">
        {/* Nothing filled in yet: no card at all, rather than a note meant for the concierge. */}
        {(hasContact || hours) && (
          <section className="card border border-base-300 bg-base-100 shadow-soft">
            <div className="card-body gap-3">
              <h2 className="font-semibold">{t("concierge")}</h2>
              {hours && <p className="text-sm text-muted">{hours}</p>}
              {hasContact && (
                <div className="grid grid-cols-2 gap-2">
                  {contacts.conciergePhone.trim() && (
                    <a href={`tel:${contacts.conciergePhone.replaceAll(" ", "")}`} className="btn btn-primary">
                      <Icon name="phone" />
                      {t("call")}
                    </a>
                  )}
                  {contacts.conciergeEmail.trim() && (
                    <a href={`mailto:${contacts.conciergeEmail}`} className="btn">
                      {t("email")}
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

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
