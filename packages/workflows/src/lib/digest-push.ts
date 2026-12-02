export const APP_ICON = "/assets/images/logo-192.png";

export type DigestCompany = {
  slug: string;
  name: string;
  categories: string[];
  locations: string[];
  logoUrl?: string;
};

export type DigestPushPayload = {
  title: string;
  body: string;
  url: string;
  icon: string;
};

const SINGLE_COMPANY_FALLBACK_BODY = "New on Tech Companies Portugal";

function joinNames(names: string[]): string {
  if (names.length > 3) {
    return `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
  }

  const last = names.at(-1) ?? "";

  return names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${last}`
    : last;
}

/**
 * The notification shown for the weekly digest: a company-specific one for a
 * single new company, a summary linking to the newest-first list otherwise.
 * `companies` must not be empty.
 */
export function buildWeeklyDigestPushPayload(
  companies: DigestCompany[],
): DigestPushPayload {
  const [company] = companies;

  if (company && companies.length === 1) {
    const body = [company.categories[0], company.locations[0]]
      .filter(Boolean)
      .join(" · ");

    return {
      title: `${company.name} joined Tech Companies Portugal`,
      body: body || SINGLE_COMPANY_FALLBACK_BODY,
      url: `/company/${company.slug}`,
      icon: company.logoUrl ?? APP_ICON,
    };
  }

  return {
    title: `${companies.length} new tech companies in Portugal`,
    body: joinNames(companies.map((company) => company.name)),
    url: "/?sort=newest",
    icon: APP_ICON,
  };
}

/** ISO-8601 week key (`YYYY-Www`), using the week-numbering year, in UTC. */
export function isoWeekKey(date: Date): string {
  const day = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );

  // Shift to the Thursday of this week: its year is the ISO year.
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));

  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7);

  return `${day.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
