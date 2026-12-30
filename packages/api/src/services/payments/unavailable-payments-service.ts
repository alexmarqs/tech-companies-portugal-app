import type { PaymentsService } from "./types";

export const unavailablePaymentsService: PaymentsService = {
  provider: null,
  getFeaturedOffer: async () => null,
  createFeaturedCheckout: async () => {
    throw new Error("[UnavailablePaymentsService] Payments are not configured");
  },
  isCheckoutClosed: async () => false,
  parseWebhook: async () => ({ kind: "invalid" }),
};
