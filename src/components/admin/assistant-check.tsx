"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { ErrorMessage } from "@/components/ui/error-message";
import { SuccessMessage } from "@/components/ui/success-message";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import type { TestAssistantMutation as Result } from "@/graphql/generated/graphql";

const TestAssistantMutation = graphql(`
  mutation TestAssistant {
    testAssistant {
      ok
      model
      reason
      detail
      durationMs
    }
  }
`);

type Check = Result["testAssistant"];

/**
 * Sends OpenAI one tiny request with the server's settings and says what to fix
 * when it fails (key, model, credit…): no need to dig in the server logs.
 */
export function AssistantCheck() {
  const t = useTranslations("admin.assistant.check");
  const [check, setCheck] = useState<Check | null>(null);
  const test = useMutation(async () => (await gqlRequest(TestAssistantMutation)).testAssistant, { refresh: false });

  async function run() {
    setCheck(null);
    const result = await test.run();
    if (result) setCheck(result);
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button type="button" className="btn btn-sm" onClick={run} disabled={test.pending}>
        <Icon name="chat" className="size-4" />
        {test.pending ? t("running") : t("run")}
      </button>
      <ErrorMessage code={test.errorCode} />
      {check?.ok && (
        <SuccessMessage>
          {t("ok", { model: check.model ?? "", seconds: (check.durationMs / 1000).toFixed(1) })}
        </SuccessMessage>
      )}
      {check && !check.ok && (
        <div role="alert" className="alert alert-error alert-soft flex max-w-xl flex-col items-start gap-1 text-sm">
          <p className="font-semibold">{t(`reasons.${check.reason ?? "other"}`, { model: check.model ?? "" })}</p>
          {check.detail && <p className="font-code text-xs break-all opacity-80">{check.detail}</p>}
        </div>
      )}
    </div>
  );
}
