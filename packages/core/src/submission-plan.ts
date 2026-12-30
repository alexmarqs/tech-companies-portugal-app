import { toCompanyDomain } from "./company-domain";
import { toCompanySlug } from "./company-slug";

/** What the plan needs to know about each `companies` row. */
export type ExistingCompanySite = {
  id: string;
  slug: string;
  website_url: string;
  archived_at: string | null;
};

/**
 * - `duplicate`: a listed company already has this website domain; the
 *   submission is turned down (the submitter is told it is listed).
 * - `restore`: an archived company has it; bring that row back.
 * - `insert`: a new row with a slug no other row (archived or not) uses.
 */
export type SubmissionPlacement =
  | { kind: "duplicate"; slug: string }
  | { kind: "restore"; id: string; slug: string }
  | { kind: "insert"; slug: string };

/** `acme`, then `acme-2`, `acme-3`… skipping slugs already taken. */
export const toAvailableSlug = (name: string, takenSlugs: Set<string>) => {
  const base = toCompanySlug(name) || "company";
  if (!takenSlugs.has(base)) return base;

  let suffix = 2;
  while (takenSlugs.has(`${base}-${suffix}`)) suffix++;
  return `${base}-${suffix}`;
};

/**
 * Where an approved submission goes. Matches on website domain, so a
 * company is never listed twice.
 */
export const planSubmissionPlacement = (
  submission: { name: string; website_domain: string },
  companies: ExistingCompanySite[],
): SubmissionPlacement => {
  const sameDomain = companies.filter(
    (company) =>
      toCompanyDomain(company.website_url) === submission.website_domain,
  );

  const listed = sameDomain.find((company) => company.archived_at === null);
  if (listed) return { kind: "duplicate", slug: listed.slug };

  const archived = sameDomain[0];
  if (archived) {
    return { kind: "restore", id: archived.id, slug: archived.slug };
  }

  return {
    kind: "insert",
    slug: toAvailableSlug(
      submission.name,
      new Set(companies.map((company) => company.slug)),
    ),
  };
};
