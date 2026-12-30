import { hydrateCompaniesWithLogos } from "@tech-companies-portugal/core/server";
import {
  getListedCompaniesWithoutLogo,
  setMissingCompanyLogo,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";

/** Past this, Logo.dev is not going to have it: stop asking. */
const LOOKUP_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Asks Logo.dev again for recently added companies that have no logo, and
 * stores what it finds. `hydrateCompaniesWithLogos` spaces the tries: a
 * company it found nothing for is skipped for a week. Returns the slugs
 * that got a logo.
 */
export const findMissingLogos = async (
  now: Date = new Date(),
): Promise<string[]> => {
  const supabase = await createAdminClient();
  const since = new Date(now.getTime() - LOOKUP_DAYS * DAY_MS).toISOString();
  const companies = await getListedCompaniesWithoutLogo(supabase, since);
  if (companies.length === 0) return [];

  const hydrated = await hydrateCompaniesWithLogos(
    companies.map(({ id, slug, website_url }) => ({
      id,
      slug,
      websiteUrl: website_url,
      logoUrl: undefined as string | undefined,
    })),
  );

  const found: string[] = [];
  for (const { id, slug, logoUrl } of hydrated) {
    if (!logoUrl) continue;
    await setMissingCompanyLogo(supabase, { id, logoUrl });
    found.push(slug);
  }
  return found;
};
