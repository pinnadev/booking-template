import { isPaymentConfigured, parseWebhookEvent } from "@/server/integrations/stripe";
import { markOrderPaid } from "@/server/services/orders";

/**
 * Stripe calls this URL when a Checkout session is paid.
 * Local test: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
 */
export async function POST(request: Request) {
  if (!isPaymentConfigured()) return Response.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "MISSING_SIGNATURE" }, { status: 400 });

  let event;
  try {
    event = parseWebhookEvent(await request.text(), signature);
  } catch {
    return Response.json({ error: "INVALID_SIGNATURE" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;
    if (orderId && session.payment_status === "paid") {
      const paid = await markOrderPaid({
        orderId,
        stripeSessionId: session.id,
        amountCents: session.amount_total,
        currency: session.currency,
        paidAt: new Date(event.created * 1000),
      });
      if (!paid)
        console.warn(`Stripe session ${session.id} did not confirm order ${orderId} (already paid or mismatch)`);
    }
  }
  return Response.json({ received: true });
}
