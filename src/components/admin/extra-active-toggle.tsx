"use client";

import { useTranslations } from "next-intl";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";

const SetExtraActiveMutation = graphql(`
  mutation SetExtraActive($id: ID!, $active: Boolean!) {
    setExtraActive(id: $id, active: $active) {
      id
    }
  }
`);

/** Shows or hides an extra in the guidebook, without deleting it (past orders keep their line). */
export function ExtraActiveToggle({ id, active, name }: { id: string; active: boolean; name: string }) {
  const t = useTranslations("admin.extras");
  const toggle = useMutation((next: boolean) => gqlRequest(SetExtraActiveMutation, { id, active: next }));
  return (
    <label className="label cursor-pointer gap-2 text-sm text-base-content">
      <input
        type="checkbox"
        className="toggle toggle-primary toggle-sm"
        checked={active}
        disabled={toggle.pending}
        aria-label={t("toggleActive", { name })}
        onChange={(event) => toggle.run(event.target.checked)}
      />
      <span className={active ? "" : "text-muted"}>
        {toggle.errorCode ? t("toggleFailed") : active ? t("visible") : t("hidden")}
      </span>
    </label>
  );
}
