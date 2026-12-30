import "server-only";

import { uploadCompanyLogoFile } from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import type { Company } from "../types";
import {
  COMPANY_LOGOS_MAP_KEY,
  type LogoMap,
  companyLogosCache,
} from "./cache/company-logos-cache";

const LOGOS_SECRET_KEY = process.env.LOGOS_SERVER_SECRET_KEY;
const LOGOS_PUBLISHABLE_KEY = process.env.LOGOS_PUBLISHABLE_KEY;
const CONCURRENCY = 15;
const FAILURE_RETRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

type LogoDevSearchResult = {
  name: string;
  domain: string;
  logo_url: string;
};

const KNOWN_TWO_PART_TLDS = ["co.uk", "com.pt", "com.br", "co.jp", "com.au"];

function extractDomain(url: string): string | null {
  try {
    let hostname = new URL(url).hostname;
    // Strip www, www2, www3, etc.
    hostname = hostname.replace(/^www\d*\./, "");
    // Extract main domain (skip subdomains like bold.devoteam.com → devoteam.com)
    const parts = hostname.split(".");
    if (parts.length <= 2) return hostname;
    const lastTwo = parts.slice(-2).join(".");
    if (KNOWN_TWO_PART_TLDS.includes(lastTwo)) {
      return parts.slice(-3).join(".");
    }
    return lastTwo;
  } catch {
    return null;
  }
}

async function fetchLogoViaSearch(domain: string): Promise<Buffer | null> {
  const response = await fetch(
    `https://api.logo.dev/search?q=${encodeURIComponent(domain)}`,
    {
      headers: {
        Authorization: `Bearer ${LOGOS_SECRET_KEY}`,
      },
    },
  );

  if (!response.ok) return null;

  const results: LogoDevSearchResult[] = await response.json();
  const firstResult = results[0];
  if (!firstResult?.logo_url) return null;

  const imageResponse = await fetch(firstResult.logo_url);
  if (!imageResponse.ok) return null;

  const arrayBuffer = await imageResponse.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function fetchLogoDirectly(domain: string): Promise<Buffer | null> {
  // Without `fallback=404`, logo.dev answers an unknown domain with a
  // generated letter placeholder: `202` while it fetches the real logo, then
  // `200` if it finds none. With it, those cases are `404`, so only a real
  // logo comes back as `200`.
  const imageResponse = await fetch(
    `https://img.logo.dev/${encodeURIComponent(domain)}?token=${LOGOS_PUBLISHABLE_KEY}&format=png&fallback=404`,
  );

  if (imageResponse.status !== 200) return null;

  const arrayBuffer = await imageResponse.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function fetchLogoFromLogoDev(
  companyWebsiteUrl: string,
): Promise<Buffer | null> {
  if (!LOGOS_SECRET_KEY && !LOGOS_PUBLISHABLE_KEY) return null;

  const domain = extractDomain(companyWebsiteUrl);
  if (!domain) return null;

  return (
    (await fetchLogoDirectly(domain)) ?? (await fetchLogoViaSearch(domain))
  );
}

async function uploadToStorage(
  slug: string,
  imageBuffer: Buffer,
): Promise<string | null> {
  try {
    const url = await uploadCompanyLogoFile(
      await createAdminClient(),
      slug,
      imageBuffer,
    );
    // The file is cached for a year, so a new upload needs a new URL.
    return `${url}?v=${Date.now()}`;
  } catch (error) {
    console.error(`Failed to upload logo for ${slug}:`, error);
    return null;
  }
}

/** What a logo lookup needs, and fills in. */
type CompanyWithLogo = Pick<Company, "slug" | "websiteUrl" | "logoUrl">;

async function fetchAndUploadLogo(
  company: CompanyWithLogo,
): Promise<string | null> {
  const imageBuffer = await fetchLogoFromLogoDev(company.websiteUrl);
  if (!imageBuffer) return null;
  return uploadToStorage(company.slug, imageBuffer);
}

async function processInBatches<T, R>(
  items: T[],
  fn: (item: T) => Promise<R | null>,
  concurrency: number,
): Promise<(R | null)[]> {
  const results: (R | null)[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const batchResults = await Promise.allSettled(batch.map(fn));
    for (const result of batchResults) {
      results.push(result.status === "fulfilled" ? result.value : null);
    }
  }
  return results;
}

/**
 * Adds each company's logo, from the shared map or Logo.dev. A company
 * Logo.dev had nothing for is asked about again after `FAILURE_RETRY_MS`.
 */
export async function hydrateCompaniesWithLogos<T extends CompanyWithLogo>(
  companies: T[],
): Promise<T[]> {
  let logoMap: LogoMap = {};
  try {
    logoMap = (await companyLogosCache.get(COMPANY_LOGOS_MAP_KEY)) ?? {};
  } catch {
    // Redis unavailable, continue without cache
  }

  const missingCompanies = companies.filter((company) => {
    const entry = logoMap[company.slug];
    if (!entry) return true;
    if (entry.url) return false;
    return !entry.failedAt || Date.now() - entry.failedAt > FAILURE_RETRY_MS;
  });

  if (missingCompanies.length > 0) {
    // Fetch logos in batches to avoid overwhelming the API
    const fetchedUrls = await processInBatches(
      missingCompanies,
      fetchAndUploadLogo,
      CONCURRENCY,
    );

    // Update the logo map with the fetched URLs
    missingCompanies.forEach((company, index) => {
      const url = fetchedUrls[index];
      if (url) {
        logoMap[company.slug] = { url };
      } else if (!logoMap[company.slug]?.url) {
        logoMap[company.slug] = { url: null, failedAt: Date.now() };
      }
    });

    try {
      await companyLogosCache.set(COMPANY_LOGOS_MAP_KEY, logoMap);
    } catch {
      // Redis unavailable
    }
  }

  return companies.map((company) => ({
    ...company,
    logoUrl: logoMap[company.slug]?.url ?? undefined,
  }));
}
