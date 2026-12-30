/**
 * The payment provider that sells "Featured" placement, as the app sees it:
 * an offer, a hosted checkout (no account needed), and order updates arriving
 * by webhook.
 */

export type PaymentsProvider = "stripe";
export type FeaturedDuration = 30 | 90;

/** The price of one placement, as configured at the provider. */
export type FeaturedOffer = {
  /** Minor units (cents). */
  amount: number;
  /** ISO 4217, lowercase as providers send it (`eur`). */
  currency: string;
};

/** A one-time order as the provider last described it. */
export type ProviderOrder = {
  id: string;
  provider: PaymentsProvider;
  customerId: string | null;
  /** Only paid and refunded orders reach the app. */
  status: "paid" | "refunded";
  /** When it was placed: stacked placements run in this order. */
  placedAt: string;
  /** The provider's last modification time: orders out-of-order events. */
  modifiedAt: string;
  /** From the checkout's metadata; null on orders not sold here. */
  companyId: string | null;
  /** The signed-in buyer, if any (checkout works signed out). */
  purchasedBy: string | null;
  /** From server-set checkout metadata. Older orders bought 30 days. */
  days?: FeaturedDuration;
  checkoutId?: string;
  /** Checkouts created after spot reservations were introduced. */
  reservationRequired?: boolean;
};

export type FeaturedCheckout = {
  id: string;
  url: string;
  expiresAt: string;
};

export type WebhookParseResult =
  | { kind: "invalid" }
  | { kind: "ignored"; type: string }
  | { kind: "order"; order: ProviderOrder };

export type PaymentsService = {
  /** Null when nothing can be sold. */
  provider: PaymentsProvider | null;
  /** Null when nothing can be sold. */
  getFeaturedOffer: (days: FeaturedDuration) => Promise<FeaturedOffer | null>;
  /** A hosted checkout for one placement of one company. */
  createFeaturedCheckout: (input: {
    companyId: string;
    days: FeaturedDuration;
    /** Signed-in buyer, or null: the checkout asks for an email. */
    userId: string | null;
    customerEmail: string | null;
    successUrl: string;
    returnUrl: string;
  }) => Promise<FeaturedCheckout>;
  /** Confirms whether an overdue checkout can no longer be paid. */
  isCheckoutClosed: (id: string) => Promise<boolean>;
  /** Checks the signature and keeps relevant payment events. */
  parseWebhook: (
    body: string,
    headers: Record<string, string>,
  ) => Promise<WebhookParseResult>;
};
