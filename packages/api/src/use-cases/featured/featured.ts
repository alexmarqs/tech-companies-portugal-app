import {
  APP_URL,
  MAX_PAID_FEATURED_COMPANIES,
} from "@tech-companies-portugal/core";
import type { CatalogCacheService } from "../../services/catalog-cache/types";
import type {
  CompaniesRepository,
  EditableCompany,
} from "../../services/companies/types";
import type { CompanyMembersRepository } from "../../services/company-members/types";
import type { FeaturedPurchasesRepository } from "../../services/featured-purchases/types";
import type { MailService } from "../../services/mail/types";
import type {
  FeaturedDuration,
  PaymentsService,
} from "../../services/payments/types";
import type { RateLimitService } from "../../services/ratelimit/types";
import type { UsersRepository } from "../../services/users/types";
import { findListedCompanyOrThrow } from "../company-members/access";
import { ConflictError, RateLimitedError } from "../errors";
import type { FeaturedStatus, FeaturedUseCases } from "./types";

/** Default duration for existing checkouts and legacy orders. */
export const FEATURED_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

const paidUntil = (company: EditableCompany, now: Date) =>
  company.featured_until !== null &&
  Date.parse(company.featured_until) > now.getTime()
    ? company.featured_until
    : null;

const isSoldOut = (company: EditableCompany, paidCount: number, now: Date) =>
  !paidUntil(company, now) && paidCount >= MAX_PAID_FEATURED_COMPANIES;

const soldOut = () =>
  new ConflictError(
    "All paid Featured spots are taken right now. Please check back soon.",
    [
      {
        code: "featured_sold_out",
        message: "All paid Featured spots are taken right now.",
        path: "featured",
      },
    ],
  );

const complimentary = (companyName: string) =>
  new ConflictError(`${companyName} is already featured.`, [
    {
      code: "complimentary",
      message: "It is featured by the directory, free of charge.",
      path: "featured",
    },
  ]);

const companyUrl = (slug: string) => `${APP_URL}/company/${slug}`;

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));

export const createFeaturedUseCases = ({
  companiesRepository,
  companyMembersRepository,
  featuredPurchasesRepository,
  usersRepository,
  paymentsService,
  catalogCacheService,
  mailService,
  rateLimitService,
}: {
  companiesRepository: CompaniesRepository;
  companyMembersRepository: CompanyMembersRepository;
  featuredPurchasesRepository: FeaturedPurchasesRepository;
  usersRepository: UsersRepository;
  paymentsService: PaymentsService;
  catalogCacheService: CatalogCacheService;
  mailService: MailService;
  rateLimitService: RateLimitService;
}): FeaturedUseCases => {
  /** Tells the owner, unless the owner is who paid. Best effort. */
  const notifyOwner = async (
    companyId: string,
    purchasedBy: string | null,
    featuredUntil: string,
  ) => {
    try {
      const [company, members] = await Promise.all([
        companiesRepository.findListedById(companyId),
        companyMembersRepository.list(companyId),
      ]);
      const owner = members.find((member) => member.role === "owner");

      if (!company || !owner || owner.user_id === purchasedBy) return;

      await mailService.sendCompanyFeatured({
        to: owner.user.email,
        companyName: company.name,
        featuredUntil: formatDate(featuredUntil),
        companyUrl: companyUrl(company.slug),
      });
    } catch (error) {
      // The placement is applied; a lost notice must not make the provider
      // retry the webhook.
      console.error("[featured] owner notice not sent", error);
    }
  };

  /** The price with its length; null when nothing is for sale right now. */
  const getOffer = async (
    days: FeaturedDuration,
  ): Promise<FeaturedStatus["offer"]> => {
    try {
      const offer = await paymentsService.getFeaturedOffer(days);
      return offer ? { ...offer, days } : null;
    } catch (error) {
      // Pages still render; they just can't show a price or sell.
      console.error("[featured] offer unavailable", error);
      return null;
    }
  };

  const getOffers = async () => {
    const [offer, extendedOffer] = await Promise.all([
      getOffer(FEATURED_DAYS),
      getOffer(90),
    ]);
    return { offer, extendedOffer };
  };
  // Confirm each overdue checkout is closed with the provider that owns it.
  const releaseClosedCheckouts = async (service: PaymentsService) => {
    const provider = service.provider;
    if (!provider) return false;
    const ids =
      await featuredPurchasesRepository.listOverdueCheckouts(provider);
    const results = await Promise.allSettled(
      ids.map(async (id) => {
        if (!(await service.isCheckoutClosed(id))) return false;
        await featuredPurchasesRepository.releaseCheckout(id, provider);
        return true;
      }),
    );
    for (const result of results) {
      if (result.status === "rejected") {
        console.error("[featured] checkout status unavailable", result.reason);
      }
    }
    return results.some(
      (result) => result.status === "fulfilled" && result.value,
    );
  };

  const useCases: FeaturedUseCases = {
    getFeaturedOffersUseCase: getOffers,

    async getFeaturedStatusUseCase(slug) {
      const company = await findListedCompanyOrThrow(companiesRepository, slug);
      const now = new Date();

      const [offers, paidCount] = await Promise.all([
        getOffers(),
        featuredPurchasesRepository.countPaidFeaturedCompanies(now),
      ]);

      return {
        complimentary: company.is_featured,
        paidUntil: paidUntil(company, now),
        ...offers,
        soldOut: isSoldOut(company, paidCount, now),
      };
    },

    async startFeaturedCheckoutUseCase({
      slug,
      userId,
      clientIp,
      days = FEATURED_DAYS,
    }) {
      // Open to signed-out visitors, and each start is a provider call.
      const limit = await rateLimitService.limitFeaturedCheckout(clientIp);
      if (limit && !limit.success) {
        throw new RateLimitedError(
          "Too many checkouts started. Please try again in an hour.",
        );
      }

      const company = await findListedCompanyOrThrow(companiesRepository, slug);
      const now = new Date();

      if (company.is_featured) throw complimentary(company.name);

      const provider = paymentsService.provider;
      const [offer, paidCount, profile] = await Promise.all([
        getOffer(days),
        featuredPurchasesRepository.countPaidFeaturedCompanies(now),
        userId ? usersRepository.getProfile(userId) : null,
      ]);

      if (!offer || !provider) {
        throw new ConflictError("Featured placement is not on sale yet.", [
          {
            code: "unavailable",
            message: "Please try again later.",
            path: "offer",
          },
        ]);
      }

      if (isSoldOut(company, paidCount, now)) throw soldOut();

      const checkout = await paymentsService.createFeaturedCheckout({
        companyId: company.id,
        days,
        userId,
        customerEmail: profile?.email ?? null,
        successUrl: `${companyUrl(company.slug)}?featured=success`,
        returnUrl: companyUrl(company.slug),
      });
      const reservation = {
        id: checkout.id,
        companyId: company.id,
        provider,
        expiresAt: checkout.expiresAt,
        spotLimit: MAX_PAID_FEATURED_COMPANIES,
      };

      // Keep the provider URL private until the database has reserved a spot.
      let result =
        await featuredPurchasesRepository.reserveCheckout(reservation);
      if (
        result.outcome === "sold_out" &&
        (await releaseClosedCheckouts(paymentsService))
      ) {
        result = await featuredPurchasesRepository.reserveCheckout(reservation);
      }

      if (result.outcome === "sold_out") throw soldOut();
      if (result.outcome === "complimentary") throw complimentary(company.name);
      if (result.outcome !== "reserved") {
        throw new ConflictError("Featured checkout is no longer available.");
      }

      return { url: checkout.url };
    },

    async applyOrderUpdateUseCase(order) {
      const { companyId } = order;
      if (!companyId) return "unlinked";

      const result = await featuredPurchasesRepository.applyOrder({
        ...order,
        companyId,
        days: order.days ?? FEATURED_DAYS,
      });
      if (result.outcome !== "applied") return result.outcome;

      if (result.newlyPaid && result.featuredUntil) {
        await notifyOwner(companyId, result.purchasedBy, result.featuredUntil);
      }
      await catalogCacheService.expireCatalog();
      return result.outcome;
    },

    async receivePaymentWebhookUseCase(body, headers) {
      const parsed = await paymentsService.parseWebhook(body, headers);
      if (parsed.kind !== "order") return parsed.kind;

      const outcome = await useCases.applyOrderUpdateUseCase(parsed.order);
      if (outcome === "unlinked") {
        // Money may have been taken for a placement nobody got (the company
        // or its reservation was deleted meanwhile): refund it by hand.
        console.error(
          "[featured] order without a matching company or reservation",
          {
            provider: parsed.order.provider,
            orderId: parsed.order.id,
            companyId: parsed.order.companyId,
            status: parsed.order.status,
          },
        );
      }
      return outcome;
    },
  };

  return useCases;
};
