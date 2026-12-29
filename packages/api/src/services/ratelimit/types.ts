export type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
};

export type RateLimitService = {
  /** Caps cache misses that reach the database. Null when limiting is off. */
  limitAuthLookup: (clientIp: string) => Promise<{ success: boolean } | null>;
  /**
   * Company submissions per client (an IP, or an API key id). Null when
   * limiting is off.
   */
  limitSubmission: (clientKey: string) => Promise<{ success: boolean } | null>;
  /** Featured checkouts started per client IP. Null when limiting is off. */
  limitFeaturedCheckout: (
    clientIp: string,
  ) => Promise<{ success: boolean } | null>;
  /** Invitation emails sent per user. Null when limiting is off. */
  limitInvitation: (userId: string) => Promise<{ success: boolean } | null>;
  /** Per-key request quota. Null when limiting is off. */
  limitApiKey: (
    keyId: string,
    requestsPerMinute: number,
  ) => Promise<RateLimitResult | null>;
};
