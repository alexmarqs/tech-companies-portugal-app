import type { Company } from "@tech-companies-portugal/core";
import { describe, expect, it } from "vitest";
import { searchCompanies } from "./search-companies";

const make = (name: string, overrides: Partial<Company> = {}) =>
  ({
    slug: name,
    name,
    description: "",
    categories: [],
    locations: [],
    ...overrides,
  }) as unknown as Company;

const names = (companies: Company[], query: string) =>
  searchCompanies(companies, query).map((company) => company.name);

describe("searchCompanies", () => {
  it("does not find a word in the middle of another one", () => {
    const companies = [
      make("Amadeus", { description: "A global travel company." }),
      make("Global Blue"),
      make("Loba"),
    ];

    expect(names(companies, "loba")).toEqual(["Loba"]);
  });

  it("puts the best name match first, above featured companies", () => {
    const companies = [
      make("Featured", { description: "Critical systems.", isFeatured: true }),
      make("The Critical Company"),
      make("Critical TechWorks"),
      make("Critical"),
    ];

    expect(names(companies, "critical")).toEqual([
      "Critical",
      "Critical TechWorks",
      "The Critical Company",
      "Featured",
    ]);
  });

  it("keeps the given order between equal matches", () => {
    const companies = [
      make("B", { description: "Payments", isFeatured: true }),
      make("A", { description: "Payments" }),
    ];

    expect(names(companies, "payments")).toEqual(["B", "A"]);
  });

  it("finds the parts of a name written together", () => {
    const companies = [make("Ecosystems"), make("OutSystems")];

    expect(names(companies, "systems")).toEqual(["OutSystems"]);
    expect(names(companies, "outsystems")).toEqual(["OutSystems"]);
  });

  it("looks inside names only when nothing else matches", () => {
    expect(names([make("Other"), make("epilot")], "pilot")).toEqual(["epilot"]);
  });

  it("searches categories and cities, in any word order", () => {
    const companies = [
      make("Bank", { categories: ["FinTech 💳"], locations: ["Lisboa"] }),
      make("Pay", { categories: ["FinTech 💳"], locations: ["Porto"] }),
    ];

    expect(names(companies, "fintech")).toEqual(["Bank", "Pay"]);
    expect(names(companies, "lisboa fintech")).toEqual(["Bank"]);
    expect(names(companies, "fintech braga")).toEqual([]);
  });

  it("ignores accents, case and extra spaces", () => {
    const companies = [make("Loba", { locations: ["Oliveira de Azeméis"] })];

    expect(names(companies, "  AZEMEIS ")).toEqual(["Loba"]);
    expect(names(companies, "azeméis   oliveira")).toEqual(["Loba"]);
  });

  it("handles names of technologies", () => {
    const companies = [
      make("A", { description: "We build ASP.NET and C++ tools." }),
      make("B", { description: "A network company." }),
    ];

    expect(names(companies, ".net")).toEqual(["A"]);
    expect(names(companies, "c++")).toEqual(["A"]);
  });

  it("returns everything when there is nothing to look for", () => {
    const companies = [make("B"), make("A")];

    expect(names(companies, "")).toEqual(["B", "A"]);
    expect(names(companies, " & ")).toEqual(["B", "A"]);
  });
});
