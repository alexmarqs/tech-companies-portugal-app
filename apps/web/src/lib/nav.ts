import {
  type Company,
  getCategoryList,
  normalizeText,
} from "@tech-companies-portugal/core";
import { cityBrowseItems } from "./browse";

export type NavBrowseLink = { label: string; href: string; count: number };

export type NavBrowse = {
  cities: NavBrowseLink[];
  categories: NavBrowseLink[];
  total: number;
};

const MAX_CATEGORIES = 6;

/**
 * What the Companies menu lists: the top cities (the same ones as the home
 * page) and the categories with the most companies, each with its count.
 * Worked out from the catalogue so the menu follows the data.
 */
export const navBrowse = (companies: Company[]): NavBrowse => {
  const counts = new Map<string, number>();

  for (const company of companies) {
    for (const category of getCategoryList(company.categories)) {
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
  }

  const categories = [...counts]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "en"))
    .slice(0, MAX_CATEGORIES)
    .map(([category, count]) => ({
      label: normalizeText(category),
      href: `/category/${encodeURIComponent(category)}`,
      count,
    }));

  const cities = cityBrowseItems(companies).map(({ name, href, count }) => ({
    label: name,
    href,
    count,
  }));

  return { cities, categories, total: companies.length };
};

export type NavItem = { label: string; description: string; href: string };

/** Everything a company can do here. */
export const FOR_COMPANIES_ITEMS: NavItem[] = [
  {
    label: "Get featured",
    description: "Show your company at the top of the directory.",
    href: "/get-featured",
  },
  {
    label: "Claim your company",
    description: "Find your page, edit the listing and get a Verified badge.",
    href: "/#directory",
  },
  {
    label: "Submit a company",
    description: "Add a tech company in Portugal that is missing.",
    href: "/submit",
  },
  {
    label: "Write for the blog",
    description: "Pitch an article about building or hiring in Portugal.",
    href: "/blog",
  },
];

export const DEVELOPER_ITEMS: NavItem[] = [
  {
    label: "Integrations",
    description: "Use the directory in your own app. AI assistants soon.",
    href: "/integrations",
  },
  {
    label: "REST API",
    description: "Read, submit and edit companies from your own code.",
    href: "/integrations/api",
  },
  {
    label: "API reference",
    description: "Every endpoint, with examples you can run.",
    href: "/api-reference",
  },
];
