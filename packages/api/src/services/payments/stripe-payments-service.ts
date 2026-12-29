import type Stripe from "stripe";
import { withAdapterError } from "../../lib/adapter-error";
import type {
  FeaturedDuration,
  FeaturedOffer,
  PaymentsService,
  ProviderOrder,
} from "./types";

const ADAPTER = "StripePaymentsService";
const OFFER_TTL_MS = 10 * 60 * 1000;
const INTEGRATION_IDENTIFIER = "tech-companies-portugal-featured-jbseafrj";

const toProviderOrder = (
  session: Stripe.Checkout.Session,
  status: ProviderOrder["status"],
  eventTime: number,
): ProviderOrder | null => {
  const { metadata } = session;
  const companyId = metadata?.company_id;
  const days = metadata?.featured_days;
  if (
    !companyId ||
    metadata?.featured_reservation !== "required" ||
    (days !== "30" && days !== "90")
  ) {
    return null;
  }

  return {
    id: session.id,
    provider: "stripe",
    customerId:
      typeof session.customer === "string"
        ? session.customer
        : (session.customer?.id ?? null),
    status,
    // The days run from the payment, not from when the checkout was opened:
    // a delayed method can settle days later. Only a paid event sets it.
    placedAt: new Date(
      (status === "paid" ? eventTime : session.created) * 1000,
    ).toISOString(),
    modifiedAt: new Date(eventTime * 1000).toISOString(),
    companyId,
    purchasedBy: metadata?.user_id ?? null,
    days: days === "90" ? 90 : 30,
    checkoutId: session.id,
    reservationRequired: true,
  };
};

export const createStripePaymentsService = ({
  getStripeClient,
  liveMode,
  webhookKey,
  featuredPriceId,
  featured90DaysPriceId,
}: {
  getStripeClient: () => Stripe;
  liveMode: boolean;
  webhookKey: string;
  featuredPriceId: string;
  featured90DaysPriceId?: string;
}): PaymentsService => {
  const priceIds = { 30: featuredPriceId, 90: featured90DaysPriceId };
  const offers = new Map<
    FeaturedDuration,
    { offer: FeaturedOffer | null; expiresAt: number }
  >();

  const getFeaturedOffer = async (days: FeaturedDuration) => {
    const id = priceIds[days];
    if (!id) return null;
    const cached = offers.get(days);
    if (cached && cached.expiresAt > Date.now()) return cached.offer;

    const offer = await withAdapterError(
      ADAPTER,
      "reading a price",
      async () => {
        const price = await getStripeClient().prices.retrieve(id, {
          expand: ["product"],
        });
        const product = price.product;
        if (
          !price.active ||
          price.type !== "one_time" ||
          price.unit_amount === null ||
          price.unit_amount <= 0 ||
          typeof product === "string" ||
          product.deleted ||
          !product.active
        ) {
          return null;
        }

        return { amount: price.unit_amount, currency: price.currency };
      },
    );
    offers.set(days, { offer, expiresAt: Date.now() + OFFER_TTL_MS });
    return offer;
  };

  const findRefundedOrder = async (
    charge: Stripe.Charge,
    timestamp: number,
  ) => {
    if (!charge.refunded || !charge.payment_intent || !charge.amount_captured) {
      return null;
    }

    // A created refund can still be pending or fail, even at the full amount.
    let settledAmount = 0;
    for await (const refund of getStripeClient().refunds.list({
      charge: charge.id,
    })) {
      if (refund.status === "succeeded") settledAmount += refund.amount;
      if (settledAmount >= charge.amount_captured) break;
    }
    if (settledAmount < charge.amount_captured) return null;

    const paymentIntent =
      typeof charge.payment_intent === "string"
        ? charge.payment_intent
        : charge.payment_intent.id;
    const { data } = await getStripeClient().checkout.sessions.list({
      payment_intent: paymentIntent,
      limit: 1,
    });
    const [session] = data;
    return session ? toProviderOrder(session, "refunded", timestamp) : null;
  };

  return {
    provider: "stripe",
    getFeaturedOffer,

    createFeaturedCheckout: ({
      companyId,
      days,
      userId,
      customerEmail,
      successUrl,
      returnUrl,
    }) =>
      withAdapterError(ADAPTER, "creating a checkout", async () => {
        const priceId = priceIds[days];
        if (!priceId || !(await getFeaturedOffer(days))) {
          throw new Error("Featured price is unavailable");
        }

        const checkout = await getStripeClient().checkout.sessions.create({
          mode: "payment",
          line_items: [{ price: priceId, quantity: 1 }],
          managed_payments: { enabled: true },
          integration_identifier: INTEGRATION_IDENTIFIER,
          tax_id_collection: { enabled: true },
          ...(customerEmail && { customer_email: customerEmail }),
          success_url: successUrl,
          cancel_url: returnUrl,
          // A small margin keeps the expiry above Stripe's minimum on arrival.
          expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
          metadata: {
            company_id: companyId,
            featured_reservation: "required",
            featured_days: String(days),
            ...(userId && { user_id: userId }),
          },
        });

        if (!checkout.url) throw new Error("Missing hosted checkout URL");
        return {
          id: checkout.id,
          url: checkout.url,
          expiresAt: new Date(checkout.expires_at * 1000).toISOString(),
        };
      }),

    isCheckoutClosed: (id) =>
      withAdapterError(ADAPTER, "checking checkout status", async () => {
        const session = await getStripeClient().checkout.sessions.retrieve(id, {
          expand: ["payment_intent"],
        });
        if (session.status === "expired") return true;
        if (
          session.status !== "complete" ||
          session.payment_status !== "unpaid"
        ) {
          return false;
        }

        const intent = session.payment_intent;
        return (
          typeof intent === "object" &&
          intent !== null &&
          (intent.status === "canceled" ||
            intent.status === "requires_payment_method")
        );
      }),

    async parseWebhook(body, headers) {
      const signature = headers["stripe-signature"];
      if (!signature) return { kind: "invalid" };

      const stripe = getStripeClient();
      let event: Stripe.Event;
      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookKey);
      } catch {
        return { kind: "invalid" };
      }

      if (event.livemode !== liveMode)
        return { kind: "ignored", type: event.type };

      let order: ProviderOrder | null = null;
      if (
        event.type === "checkout.session.completed" ||
        event.type === "checkout.session.async_payment_succeeded"
      ) {
        const session = event.data.object;
        if (session.payment_status === "paid") {
          order = toProviderOrder(session, "paid", event.created);
        }
      } else if (event.type === "charge.refunded") {
        const charge = event.data.object;
        order = await withAdapterError(
          ADAPTER,
          "reading a refunded checkout",
          () => findRefundedOrder(charge, event.created),
        );
      } else if (event.type === "refund.updated") {
        const refund = event.data.object;
        if (refund.status === "succeeded" && refund.charge) {
          const chargeId =
            typeof refund.charge === "string"
              ? refund.charge
              : refund.charge.id;
          order = await withAdapterError(
            ADAPTER,
            "reading a settled refund",
            async () =>
              findRefundedOrder(
                await stripe.charges.retrieve(chargeId),
                event.created,
              ),
          );
        }
      }

      return order
        ? { kind: "order", order }
        : { kind: "ignored", type: event.type };
    },
  };
};
