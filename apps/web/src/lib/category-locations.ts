import { normalizeText } from "@tech-companies-portugal/core";
import { isRemoteLocation, presenceIn } from "./locations";
import type { HeadingParts } from "./types";

/**
 * A category-in-a-city page needs this many companies to be worth a search
 * result; thinner pairs get no page (404) and no sitemap entry.
 */
export const MIN_COMPANIES_PER_CATEGORY_LOCATION = 3;

export type CategoryLocation = {
  category: string;
  location: string;
  count: number;
};

type Listed = { categories: string[] | string; locations: string[] };

const categoriesOf = ({ categories }: Listed) =>
  Array.isArray(categories) ? categories : [categories];

/** Every category-in-a-city pair with enough companies, biggest first. */
export const getCategoryLocations = (
  companies: Listed[],
): CategoryLocation[] => {
  const counts = new Map<string, CategoryLocation>();

  for (const company of companies) {
    for (const location of company.locations) {
      for (const category of categoriesOf(company)) {
        const key = `${location}\u0000${category}`;
        const entry = counts.get(key) ?? { category, location, count: 0 };
        entry.count += 1;
        counts.set(key, entry);
      }
    }
  }

  return [...counts.values()]
    .filter(({ count }) => count >= MIN_COMPANIES_PER_CATEGORY_LOCATION)
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.location.localeCompare(b.location) ||
        a.category.localeCompare(b.category),
    );
};

export const filterByCategoryLocation = <T extends Listed>(
  companies: T[],
  category: string,
  location: string,
) =>
  companies.filter(
    (company) =>
      categoriesOf(company).includes(category) &&
      company.locations.includes(location),
  );

export const categoryLocationPath = (category: string, location: string) =>
  `/location/${encodeURIComponent(location)}/${encodeURIComponent(category)}`;

const tail = (name: string) =>
  /tech/i.test(name) ? "Companies" : "Tech Companies";

/** "FinTech Companies in Porto" or "Remote FinTech Companies", tinted. */
export const categoryLocationHeadingParts = (
  category: string,
  location: string,
): HeadingParts => {
  const name = normalizeText(category);
  return isRemoteLocation(location)
    ? { lead: "Remote", name, trail: tail(name) }
    : { lead: "", name, trail: `${tail(name)} in ${location}` };
};

export const categoryLocationPageTitle = (
  category: string,
  location: string,
) => {
  const name = normalizeText(category);
  return isRemoteLocation(location)
    ? `Remote ${name} ${tail(name)} in Portugal`
    : `${name} ${tail(name)} in ${location}, Portugal`;
};

export const categoryLocationPageDescription = (
  category: string,
  location: string,
  count: number,
) =>
  `${count} ${normalizeText(category)} tech companies ${presenceIn(location, `${location}, Portugal`)}: startups, scaleups and global teams, with links to their careers pages.`;
