import { describe, expect, it, vi } from "vitest";
import { noopRateLimitService } from "../../services/ratelimit/noop-rate-limit-service";
import {
  ConflictError,
  LimitReachedError,
  RateLimitedError,
  ValidationError,
} from "../errors";
import { createCompanyFakes } from "../testing/company-fakes";
import { createCompanySubmissionsUseCases } from "./company-submissions";

const input = {
  name: " Acme ",
  websiteUrl: "https://www.acme.pt/en",
  description: "Payments.",
  categories: ["fintech"],
  locations: ["lisboa"],
  submitterEmail: "Founder@Acme.PT",
};

const context = { submittedBy: null, rateLimitKey: "ip:1.2.3.4" };

const setup = (rateLimitService = noopRateLimitService) => {
  const fakes = createCompanyFakes();
  return {
    ...fakes,
    useCases: createCompanySubmissionsUseCases({ ...fakes, rateLimitService }),
  };
};

describe("company submissions use cases", () => {
  it("stores stored category/location names, the domain and a lowercased email", async () => {
    const { companySubmissionsRepository, useCases } = setup();

    const submitted = await useCases.submitCompanyUseCase(input, context);

    expect(submitted).toEqual({
      id: "submission-1",
      status: "pending",
      createdAt: "2026-12-01T00:00:00.000Z",
    });
    expect(companySubmissionsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Acme",
        websiteDomain: "acme.pt",
        categories: ["FinTech 💳"],
        locations: ["Lisboa"],
        suggestedCategories: [],
        suggestedLocations: [],
        otherLocation: null,
        submitterEmail: "founder@acme.pt",
        submittedBy: null,
      }),
    );
  });

  it("accepts a new city instead of a listed location", async () => {
    const { companySubmissionsRepository, useCases } = setup();

    await useCases.submitCompanyUseCase(
      { ...input, locations: [], otherLocation: " Peniche " },
      context,
    );

    expect(companySubmissionsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        locations: ["Peniche"],
        suggestedLocations: ["Peniche"],
        otherLocation: null,
      }),
    );
  });

  it("accepts multiple suggested cities and a suggested category as the only category", async () => {
    const { companySubmissionsRepository, useCases } = setup();

    await useCases.submitCompanyUseCase(
      {
        ...input,
        categories: [],
        suggestedCategories: ["Marine robotics", "FINTECH"],
        suggestedLocations: ["Peniche", "Ericeira", "LISBOA"],
      },
      context,
    );

    expect(companySubmissionsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        categories: ["Marine robotics", "FinTech 💳"],
        locations: ["Lisboa", "Peniche", "Ericeira"],
        suggestedCategories: ["Marine robotics"],
        suggestedLocations: ["Peniche", "Ericeira"],
      }),
    );
  });

  it("requires a category from either list", async () => {
    const { useCases } = setup();
    await expect(
      useCases.submitCompanyUseCase(
        {
          ...input,
          categories: [],
        },
        context,
      ),
    ).rejects.toMatchObject({
      details: [
        expect.objectContaining({ path: "categories", code: "required" }),
      ],
    });
  });

  it("counts selected and suggested cities toward the same limit", async () => {
    const { useCases } = setup();
    await expect(
      useCases.submitCompanyUseCase(
        {
          ...input,
          suggestedLocations: [
            "Peniche",
            "Ericeira",
            "Tomar",
            "Batalha",
            "Olhão",
          ],
        },
        context,
      ),
    ).rejects.toMatchObject({
      details: [
        expect.objectContaining({ path: "locations", code: "too_many" }),
      ],
    });
  });

  it("requires a location", async () => {
    const { useCases } = setup();

    await expect(
      useCases.submitCompanyUseCase({ ...input, locations: [] }, context),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects categories the directory does not have", async () => {
    const { companySubmissionsRepository, useCases } = setup();

    await expect(
      useCases.submitCompanyUseCase(
        { ...input, categories: ["fintech", "quantum"] },
        context,
      ),
    ).rejects.toMatchObject({
      code: "validation_error",
      details: [expect.objectContaining({ path: "categories.1" })],
    });
    expect(companySubmissionsRepository.create).not.toHaveBeenCalled();
  });

  it("points to the listing when the domain is already listed", async () => {
    const { companiesRepository, useCases } = setup();
    companiesRepository.listWebsites.mockResolvedValue([
      {
        id: "c1",
        slug: "acme-portugal",
        name: "Acme Portugal",
        website_url: "https://acme.pt",
        archived_at: null,
        source: "readme",
      },
    ]);

    const error = await useCases
      .submitCompanyUseCase(input, context)
      .catch((caught) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect(error.details).toEqual([
      expect.objectContaining({
        code: "already_listed",
        message: "/company/acme-portugal",
      }),
    ]);
  });

  it("ignores archived companies with the same domain", async () => {
    const { companiesRepository, companySubmissionsRepository, useCases } =
      setup();
    companiesRepository.listWebsites.mockResolvedValue([
      {
        id: "c1",
        slug: "acme",
        name: "Acme",
        website_url: "https://acme.pt",
        archived_at: "2026-01-01T00:00:00.000Z",
        source: "readme",
      },
    ]);

    await useCases.submitCompanyUseCase(input, context);

    expect(companySubmissionsRepository.create).toHaveBeenCalled();
  });

  it("refuses a second submission for a domain under review", async () => {
    const { companySubmissionsRepository, useCases } = setup();
    companySubmissionsRepository.hasOpenForDomain.mockResolvedValue(true);

    await expect(
      useCases.submitCompanyUseCase(input, context),
    ).rejects.toMatchObject({
      code: "conflict",
      details: [expect.objectContaining({ code: "already_submitted" })],
    });
  });

  it("checks the rate limit before anything else", async () => {
    const limitSubmission = vi.fn(async () => ({ success: false }));
    const { companiesRepository, useCases } = setup({
      ...noopRateLimitService,
      limitSubmission,
    });

    await expect(
      useCases.submitCompanyUseCase(input, context),
    ).rejects.toBeInstanceOf(RateLimitedError);
    expect(limitSubmission).toHaveBeenCalledWith("ip:1.2.3.4");
    expect(companiesRepository.listWebsites).not.toHaveBeenCalled();
  });

  const submission = (
    id: number,
    status: "pending" | "approved" | "rejected",
    processed_at: string | null = null,
  ) => ({
    id: String(id),
    name: `Company ${id}`,
    website_url: `https://company-${id}.pt`,
    status,
    processed_at,
    created_at: "2026-12-01T00:00:00.000Z",
    company_slug: null,
    company_claimable: false,
  });
  const signedIn = { ...context, submittedBy: "user-1" };

  it("refuses a sixth submission while five wait for review", async () => {
    const { companySubmissionsRepository, useCases } = setup();
    companySubmissionsRepository.listForUser.mockResolvedValue([
      submission(1, "pending"),
      submission(2, "pending"),
      submission(3, "pending"),
      submission(4, "pending"),
      submission(5, "approved"),
    ]);

    await expect(
      useCases.submitCompanyUseCase(input, signedIn),
    ).rejects.toBeInstanceOf(LimitReachedError);
    expect(companySubmissionsRepository.create).not.toHaveBeenCalled();
  });

  it("doesn't count reviewed submissions", async () => {
    const { companySubmissionsRepository, useCases } = setup();
    companySubmissionsRepository.listForUser.mockResolvedValue([
      submission(1, "pending"),
      submission(2, "pending"),
      submission(3, "pending"),
      submission(4, "pending"),
      submission(5, "approved", "2026-12-02T00:00:00.000Z"),
      submission(6, "rejected", "2026-12-02T00:00:00.000Z"),
      submission(7, "rejected"),
    ]);

    await useCases.submitCompanyUseCase(input, signedIn);

    expect(companySubmissionsRepository.create).toHaveBeenCalled();
  });

  it("lists waiting submissions, and reviewed ones for 30 days", async () => {
    const { companySubmissionsRepository, useCases } = setup();
    const daysAgo = (days: number) =>
      new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    companySubmissionsRepository.listForUser.mockResolvedValue([
      { ...submission(1, "pending"), created_at: daysAgo(90) },
      submission(2, "approved", daysAgo(29)),
      submission(3, "approved", daysAgo(31)),
      submission(4, "rejected", daysAgo(31)),
    ]);

    const listed = await useCases.listUserSubmissionsUseCase("user-1");

    expect(listed.map(({ id }) => id)).toEqual(["1", "2"]);
  });

  it("has no account to count for signed-out submissions", async () => {
    const { companySubmissionsRepository, useCases } = setup();

    await useCases.submitCompanyUseCase(input, context);

    expect(companySubmissionsRepository.listForUser).not.toHaveBeenCalled();
  });
});
