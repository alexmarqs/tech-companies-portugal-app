import { MAX_PAID_FEATURED_COMPANIES } from "@tech-companies-portugal/core";
import { describe, expect, it, vi } from "vitest";
import type { FeaturedPurchasesRepository } from "../../services/featured-purchases/types";
import type {
  PaymentsService,
  ProviderOrder,
} from "../../services/payments/types";
import type { RateLimitService } from "../../services/ratelimit/types";
import { ConflictError, RateLimitedError } from "../errors";
import {
  COMPANY_ID,
  OTHER_ID,
  OWNER_ID,
  company,
  createCompanyFakes,
} from "../testing/company-fakes";
import { FEATURED_DAYS, createFeaturedUseCases } from "./featured";

const DAY = 24 * 60 * 60 * 1000;
const IP = "203.0.113.7";

const order = (overrides: Partial<ProviderOrder> = {}): ProviderOrder => ({
  id: "order_1",
  provider: "stripe",
  customerId: "cus_1",
  status: "paid",
  placedAt: "2026-12-17T00:00:00.000Z",
  modifiedAt: "2026-12-17T00:00:00.000Z",
  companyId: COMPANY_ID,
  purchasedBy: null,
  ...overrides,
});

const CHECKOUT_ID = "66666666-6666-4666-8666-666666666666";
const EXPIRES_AT = "2026-12-21T00:00:00.000Z";

const setup = () => {
  const fakes = createCompanyFakes();

  const featuredPurchasesRepository = {
    reserveCheckout: vi.fn<FeaturedPurchasesRepository["reserveCheckout"]>(
      async () => ({ outcome: "reserved" }),
    ),
    releaseCheckout: vi.fn<FeaturedPurchasesRepository["releaseCheckout"]>(
      async () => {},
    ),
    listOverdueCheckouts: vi.fn<
      FeaturedPurchasesRepository["listOverdueCheckouts"]
    >(async () => []),
    applyOrder: vi.fn<FeaturedPurchasesRepository["applyOrder"]>(
      async (purchase) => ({
        outcome: "applied",
        featuredUntil: new Date(
          Date.parse(purchase.placedAt) + purchase.days * DAY,
        ).toISOString(),
        newlyPaid: true,
        purchasedBy: purchase.purchasedBy,
      }),
    ),
    countPaidFeaturedCompanies: vi.fn<
      FeaturedPurchasesRepository["countPaidFeaturedCompanies"]
    >(async () => 0),
  } satisfies FeaturedPurchasesRepository;

  const paymentsService = {
    provider: "stripe",
    getFeaturedOffer: vi.fn<PaymentsService["getFeaturedOffer"]>(
      async (days) => (days === 90 ? null : { amount: 4900, currency: "eur" }),
    ),
    createFeaturedCheckout: vi.fn<PaymentsService["createFeaturedCheckout"]>(
      async () => ({
        id: CHECKOUT_ID,
        url: "https://podo.test/checkout",
        expiresAt: EXPIRES_AT,
      }),
    ),
    isCheckoutClosed: vi.fn<PaymentsService["isCheckoutClosed"]>(
      async () => false,
    ),
    parseWebhook: vi.fn<PaymentsService["parseWebhook"]>(async () => ({
      kind: "invalid",
    })),
  } satisfies PaymentsService;

  const rateLimitService = {
    limitAuthLookup: vi.fn(async () => null),
    limitSubmission: vi.fn(async () => null),
    limitInvitation: vi.fn<RateLimitService["limitInvitation"]>(
      async () => null,
    ),
    limitFeaturedCheckout: vi.fn<RateLimitService["limitFeaturedCheckout"]>(
      async () => ({ success: true }),
    ),
    limitApiKey: vi.fn(async () => null),
  } satisfies RateLimitService;

  return {
    ...fakes,
    featuredPurchasesRepository,
    paymentsService,
    rateLimitService,
    useCases: createFeaturedUseCases({
      ...fakes,
      featuredPurchasesRepository,
      paymentsService,
      rateLimitService,
    }),
  };
};

describe("featured status", () => {
  it("is public and reports a running placement", async () => {
    const { companiesRepository, useCases } = setup();
    const until = new Date(Date.now() + 10 * DAY).toISOString();
    companiesRepository.findListedBySlug.mockResolvedValue({
      ...company,
      featured_until: until,
    });

    await expect(useCases.getFeaturedStatusUseCase("acme")).resolves.toEqual({
      complimentary: false,
      paidUntil: until,
      offer: { amount: 4900, currency: "eur", days: FEATURED_DAYS },
      extendedOffer: null,
      soldOut: false,
    });
  });

  it("still answers when the provider is down", async () => {
    const { paymentsService, useCases } = setup();
    paymentsService.getFeaturedOffer.mockRejectedValue(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      useCases.getFeaturedStatusUseCase("acme"),
    ).resolves.toMatchObject({ offer: null });
  });
});

describe("featured checkout", () => {
  it("works signed out, returning to the company page", async () => {
    const { featuredPurchasesRepository, paymentsService, useCases } = setup();

    await expect(
      useCases.startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
      }),
    ).resolves.toEqual({ url: "https://podo.test/checkout" });
    expect(paymentsService.createFeaturedCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId: COMPANY_ID,
        userId: null,
        customerEmail: null,
        successUrl: expect.stringMatching(/\/company\/acme\?featured=success$/),
      }),
    );
    expect(featuredPurchasesRepository.reserveCheckout).toHaveBeenCalledWith({
      id: CHECKOUT_ID,
      companyId: COMPANY_ID,
      expiresAt: EXPIRES_AT,
      provider: "stripe",
      spotLimit: MAX_PAID_FEATURED_COMPANIES,
    });
  });

  it("starts checkout for the selected 90-day offer", async () => {
    const { paymentsService, useCases } = setup();
    paymentsService.getFeaturedOffer.mockResolvedValueOnce({
      amount: 12495,
      currency: "eur",
    });
    await useCases.startFeaturedCheckoutUseCase({
      slug: "acme",
      userId: null,
      clientIp: IP,
      days: 90,
    });
    expect(paymentsService.getFeaturedOffer).toHaveBeenCalledWith(90);
    expect(paymentsService.createFeaturedCheckout).toHaveBeenCalledWith(
      expect.objectContaining({ days: 90 }),
    );
  });

  it("keeps the existing checkout available when the 90-day offer is unconfigured", async () => {
    const { paymentsService, useCases } = setup();
    await expect(
      useCases.startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
        days: 90,
      }),
    ).rejects.toThrow("Featured placement is not on sale yet.");
    expect(paymentsService.createFeaturedCheckout).not.toHaveBeenCalled();
  });

  it("withholds the payment URL when another checkout reserves the last spot", async () => {
    const { featuredPurchasesRepository, paymentsService, useCases } = setup();
    featuredPurchasesRepository.reserveCheckout.mockResolvedValue({
      outcome: "sold_out",
    });
    const stillPayable = "77777777-7777-4777-8777-777777777777";
    featuredPurchasesRepository.listOverdueCheckouts.mockResolvedValue([
      stillPayable,
    ]);

    await expect(
      useCases.startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
      }),
    ).rejects.toMatchObject({
      details: [expect.objectContaining({ code: "featured_sold_out" })],
    });
    expect(paymentsService.createFeaturedCheckout).toHaveBeenCalledOnce();
    expect(paymentsService.isCheckoutClosed).toHaveBeenCalledWith(stillPayable);
    expect(featuredPurchasesRepository.releaseCheckout).not.toHaveBeenCalled();
  });

  it("retries the reservation after Stripe confirms an overdue checkout closed", async () => {
    const { featuredPurchasesRepository, paymentsService, useCases } = setup();
    const expiredId = "77777777-7777-4777-8777-777777777777";
    featuredPurchasesRepository.reserveCheckout.mockResolvedValueOnce({
      outcome: "sold_out",
    });
    featuredPurchasesRepository.listOverdueCheckouts.mockResolvedValue([
      expiredId,
    ]);
    paymentsService.isCheckoutClosed.mockResolvedValue(true);

    await expect(
      useCases.startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
      }),
    ).resolves.toEqual({ url: "https://podo.test/checkout" });
    expect(featuredPurchasesRepository.releaseCheckout).toHaveBeenCalledWith(
      expiredId,
      "stripe",
    );
    expect(featuredPurchasesRepository.reserveCheckout).toHaveBeenCalledTimes(
      2,
    );
  });

  it("prefills a signed-in buyer's email", async () => {
    const { paymentsService, useCases } = setup();

    await useCases.startFeaturedCheckoutUseCase({
      slug: "acme",
      userId: OTHER_ID,
      clientIp: IP,
    });
    expect(paymentsService.createFeaturedCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: OTHER_ID,
        customerEmail: expect.any(String),
      }),
    );
  });

  it("refuses a company featured for free", async () => {
    const { companiesRepository, useCases } = setup();
    companiesRepository.findListedBySlug.mockResolvedValue({
      ...company,
      is_featured: true,
    });

    await expect(
      useCases.startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
      }),
    ).rejects.toMatchObject({
      details: [expect.objectContaining({ code: "complimentary" })],
    });
  });

  it("refuses when the directory already has five paid placements", async () => {
    const { featuredPurchasesRepository, paymentsService, useCases } = setup();
    featuredPurchasesRepository.countPaidFeaturedCompanies.mockResolvedValue(
      MAX_PAID_FEATURED_COMPANIES,
    );

    const error = await useCases
      .startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
      })
      .catch((caught) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect(error.details).toEqual([
      expect.objectContaining({
        code: "featured_sold_out",
      }),
    ]);
    expect(paymentsService.createFeaturedCheckout).not.toHaveBeenCalled();
  });

  it("lets a featured company extend even when the directory is sold out", async () => {
    const { companiesRepository, featuredPurchasesRepository, useCases } =
      setup();
    companiesRepository.findListedBySlug.mockResolvedValue({
      ...company,
      featured_until: new Date(Date.now() + DAY).toISOString(),
    });
    featuredPurchasesRepository.countPaidFeaturedCompanies.mockResolvedValue(
      MAX_PAID_FEATURED_COMPANIES,
    );

    await expect(
      useCases.startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
      }),
    ).resolves.toEqual({ url: "https://podo.test/checkout" });
  });

  it("is rate limited per client", async () => {
    const { rateLimitService, paymentsService, useCases } = setup();
    rateLimitService.limitFeaturedCheckout.mockResolvedValue({
      success: false,
    });

    await expect(
      useCases.startFeaturedCheckoutUseCase({
        slug: "acme",
        userId: null,
        clientIp: IP,
      }),
    ).rejects.toBeInstanceOf(RateLimitedError);
    expect(rateLimitService.limitFeaturedCheckout).toHaveBeenCalledWith(IP);
    expect(paymentsService.createFeaturedCheckout).not.toHaveBeenCalled();
  });
});

describe("order updates", () => {
  it("stores a paid order, sets featured_until and tells the owner", async () => {
    const {
      featuredPurchasesRepository,
      companyMembersRepository,
      catalogCacheService,
      mailService,
      useCases,
    } = setup();
    const paid = order();
    companyMembersRepository.list.mockResolvedValue([
      {
        role: "owner",
        user_id: OWNER_ID,
        user: { email: "owner@acme.pt" },
      } as Awaited<ReturnType<typeof companyMembersRepository.list>>[number],
    ]);

    await expect(useCases.applyOrderUpdateUseCase(paid)).resolves.toBe(
      "applied",
    );
    expect(featuredPurchasesRepository.applyOrder).toHaveBeenCalledWith({
      ...paid,
      days: FEATURED_DAYS,
    });
    expect(catalogCacheService.expireCatalog).toHaveBeenCalled();
    expect(mailService.sendCompanyFeatured).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "owner@acme.pt",
        companyName: company.name,
      }),
    );
  });

  it("does not email the owner about their own purchase, or twice", async () => {
    const {
      featuredPurchasesRepository,
      companyMembersRepository,
      mailService,
      useCases,
    } = setup();
    companyMembersRepository.list.mockResolvedValue([
      {
        role: "owner",
        user_id: OWNER_ID,
        user: { email: "owner@acme.pt" },
      } as Awaited<ReturnType<typeof companyMembersRepository.list>>[number],
    ]);

    await useCases.applyOrderUpdateUseCase(order({ purchasedBy: OWNER_ID }));

    featuredPurchasesRepository.applyOrder.mockResolvedValueOnce({
      outcome: "applied",
      featuredUntil: "2027-01-16T00:00:00.000Z",
      newlyPaid: false,
      purchasedBy: OTHER_ID,
    });
    await useCases.applyOrderUpdateUseCase(
      order({ modifiedAt: "2026-12-17T01:00:00.000Z" }),
    );

    expect(mailService.sendCompanyFeatured).not.toHaveBeenCalled();
  });

  it("applies the paid order's 90-day duration", async () => {
    const { featuredPurchasesRepository, useCases } = setup();
    await expect(
      useCases.applyOrderUpdateUseCase(order({ days: 90 })),
    ).resolves.toBe("applied");
    expect(featuredPurchasesRepository.applyOrder).toHaveBeenCalledWith(
      expect.objectContaining({ days: 90 }),
    );
  });

  it("forwards a refund to the atomic update and invalidates the catalog", async () => {
    const { featuredPurchasesRepository, catalogCacheService, useCases } =
      setup();
    const refund = order({
      status: "refunded",
      modifiedAt: "2026-12-18T00:00:00.000Z",
    });
    featuredPurchasesRepository.applyOrder.mockResolvedValue({
      outcome: "applied",
      featuredUntil: null,
      newlyPaid: false,
      purchasedBy: null,
    });

    await expect(useCases.applyOrderUpdateUseCase(refund)).resolves.toBe(
      "applied",
    );
    expect(featuredPurchasesRepository.applyOrder).toHaveBeenCalledWith({
      ...refund,
      days: FEATURED_DAYS,
    });
    expect(catalogCacheService.expireCatalog).toHaveBeenCalledOnce();
  });

  it("does not invalidate the catalog for a stale update", async () => {
    const { featuredPurchasesRepository, catalogCacheService, useCases } =
      setup();
    featuredPurchasesRepository.applyOrder.mockResolvedValue({
      outcome: "stale",
    });

    await expect(useCases.applyOrderUpdateUseCase(order())).resolves.toBe(
      "stale",
    );
    expect(catalogCacheService.expireCatalog).not.toHaveBeenCalled();
  });

  it("ignores orders sold elsewhere", async () => {
    const { featuredPurchasesRepository, useCases } = setup();

    await expect(
      useCases.applyOrderUpdateUseCase(order({ companyId: null })),
    ).resolves.toBe("unlinked");
    expect(featuredPurchasesRepository.applyOrder).not.toHaveBeenCalled();
  });

  it("answers invalid webhooks without touching anything", async () => {
    const { featuredPurchasesRepository, useCases } = setup();

    await expect(useCases.receivePaymentWebhookUseCase("{}", {})).resolves.toBe(
      "invalid",
    );
    expect(featuredPurchasesRepository.applyOrder).not.toHaveBeenCalled();
  });
});
