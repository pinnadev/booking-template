"use client";

import { useTranslations } from "next-intl";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { ErrorMessage } from "@/components/ui/error-message";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";

const MarkOrderDeliveredMutation = graphql(`
  mutation MarkOrderDelivered($orderId: ID!) {
    markOrderDelivered(orderId: $orderId) {
      id
      status
    }
  }
`);

const CancelOrderMutation = graphql(`
  mutation CancelOrder($orderId: ID!) {
    cancelOrder(orderId: $orderId) {
      id
      status
    }
  }
`);

/** Actions on a paid order: delivered, or cancelled (the refund is made in Stripe). */
export function OrderActions({ orderId, number }: { orderId: string; number: number }) {
  const t = useTranslations("admin.orders");
  const deliver = useMutation(() => gqlRequest(MarkOrderDeliveredMutation, { orderId }));
  const cancel = useMutation(() => gqlRequest(CancelOrderMutation, { orderId }));
  const pending = deliver.pending || cancel.pending;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-1">
        <ConfirmButton
          className="btn btn-ghost btn-sm"
          label={t("cancel")}
          title={t("cancelTitle", { number })}
          body={t("cancelConfirm")}
          confirmLabel={t("cancel")}
          danger
          disabled={pending}
          onConfirm={() => cancel.run()}
        />
        <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={() => deliver.run()}>
          {deliver.pending ? t("saving") : t("markDelivered")}
        </button>
      </div>
      <ErrorMessage code={deliver.errorCode ?? cancel.errorCode} />
    </div>
  );
}
