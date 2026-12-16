"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ui/error-message";
import { Icon } from "@/components/ui/icon";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import { useGuest } from "./guest-context";

const ConfirmCheckOutMutation = graphql(`
  mutation ConfirmCheckOut($token: String!) {
    confirmCheckOut(token: $token) {
      checkedOutAt
    }
  }
`);

/** Departure checklist. With `confirmable`, ticking every item unlocks the departure confirmation. */
export function DepartureChecklist({ items, confirmable }: { items: string[]; confirmable: boolean }) {
  const t = useTranslations("guest.checklist");
  const { token } = useGuest();
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const checkOut = useMutation(() => gqlRequest(ConfirmCheckOutMutation, { token }));
  const doneCount = done.filter(Boolean).length;
  const remaining = items.length - doneCount;
  const allDone = items.length > 0 && remaining === 0;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="checklist-title">
      <div className="flex items-baseline justify-between">
        <h2 id="checklist-title" className="text-sm font-semibold tracking-wide text-muted uppercase">
          {t("title")}
        </h2>
        <span className="text-sm font-semibold text-success">
          {t("progress", { done: doneCount, total: items.length })}
        </span>
      </div>
      <progress className="progress progress-success" value={doneCount} max={items.length} aria-hidden="true" />
      <ul className="list rounded-box border border-base-300 bg-base-100">
        {items.map((item, index) => (
          <li key={`${index}-${item}`}>
            <label className="list-row cursor-pointer items-center">
              <input
                type="checkbox"
                className="checkbox checkbox-success"
                checked={done[index]}
                onChange={() => setDone(done.map((value, i) => (i === index ? !value : value)))}
              />
              <span className={`transition-colors ${done[index] ? "text-muted line-through" : ""}`}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      {allDone && (
        <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success">
          <Icon name="check" className="size-4" />
          {t("allDone")}
        </p>
      )}
      {confirmable && (
        <>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            disabled={!allDone || checkOut.pending}
            onClick={() => checkOut.run()}
          >
            {allDone ? t("confirm") : t("remaining", { count: remaining })}
          </button>
          <p className="text-center text-xs text-muted">{t("confirmHint")}</p>
          <ErrorMessage code={checkOut.errorCode} />
        </>
      )}
    </section>
  );
}
