import { describe, expect, it } from "vitest";
import {
  categoryLocationHeadingParts,
  categoryLocationPageDescription,
  categoryLocationPageTitle,
  categoryLocationPath,
  filterByCategoryLocation,
  getCategoryLocations,
} from "./category-locations";

const company = (categories: string[], locations: string[]) => ({
  categories,
  locations,
});

describe("getCategoryLocations", () => {
  it("keeps pairs with at least three companies, biggest first", () => {
    const companies = [
      company(["FinTech 💰"], ["Lisboa", "Porto"]),
      company(["FinTech 💰"], ["Lisboa", "Porto"]),
      company(["FinTech 💰", "Gaming 🎮"], ["Lisboa"]),
      company(["FinTech 💰"], ["Lisboa"]),
      company(["Gaming 🎮"], ["Lisboa", "Remote"]),
      company(["Gaming 🎮"], ["Remote"]),
    ];

    expect(getCategoryLocations(companies)).toEqual([
      { category: "FinTech 💰", location: "Lisboa", count: 4 },
    ]);
  });

  it("pairs a category with Remote like any city", () => {
    const companies = Array.from({ length: 3 }, () =>
      company(["Gaming 🎮"], ["Remote"]),
    );

    expect(getCategoryLocations(companies)).toEqual([
      { category: "Gaming 🎮", location: "Remote", count: 3 },
    ]);
  });
});

describe("category-location copy", () => {
  it("does not stutter on categories that already say tech", () => {
    expect(categoryLocationPageTitle("FinTech 💰", "Porto")).toBe(
      "FinTech Companies in Porto, Portugal",
    );
    expect(categoryLocationHeadingParts("Gaming 🎮", "Braga")).toEqual({
      lead: "",
      name: "Gaming",
      trail: "Tech Companies in Braga",
    });
  });

  it("never says in Remote", () => {
    expect(categoryLocationPageTitle("FinTech 💰", "Remote")).toBe(
      "Remote FinTech Companies in Portugal",
    );
    expect(categoryLocationHeadingParts("Gaming 🎮", "Remote")).toEqual({
      lead: "Remote",
      name: "Gaming",
      trail: "Tech Companies",
    });
    expect(categoryLocationPageDescription("FinTech 💰", "Remote", 22)).toBe(
      "22 FinTech tech companies that work remotely from Portugal: startups, scaleups and global teams, with links to their careers pages.",
    );
  });

  it("encodes both parts of the path", () => {
    expect(categoryLocationPath("FinTech 💰", "Viana do Castelo")).toBe(
      "/location/Viana%20do%20Castelo/FinTech%20%F0%9F%92%B0",
    );
  });

  it("filters on both", () => {
    const companies = [
      company(["FinTech 💰"], ["Porto"]),
      company(["FinTech 💰"], ["Lisboa"]),
      company(["Gaming 🎮"], ["Porto"]),
    ];

    expect(
      filterByCategoryLocation(companies, "FinTech 💰", "Porto"),
    ).toHaveLength(1);
  });
});
