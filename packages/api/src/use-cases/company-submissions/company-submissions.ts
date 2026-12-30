import {
  MAX_COMPANY_CATEGORIES,
  MAX_COMPANY_LOCATIONS,
  toCompanyDomain,
  toFilterSlug,
} from "@tech-companies-portugal/core";
import type { CatalogService } from "../../services/catalog/types";
import type { CompaniesRepository } from "../../services/companies/types";
import type { CompanySubmissionsRepository } from "../../services/company-submissions/types";
import type { RateLimitService } from "../../services/ratelimit/types";
import { resolveCatalogValues } from "../catalog-values";
import {
  ConflictError,
  LimitReachedError,
  RateLimitedError,
  ValidationError,
} from "../errors";
import type { CompanySubmissionsUseCases } from "./types";

/** Submissions one account may have waiting for review at once. */
const MAX_WAITING_SUBMISSIONS = 5;

/** Reviewed submissions leave "Your submissions" after this; rows are kept. */
const REVIEWED_VISIBLE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const emptyToNull = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/** Resolve known names and record which values still need review as additions. */
const getSubmissionValues = (
  kind: "categories" | "locations",
  selected: string[],
  suggestions: string[],
  allowed: string[],
  max: number,
) => {
  const values = resolveCatalogValues(kind, selected, allowed);
  const known = new Map(allowed.map((name) => [toFilterSlug(name), name]));
  const seen = new Set(values.map(toFilterSlug));
  const newValues: string[] = [];

  for (const suggestion of suggestions) {
    const name = suggestion.trim();
    const slug = toFilterSlug(name);
    if (!slug) {
      throw new ValidationError("Enter a name with letters or numbers.", [
        {
          code: "invalid_name",
          message: "Enter a name with letters or numbers.",
          path: kind,
        },
      ]);
    }
    if (seen.has(slug)) continue;
    const existing = known.get(slug);
    values.push(existing ?? name);
    if (!existing) newValues.push(name);
    seen.add(slug);
  }

  if (values.length < 1 || values.length > max) {
    const noun = kind === "categories" ? "category" : "city";
    const message =
      values.length === 0
        ? `Select or type at least one ${noun}.`
        : `Add up to ${max} ${kind === "categories" ? "categories" : "cities"}.`;
    throw new ValidationError(message, [
      {
        code: values.length === 0 ? "required" : "too_many",
        message,
        path: kind,
      },
    ]);
  }
  return { values, newValues };
};

export const createCompanySubmissionsUseCases = ({
  companySubmissionsRepository,
  companiesRepository,
  catalogService,
  rateLimitService,
}: {
  companySubmissionsRepository: CompanySubmissionsRepository;
  companiesRepository: CompaniesRepository;
  catalogService: CatalogService;
  rateLimitService: RateLimitService;
}): CompanySubmissionsUseCases => ({
  async submitCompanyUseCase(input, { submittedBy, rateLimitKey }) {
    // First, so probing for duplicates counts against the quota too.
    const limit = await rateLimitService.limitSubmission(rateLimitKey);
    if (limit && !limit.success) {
      throw new RateLimitedError(
        "Too many submissions. Please try again in an hour.",
      );
    }

    const websiteUrl = input.websiteUrl.trim();
    const websiteDomain = toCompanyDomain(websiteUrl);

    if (!websiteDomain) {
      throw new ValidationError("Invalid website.", [
        {
          code: "invalid_url",
          message: "Use the company's http(s) website address.",
          path: "websiteUrl",
        },
      ]);
    }

    const otherLocation = emptyToNull(input.otherLocation);

    const allowed = await catalogService.listAllowedValues();
    const categories = getSubmissionValues(
      "categories",
      input.categories,
      input.suggestedCategories ?? [],
      allowed.categories,
      MAX_COMPANY_CATEGORIES,
    );
    const locations = getSubmissionValues(
      "locations",
      input.locations,
      [
        ...(input.suggestedLocations ?? []),
        ...(otherLocation ? [otherLocation] : []),
      ],
      allowed.locations,
      MAX_COMPANY_LOCATIONS,
    );

    const listed = (await companiesRepository.listWebsites()).find(
      (company) =>
        company.archived_at === null &&
        toCompanyDomain(company.website_url) === websiteDomain,
    );

    if (listed) {
      throw new ConflictError(`${listed.name} is already listed.`, [
        {
          code: "already_listed",
          message: `/company/${listed.slug}`,
          path: "websiteUrl",
        },
      ]);
    }

    if (await companySubmissionsRepository.hasOpenForDomain(websiteDomain)) {
      throw new ConflictError(
        "This company was already submitted and is waiting for review.",
        [
          {
            code: "already_submitted",
            message: "A submission for this website is under review.",
            path: "websiteUrl",
          },
        ],
      );
    }

    // Signed-out submissions have no account to count: the hourly quota only.
    if (submittedBy) {
      const waiting = (
        await companySubmissionsRepository.listForUser(submittedBy)
      ).filter(
        ({ status, processed_at }) =>
          processed_at === null && status !== "rejected",
      );
      if (waiting.length >= MAX_WAITING_SUBMISSIONS) {
        throw new LimitReachedError(
          `You already have ${MAX_WAITING_SUBMISSIONS} companies waiting for review. Need to add more? Contact us.`,
        );
      }
    }

    const created = await companySubmissionsRepository.create({
      name: input.name.trim(),
      websiteUrl,
      websiteDomain,
      description: input.description.trim(),
      categories: categories.values,
      locations: locations.values,
      suggestedCategories: categories.newValues,
      suggestedLocations: locations.newValues,
      otherLocation: null,
      careersUrl: input.careersUrl?.trim() ?? "",
      githubUrl: input.githubUrl?.trim() ?? "",
      submitterEmail: emptyToNull(input.submitterEmail)?.toLowerCase() ?? null,
      submittedBy,
    });

    return { id: created.id, status: "pending", createdAt: created.createdAt };
  },

  async listUserSubmissionsUseCase(userId) {
    const since = Date.now() - REVIEWED_VISIBLE_DAYS * DAY_MS;
    const submissions = await companySubmissionsRepository.listForUser(userId);

    return submissions.filter(
      ({ processed_at }) =>
        processed_at === null || Date.parse(processed_at) >= since,
    );
  },
});
