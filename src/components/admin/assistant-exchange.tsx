import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import type { AssistantOutcome } from "@/domain/assistant";
import type { AssistantMessage } from "@/server/db/schema";

const TONE: Record<AssistantOutcome, string> = {
  answered: "badge-success badge-soft",
  notInGuidebook: "badge-warning badge-soft",
  offTopic: "badge-ghost",
};

export async function AssistantOutcomeBadge({ outcome }: { outcome: AssistantOutcome }) {
  const t = await getTranslations("admin.assistant.outcome");
  return <span className={`badge whitespace-nowrap ${TONE[outcome]}`}>{t(outcome)}</span>;
}

/** One question and the assistant's answer, as the guest saw them. `context` says whose stay it was. */
export async function AssistantExchange({ exchange, context }: { exchange: AssistantMessage; context?: ReactNode }) {
  const format = await getFormatter();
  return (
    <article className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <time dateTime={exchange.createdAt.toISOString()}>{format.dateTime(exchange.createdAt, "dayTime")}</time>
        <AssistantOutcomeBadge outcome={exchange.outcome} />
        <span className="uppercase">{exchange.locale}</span>
        {context}
      </div>
      <p className="font-semibold whitespace-pre-line">{exchange.question}</p>
      <p className="border-l-2 border-base-300 pl-3 text-sm whitespace-pre-line text-muted">{exchange.answer}</p>
    </article>
  );
}
