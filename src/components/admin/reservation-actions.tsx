"use client";

import { useTranslations } from "next-intl";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { ErrorMessage } from "@/components/ui/error-message";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";

const RegenerateGuestLinkMutation = graphql(`
  mutation RegenerateGuestLink($reservationId: ID!) {
    regenerateGuestLink(reservationId: $reservationId) {
      id
    }
  }
`);

const SetReservationStatusMutation = graphql(`
  mutation SetReservationStatus($id: ID!, $status: ReservationStatus!) {
    setReservationStatus(id: $id, status: $status) {
      id
      status
    }
  }
`);

const ResetStayProgressMutation = graphql(`
  mutation ResetStayProgress($id: ID!) {
    resetStayProgress(id: $id) {
      id
    }
  }
`);

/** Clears the guest's arrival and departure confirmations. Asks first. */
export function ResetStayProgressButton({ reservationId }: { reservationId: string }) {
  const t = useTranslations("admin.reservations.resetProgress");
  const reset = useMutation(() => gqlRequest(ResetStayProgressMutation, { id: reservationId }));
  return (
    <>
      <ConfirmButton
        className="btn btn-ghost btn-sm self-start"
        label={t("button")}
        title={t("title")}
        body={t("body")}
        confirmLabel={t("confirm")}
        disabled={reset.pending}
        onConfirm={() => reset.run()}
      />
      <ErrorMessage code={reset.errorCode} />
    </>
  );
}

/** Replaces a guest link that was sent to the wrong person. Asks first: the old link stops working. */
export function RegenerateLinkButton({ reservationId, className }: { reservationId: string; className?: string }) {
  const t = useTranslations("admin.reservations");
  const regenerate = useMutation(() => gqlRequest(RegenerateGuestLinkMutation, { reservationId }));
  return (
    <>
      <ConfirmButton
        className={className}
        label={t("regenerate")}
        title={t("regenerateTitle")}
        body={t("regenerateConfirm")}
        confirmLabel={t("regenerate")}
        disabled={regenerate.pending}
        onConfirm={() => regenerate.run()}
      />
      <ErrorMessage code={regenerate.errorCode} />
    </>
  );
}

/** Cancels a stay (its guest link stops working at once) or restores a cancelled one. */
export function ReservationStatusButton({ reservationId, cancelled }: { reservationId: string; cancelled: boolean }) {
  const t = useTranslations("admin.reservations");
  const update = useMutation(() =>
    gqlRequest(SetReservationStatusMutation, { id: reservationId, status: cancelled ? "confirmed" : "cancelled" }),
  );
  return (
    <>
      {cancelled ? (
        <button type="button" className="btn" disabled={update.pending} onClick={() => update.run()}>
          {t("restore")}
        </button>
      ) : (
        <ConfirmButton
          className="btn btn-outline btn-error"
          label={t("cancel")}
          title={t("cancelTitle")}
          body={t("cancelConfirm")}
          confirmLabel={t("cancel")}
          danger
          disabled={update.pending}
          onConfirm={() => update.run()}
        />
      )}
      <ErrorMessage code={update.errorCode} />
    </>
  );
}
