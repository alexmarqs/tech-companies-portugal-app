import type { CompanyRow } from "@tech-companies-portugal/db/queries";
import { toBrandColor } from "./brand-color";
import { NEW_COMPANY_DAYS } from "./constants";
import type { Company } from "./types";

export type { CompanyRow };

const compareText = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base" });

const DAY_MS = 24 * 60 * 60 * 1000;

/** True when `createdAt` is less than `NEW_COMPANY_DAYS` days before `now`. */
export const isNewCompany = (createdAt: string | undefined, now: Date) => {
  if (!createdAt) return false;
  const created = Date.parse(createdAt);
  if (Number.isNaN(created)) return false;
  return now.getTime() - created < NEW_COMPANY_DAYS * DAY_MS;
};

/**
 * Featured: hand-picked (`is_featured`, free) or inside a paid placement.
 */
export const isCompanyFeatured = (
  row: Pick<CompanyRow, "is_featured" | "featured_until">,
  now: Date,
) =>
  row.is_featured ||
  (row.featured_until !== null &&
    Date.parse(row.featured_until) > now.getTime());

/**
 * Maps listed company rows to the shape the site rendered when it parsed the
 * community README, so readers are unchanged. Display order is featured
 * first, then by name.
 */
export const buildCompaniesCatalog = (
  rows: CompanyRow[],
  now: Date = new Date(),
) => {
  const featured = (row: CompanyRow) => Number(isCompanyFeatured(row, now));
  const sortedRows = [...rows].sort(
    (a, b) => featured(b) - featured(a) || compareText(a.name, b.name),
  );

  const companies: Company[] = sortedRows.map((row) => ({
    slug: row.slug,
    name: row.name,
    description: row.description,
    websiteUrl: row.website_url,
    careersUrl: row.careers_url,
    githubUrl: row.github_url,
    instagramUrl: row.instagram_url,
    facebookUrl: row.facebook_url,
    categories: row.categories,
    locations: row.locations,
    isFeatured: isCompanyFeatured(row, now),
    featuredUntil:
      !row.is_featured && isCompanyFeatured(row, now)
        ? (row.featured_until ?? undefined)
        : undefined,
    logoUrl: row.logo_url ?? undefined,
    coverUrl: row.cover_url ?? undefined,
    brandColor: toBrandColor(row.brand_color),
    createdAt: row.created_at,
    isNew: isNewCompany(row.created_at, now),
    isClaimed: row.is_claimed,
  }));

  const availableCategories = Array.from(
    new Set(rows.flatMap((row) => row.categories)),
  ).sort(compareText);

  const availableLocations = Array.from(
    new Set(rows.flatMap((row) => row.locations)),
  ).sort(compareText);

  const latestUpdate = rows.reduce<string | undefined>(
    (latest, row) =>
      !latest || Date.parse(row.updated_at) > Date.parse(latest)
        ? row.updated_at
        : latest,
    undefined,
  );

  return {
    companies,
    availableCategories,
    availableLocations,
    updatedAtISODate: latestUpdate
      ? new Date(latestUpdate).toISOString()
      : undefined,
  };
};

type CompaniesCatalog = ReturnType<typeof buildCompaniesCatalog>;

/**
 * A catalogue is cached for up to a day, with "featured" decided when it was
 * built. This drops the paid placements that have ended since, and puts
 * those companies back in name order, so a placement ends on time and not
 * with the cache. Returns the same object when nothing has ended.
 */
export const expireEndedPlacements = (
  catalog: CompaniesCatalog,
  now: Date = new Date(),
): CompaniesCatalog => {
  const hasEnded = (company: Company) =>
    company.featuredUntil !== undefined &&
    Date.parse(company.featuredUntil) <= now.getTime();

  if (!catalog.companies.some(hasEnded)) return catalog;

  const companies = catalog.companies
    .map((company) =>
      hasEnded(company)
        ? { ...company, isFeatured: false, featuredUntil: undefined }
        : company,
    )
    .sort(
      (a, b) =>
        Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) ||
        compareText(a.name, b.name),
    );

  return { ...catalog, companies };
};
