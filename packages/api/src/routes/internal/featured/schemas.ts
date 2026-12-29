import { z } from "@hono/zod-openapi";
import { CompanySlugParamsSchema } from "../companies/schemas";

export { CompanySlugParamsSchema };

const FeaturedOfferSchema = z.object({
  amount: z.number().int(),
  currency: z.string(),
  days: z.union([z.literal(30), z.literal(90)]),
});

/** What a placement costs; `offer` is null when nothing is for sale. */
export const FeaturedPriceSchema = z.object({
  offer: FeaturedOfferSchema.nullable(),
  extendedOffer: FeaturedOfferSchema.nullable(),
});

export const FeaturedStatusSchema = z.object({
  complimentary: z.boolean(),
  paidUntil: z.string().nullable(),
  offer: FeaturedOfferSchema.nullable(),
  extendedOffer: FeaturedOfferSchema.nullable(),
  soldOut: z.boolean(),
});

export const FeaturedCheckoutQuerySchema = z.object({
  days: z.enum(["30", "90"]).optional(),
});

export const CheckoutUrlSchema = z.object({ url: z.string() });
