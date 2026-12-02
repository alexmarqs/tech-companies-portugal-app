import type { Company } from "@tech-companies-portugal/core";
import { describe, expect, it } from "vitest";
import { sortCompanies } from "./sort-companies";

const make = (slug: string, createdAt?: string) =>
  ({ slug, name: slug, createdAt }) as Company;

const slugs = (companies: Company[]) => companies.map((c) => c.slug);

describe("sortCompanies", () => {
  const a = make("a", "2026-01-01T00:00:00.000Z");
  const b = make("b", "2026-03-01T00:00:00.000Z");
  const c = make("c", "2026-02-01T00:00:00.000Z");

  it('"default" returns the same order', () => {
    expect(slugs(sortCompanies([a, b, c], "default"))).toEqual(["a", "b", "c"]);
  });

  it('"newest" orders by createdAt desc', () => {
    expect(slugs(sortCompanies([a, b, c], "newest"))).toEqual(["b", "c", "a"]);
  });

  it("ties keep input order", () => {
    const x = make("x", "2026-05-01T00:00:00.000Z");
    const y = make("y", "2026-05-01T00:00:00.000Z");
    expect(slugs(sortCompanies([x, y], "newest"))).toEqual(["x", "y"]);
    expect(slugs(sortCompanies([y, x], "newest"))).toEqual(["y", "x"]);
  });

  it("missing createdAt sorts last", () => {
    const none = make("none");
    expect(slugs(sortCompanies([none, a, b], "newest"))).toEqual([
      "b",
      "a",
      "none",
    ]);
  });

  it('"newest" keeps featured companies on top', () => {
    const featured = {
      ...make("featured", "2025-01-01T00:00:00.000Z"),
      isFeatured: true,
    } as Company;
    expect(slugs(sortCompanies([a, b, featured, c], "newest"))).toEqual([
      "featured",
      "b",
      "c",
      "a",
    ]);
  });

  it("does not mutate the input", () => {
    const input = [a, b, c];
    sortCompanies(input, "newest");
    expect(slugs(input)).toEqual(["a", "b", "c"]);
  });
});
