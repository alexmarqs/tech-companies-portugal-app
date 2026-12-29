import type {
  FeaturedDuration,
  FeaturedOffer,
  ProviderOrder,
} from "../../services/payments/types";

export type { ProviderOrder };

/** What the "Feature this company" dialog shows, to anyone. */
export type FeaturedStatus = {
  /** Hand-picked, free: nothing to buy. */
  complimentary: boolean;
  /** The end of the paid placement while it lasts. */
  paidUntil: string | null;
  /** Null when nothing is for sale. */
  offer: (FeaturedOffer & { days: FeaturedDuration }) | null;
  extendedOffer: FeaturedStatus["offer"];
  /** True when all paid spots are taken and this company has no active placement. */
  soldOut: boolean;
};

export type ApplyOrderResult =
  /** Stored, and the company's placement recomputed. */
  | "applied"
  /** Older than what is stored (events can arrive out of order). */
  | "stale"
  /** Not one of ours (no company in its metadata) or the company is gone. */
  | "unlinked";

export type FeaturedUseCases = {
  /** Public. The price of a placement; null when nothing is for sale. */
  getFeaturedOffersUseCase: () => Promise<
    Pick<FeaturedStatus, "offer" | "extendedOffer">
  >;
  /** Public. Throws `NotFoundError` for an unlisted company. */
  getFeaturedStatusUseCase: (slug: string) => Promise<FeaturedStatus>;
  /**
   * Anyone, signed in or not (`userId` null). Throws `ConflictError` when the
   * company is featured for free, when all paid spots are taken, or when
   * nothing is for sale. A company already paid for gets the days added on.
   */
  startFeaturedCheckoutUseCase: (input: {
    slug: string;
    days?: FeaturedDuration;
    userId: string | null;
    /** Throws `RateLimitedError` past the hourly quota. */
    clientIp: string;
  }) => Promise<{ url: string }>;
  /**
   * Stores what the provider says about an order and sets the company's
   * `featured_until` from all its purchases. Safe to repeat. Emails the
   * owner, once, when someone else paid.
   */
  applyOrderUpdateUseCase: (order: ProviderOrder) => Promise<ApplyOrderResult>;
  /**
   * Checks a provider webhook and applies it when it is about an order.
   * `invalid`: bad signature or payload (answer 403).
   */
  receivePaymentWebhookUseCase: (
    body: string,
    headers: Record<string, string>,
  ) => Promise<ApplyOrderResult | "ignored" | "invalid">;
};
