import type { Company } from "@tech-companies-portugal/core";
import { describe, expect, it } from "vitest";
import { navBrowse } from "./nav";

const company = (
  slug: string,
  categories: string[],
  locations: string[],
): Company =>
  ({ slug, name: slug, categories, locations }) as unknown as Company;

describe("navBrowse", () => {
  const companies = [
    company("a", ["FinTech 💰"], ["Lisboa"]),
    company("b", ["FinTech 💰", "Security 🔒"], ["Lisboa", "Porto"]),
    company("c", ["Security 🔒"], ["Porto"]),
    company("d", ["FinTech 💰"], ["Faro"]),
  ];

  it("lists categories by how many companies they have, without the emoji", () => {
    const { categories } = navBrowse(companies);

    expect(categories).toEqual([
      {
        label: "FinTech",
        href: `/category/${encodeURIComponent("FinTech 💰")}`,
        count: 3,
      },
      {
        label: "Security",
        href: `/category/${encodeURIComponent("Security 🔒")}`,
        count: 2,
      },
    ]);
  });

  it("lists only the top cities that have companies", () => {
    const { cities, total } = navBrowse(companies);

    expect(cities.map(({ label, count }) => [label, count])).toEqual([
      ["Lisboa", 2],
      ["Porto", 2],
    ]);
    expect(total).toBe(4);
  });

  it("shows at most six categories", () => {
    const many = Array.from({ length: 9 }, (_, index) =>
      company(`c${index}`, [`Category ${index}`], ["Lisboa"]),
    );

    expect(navBrowse(many).categories).toHaveLength(6);
  });
});
