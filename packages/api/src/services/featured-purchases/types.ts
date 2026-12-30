import type { PaymentsProvider, ProviderOrder } from "../payments/types";

/** A stored purchase: the provider's order plus the days it bought. */
export type FeaturedPurchase = ProviderOrder & {
  companyId: string;
  days: number;
};

export type FeaturedReservationResult = {
  outcome: "reserved" | "complimentary" | "unavailable" | "sold_out";
};

export type FeaturedOrderUpdate =
  | { outcome: "stale" | "unlinked" }
  | {
      outcome: "applied";
      featuredUntil: string | null;
      newlyPaid: boolean;
      purchasedBy: string | null;
    };

export type FeaturedPurchasesRepository = {
  reserveCheckout: (reservation: {
    id: string;
    companyId: string;
    provider: PaymentsProvider;
    expiresAt: string;
    spotLimit: number;
  }) => Promise<FeaturedReservationResult>;
  releaseCheckout: (id: string, provider: PaymentsProvider) => Promise<void>;
  listOverdueCheckouts: (provider: PaymentsProvider) => Promise<string[]>;
  applyOrder: (purchase: FeaturedPurchase) => Promise<FeaturedOrderUpdate>;
  /** Listed companies inside a paid placement at `now`. */
  countPaidFeaturedCompanies: (now: Date) => Promise<number>;
};
