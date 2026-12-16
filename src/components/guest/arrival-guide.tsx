"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { ErrorMessage } from "@/components/ui/error-message";
import { Icon } from "@/components/ui/icon";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import { Link } from "@/i18n/navigation";
import { openAssistant } from "./ask-button";
import { useGuest } from "./guest-context";

const ConfirmCheckInMutation = graphql(`
  mutation ConfirmCheckIn($token: String!) {
    confirmCheckIn(token: $token) {
      checkedInAt
    }
  }
`);

export interface ArrivalStep {
  text: string;
  photoUrl?: string;
}

/** The step where the guest types the door code (see the guidebook editor hint). */
const DOOR_CODE_STEP = 1;

/** A small menu that closes on Escape and on any click outside it. */
function useDismissable(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

/**
 * Arrival day: one step at a time, with progress, until the guest has the keys.
 * The main button sits low on the card, under the thumb. "I need help" opens the
 * assistant or the concierge without leaving the guide.
 */
export function ArrivalGuide({ steps, doorCode }: { steps: ArrivalStep[]; doorCode: string | null }) {
  const t = useTranslations("guest.home.arrivalDay");
  const { token, basePath } = useGuest();
  const [current, setCurrent] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const help = useDismissable(helpOpen, () => setHelpOpen(false));
  const checkIn = useMutation(() => gqlRequest(ConfirmCheckInMutation, { token }));

  if (steps.length === 0) return null;
  const isLast = current === steps.length - 1;
  const step = steps[current];

  return (
    <section className="card border border-base-300 bg-base-100 shadow-soft" aria-labelledby="arrival-guide-title">
      <div className="card-body gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 id="arrival-guide-title" className="text-sm text-muted">
              {t("guideTitle")}
            </h2>
            <span className="text-sm font-semibold text-primary">
              {t("stepOf", { current: current + 1, total: steps.length })}
            </span>
          </div>
          {/* One segment per step: the guest sees how far they are, not just a percentage. */}
          <ol className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }} aria-hidden="true">
            {steps.map((_, index) => (
              <li
                key={index}
                className={`h-1.5 rounded-full transition-colors ${index <= current ? "bg-primary" : "bg-base-300"}`}
              />
            ))}
          </ol>
        </div>

        <div className="flex min-h-24 flex-col gap-4" aria-live="polite">
          {step.photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- photos come from any host the concierge uses
            <img src={step.photoUrl} alt="" className="aspect-video w-full rounded-field object-cover" />
          )}
          <p className="text-base font-semibold">
            <span className="sr-only">{t("stepAnnounce", { current: current + 1, total: steps.length })} </span>
            {step.text}
          </p>
          {doorCode && current === DOOR_CODE_STEP && (
            <div className="flex items-center justify-between gap-3 rounded-field bg-base-200 p-4">
              <span className="font-code text-2xl font-semibold">{doorCode}</span>
              <CopyButton value={doorCode} label={t("doorCode")} className="btn" />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            disabled={checkIn.pending}
            onClick={() => (isLast ? checkIn.run() : setCurrent(current + 1))}
          >
            {isLast ? (
              <>
                <Icon name="key" />
                {t("gotKeys")}
              </>
            ) : (
              t("next")
            )}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={current === 0}
              onClick={() => setCurrent(current - 1)}
            >
              {t("previous")}
            </button>
            <div ref={help} className="relative">
              <button
                type="button"
                className="btn btn-outline btn-primary w-full"
                aria-expanded={helpOpen}
                aria-controls="arrival-help"
                onClick={() => setHelpOpen(!helpOpen)}
              >
                {t("needHelp")}
              </button>
              {helpOpen && (
                <ul
                  id="arrival-help"
                  className="menu absolute right-0 bottom-full z-10 mb-2 w-60 rounded-box border border-base-300 bg-base-100 p-2 shadow-soft"
                >
                  <li>
                    <button
                      type="button"
                      className="py-3"
                      onClick={() => {
                        setHelpOpen(false);
                        openAssistant();
                      }}
                    >
                      <Icon name="chat" />
                      {t("askQuestion")}
                    </button>
                  </li>
                  <li>
                    <Link href={`${basePath}/contacts`} className="py-3" onClick={() => setHelpOpen(false)}>
                      <Icon name="phone" />
                      {t("callConcierge")}
                    </Link>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>
        <ErrorMessage code={checkIn.errorCode} />
      </div>
    </section>
  );
}
