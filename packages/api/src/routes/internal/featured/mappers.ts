import type { z } from "@hono/zod-openapi";
import type { FeaturedStatus } from "../../../use-cases/featured/types";
import type {
  CheckoutUrlSchema,
  FeaturedPriceSchema,
  FeaturedStatusSchema,
} from "./schemas";

export const toFeaturedStatusResponse = (
  status: FeaturedStatus,
): z.infer<typeof FeaturedStatusSchema> => ({
  complimentary: status.complimentary,
  paidUntil: status.paidUntil,
  offer: status.offer,
  extendedOffer: status.extendedOffer,
  soldOut: status.soldOut,
});

export const toFeaturedPriceResponse = (
  offers: Pick<FeaturedStatus, "offer" | "extendedOffer">,
): z.infer<typeof FeaturedPriceSchema> => offers;

export const toCheckoutUrlResponse = (checkout: {
  url: string;
}): z.infer<typeof CheckoutUrlSchema> => ({ url: checkout.url });
