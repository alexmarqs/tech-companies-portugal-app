import { describe, expect, it } from "vitest";
import {
  type CompanyRow,
  buildCompaniesCatalog,
  expireEndedPlacements,
  isNewCompany,
} from "./companies-catalog";

const row = (
  slug: string,
  overrides: Partial<CompanyRow> = {},
): CompanyRow => ({
  slug,
  name: slug.toUpperCase(),
  description: "",
  website_url: `https://${slug}.pt`,
  careers_url: "",
  github_url: "",
  instagram_url: "",
  facebook_url: "",
  categories: ["SaaS"],
  locations: ["Lisboa"],
  logo_url: null,
  cover_url: null,
  brand_color: null,
  is_featured: false,
  featured_until: null,
  updated_at: "2026-09-01T00:00:00+00:00",
  created_at: "2026-09-01T00:00:00+00:00",
  is_claimed: false,
  ...overrides,
});

const NOW = new Date("2026-11-09T09:00:00Z");

describe("isNewCompany", () => {
  it("marks companies created less than 6 days ago as new", () => {
    expect(isNewCompany("2026-11-04T09:00:01Z", NOW)).toBe(true);
    expect(isNewCompany("2026-11-03T09:00:00Z", NOW)).toBe(false);
    expect(isNewCompany(undefined, NOW)).toBe(false);
    expect(isNewCompany("not-a-date", NOW)).toBe(false);
  });
});

describe("buildCompaniesCatalogue", () => {
  it("marks companies with an owner as claimed", () => {
    const { companies } = buildCompaniesCatalog(
      [row("a", { is_claimed: true }), row("b")],
      NOW,
    );

    expect(companies.map((company) => company.isClaimed)).toEqual([
      true,
      false,
    ]);
  });

  it("maps createdAt and isNew from rows", () => {
    const { companies } = buildCompaniesCatalog(
      [
        row("a", { created_at: "2026-11-08T05:00:00Z" }),
        row("b", { created_at: "2026-09-26T12:00:00Z" }),
      ],
      NOW,
    );
    expect(companies.find((c) => c.slug === "a")).toMatchObject({
      createdAt: "2026-11-08T05:00:00Z",
      isNew: true,
    });
    expect(companies.find((c) => c.slug === "b")).toMatchObject({
      isNew: false,
    });
  });

  it("maps social links", () => {
    const { companies } = buildCompaniesCatalog([
      row("realtyboost", {
        instagram_url: "https://www.instagram.com/realtyboostai/",
        facebook_url: "https://www.facebook.com/profile.php?id=61554673853233",
      }),
    ]);

    expect(companies[0]).toMatchObject({
      instagramUrl: "https://www.instagram.com/realtyboostai/",
      facebookUrl: "https://www.facebook.com/profile.php?id=61554673853233",
    });
  });

  it("features paid placements only until they end", () => {
    const { companies } = buildCompaniesCatalog(
      [
        row("active", { featured_until: "2026-11-10T00:00:00Z" }),
        row("ended", { featured_until: "2026-11-09T08:59:59Z" }),
        row("aaa-plain"),
      ],
      NOW,
    );

    expect(
      companies.map(({ slug, isFeatured }) => ({ slug, isFeatured })),
    ).toEqual([
      { slug: "active", isFeatured: true },
      { slug: "aaa-plain", isFeatured: false },
      { slug: "ended", isFeatured: false },
    ]);
  });

  it("lists featured companies first, then by name", () => {
    const { companies } = buildCompaniesCatalog([
      row("beta"),
      row("zeta", { is_featured: true, logo_url: "https://logo.png" }),
      row("Alpha"),
    ]);

    expect(companies.map((company) => company.slug)).toEqual([
      "zeta",
      "Alpha",
      "beta",
    ]);
    expect(companies[0]).toMatchObject({
      websiteUrl: "https://zeta.pt",
      isFeatured: true,
      logoUrl: "https://logo.png",
    });
    expect(companies[1]?.logoUrl).toBeUndefined();
  });

  it("sorts categories and locations alphabetically", () => {
    const { availableCategories, availableLocations } = buildCompaniesCatalog([
      row("featured", { categories: ["Travel"], locations: ["Porto"] }),
      row("first", { categories: ["FinTech", "Automotive"] }),
      row("second", {
        categories: ["FinTech"],
        locations: ["Porto", "Faro"],
      }),
    ]);

    expect(availableCategories).toEqual(["Automotive", "FinTech", "Travel"]);
    expect(availableLocations).toEqual(["Faro", "Lisboa", "Porto"]);
  });

  it("uses the latest row update as the catalogue's last modified date", () => {
    const { updatedAtISODate } = buildCompaniesCatalog([
      row("a", { updated_at: "2026-09-01T00:00:00+00:00" }),
      row("b", { updated_at: "2026-09-20T10:30:00+00:00" }),
    ]);

    expect(updatedAtISODate).toBe("2026-09-20T10:30:00.000Z");
  });
});

describe("expireEndedPlacements", () => {
  const cached = buildCompaniesCatalog(
    [
      row("alpha"),
      row("paid", { featured_until: "2026-11-09T12:00:00Z" }),
      row("picked", {
        is_featured: true,
        featured_until: "2026-11-09T12:00:00Z",
      }),
      row("zulu", { featured_until: "2026-11-20T00:00:00Z" }),
    ],
    NOW,
  );
  const slugs = (catalog: typeof cached) =>
    catalog.companies.map((company) => company.slug);

  it("returns the cached catalogue untouched while nothing has ended", () => {
    expect(slugs(cached)).toEqual(["paid", "picked", "zulu", "alpha"]);
    expect(expireEndedPlacements(cached, NOW)).toBe(cached);
  });

  it("drops a paid placement the moment it ends, back into name order", () => {
    const later = expireEndedPlacements(
      cached,
      new Date("2026-11-09T12:00:00Z"),
    );

    expect(slugs(later)).toEqual(["picked", "zulu", "alpha", "paid"]);
    expect(
      later.companies.find((company) => company.slug === "paid")?.isFeatured,
    ).toBe(false);
  });

  it("keeps a hand-picked company featured whatever its paid end date", () => {
    const later = expireEndedPlacements(cached, new Date("2027-01-01"));

    expect(slugs(later)).toEqual(["picked", "alpha", "paid", "zulu"]);
  });
});
