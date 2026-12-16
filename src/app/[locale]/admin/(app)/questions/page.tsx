import { getTranslations } from "next-intl/server";
import { AssistantCheck } from "@/components/admin/assistant-check";
import { AssistantExchange } from "@/components/admin/assistant-exchange";
import { AdminPageHeader, LinkTabs } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Link } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";
import { requireAdminPage } from "@/server/auth/require-admin";
import { ASSISTANT_FILTERS, ASSISTANT_RETENTION_DAYS, listRecentQuestions } from "@/server/services/assistant";

export async function generateMetadata() {
  const t = await getTranslations("admin.assistant");
  return { title: t("title") };
}

/** What guests asked the guidebook assistant: first the questions the guidebook could not answer. */
export default async function QuestionsPage({ params, searchParams }: PageProps<"/[locale]/admin/questions">) {
  await pageParams(params);
  await requireAdminPage();
  const { filter: requested } = await searchParams;
  const t = await getTranslations("admin.assistant");
  const filter = ASSISTANT_FILTERS.find((candidate) => candidate === requested) ?? "notInGuidebook";
  const questions = await listRecentQuestions(filter);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description", { days: ASSISTANT_RETENTION_DAYS })}
        actions={<AssistantCheck />}
      />

      <LinkTabs
        label={t("filter")}
        current={filter}
        tabs={ASSISTANT_FILTERS.map((value) => ({
          value,
          label: t(`filters.${value}`),
          href: { pathname: "/admin/questions", query: { filter: value } },
        }))}
      />

      {questions.length === 0 ? (
        <section className="card border border-base-300 bg-base-100">
          <EmptyState icon="chat" title={t(`empty.${filter}`)} body={t("emptyBody")} />
        </section>
      ) : (
        <ul className="list rounded-box border border-base-300 bg-base-100">
          {questions.map((question) => (
            <li key={question.id} className="list-row block">
              <AssistantExchange
                exchange={question}
                context={
                  <Link href={`/admin/reservations/${question.reservation.id}`} className="link link-hover">
                    {question.reservation.guestName} · {question.reservation.reference} ·{" "}
                    {question.reservation.property.name}
                  </Link>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
