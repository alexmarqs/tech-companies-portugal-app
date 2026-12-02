import type { CompanyRow } from "@tech-companies-portugal/db/queries";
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
 * Maps listed company rows to the shape the site rendered when it parsed the
 * README directly, so readers are unchanged. Display order is featured
 * first, then by name.
 */
export const buildCompaniesCatalog = (
  rows: CompanyRow[],
  now: Date = new Date(),
) => {
  const sortedRows = [...rows].sort(
    (a, b) =>
      Number(b.is_featured) - Number(a.is_featured) ||
      compareText(a.name, b.name),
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
    isFeatured: row.is_featured,
    logoUrl: row.logo_url ?? undefined,
    createdAt: row.created_at,
    isNew: isNewCompany(row.created_at, now),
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
