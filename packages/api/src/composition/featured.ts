import { getStripeClient } from "../clients/stripe";
import { createSupabaseFeaturedPurchasesRepository } from "../services/featured-purchases/supabase-featured-purchases-repository";
import { createStripePaymentsService } from "../services/payments/stripe-payments-service";
import { unavailablePaymentsService } from "../services/payments/unavailable-payments-service";
import { createFeaturedUseCases } from "../use-cases/featured/featured";
import { mailService } from "./mail";
import { rateLimitService } from "./rate-limit";
import {
  catalogCacheService,
  companiesRepository,
  companyMembersRepository,
  usersRepository,
} from "./shared";

const featuredPurchasesRepository = createSupabaseFeaturedPurchasesRepository();
const {
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
  STRIPE_FEATURED_PRICE_ID,
  STRIPE_FEATURED_90_DAYS_PRICE_ID,
} = process.env;

const stripePaymentsService =
  STRIPE_SECRET_KEY && STRIPE_WEBHOOK_SECRET && STRIPE_FEATURED_PRICE_ID
    ? createStripePaymentsService({
        getStripeClient,
        liveMode: /^(sk|rk)_live_/.test(STRIPE_SECRET_KEY),
        webhookKey: STRIPE_WEBHOOK_SECRET,
        featuredPriceId: STRIPE_FEATURED_PRICE_ID,
        featured90DaysPriceId: STRIPE_FEATURED_90_DAYS_PRICE_ID,
      })
    : unavailablePaymentsService;

export const featuredUseCases = createFeaturedUseCases({
  companiesRepository,
  companyMembersRepository,
  featuredPurchasesRepository,
  usersRepository,
  paymentsService: stripePaymentsService,
  catalogCacheService,
  mailService,
  rateLimitService,
});
