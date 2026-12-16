import "server-only";
import Stripe from "stripe";
import { DomainError } from "@/domain/errors";
import { env } from "@/lib/env";

export class PaymentsNotConfiguredError extends DomainError<"PAYMENTS_NOT_CONFIGURED"> {
  constructor() {
    super("PAYMENTS_NOT_CONFIGURED", "STRIPE_SECRET_KEY is empty: online payment is disabled.");
  }
}

let client: Stripe | undefined;

/** Stripe client, or an error when the key is missing. Use test keys (`sk_test_…`) outside production. */
export function stripe(): Stripe {
  const key = env().STRIPE_SECRET_KEY;
  if (!key) throw new PaymentsNotConfiguredError();
  client ??= new Stripe(key);
  return client;
}

export function isPaymentConfigured(): boolean {
  return Boolean(env().STRIPE_SECRET_KEY);
}

interface CheckoutLine {
  name: string;
  totalCents: number;
}

export async function createCheckoutSession(params: {
  orderId: string;
  lines: CheckoutLine[];
  customerEmail?: string | null;
  locale: "fr" | "en";
  successUrl: string;
  cancelUrl: string;
}): Promise<{ id: string; url: string }> {
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    locale: params.locale,
    customer_email: params.customerEmail ?? undefined,
    client_reference_id: params.orderId,
    metadata: { orderId: params.orderId },
    line_items: params.lines.map((line) => ({
      quantity: 1,
      price_data: { currency: "eur", unit_amount: line.totalCents, product_data: { name: line.name } },
    })),
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  });
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return { id: session.id, url: session.url };
}

/** Verifies the signature Stripe puts on every webhook call and returns the event. */
export function parseWebhookEvent(payload: string, signature: string): Stripe.Event {
  const secret = env().STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new PaymentsNotConfiguredError();
  return stripe().webhooks.constructEvent(payload, signature, secret);
}
