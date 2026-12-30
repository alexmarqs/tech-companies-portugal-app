import { describe, expect, it } from "vitest";
import {
  formatFeaturedDate,
  formatFeaturedPrice,
  getFeaturedSavings,
} from "./featured";

describe("formatFeaturedPrice", () => {
  it("drops cents on whole amounts", () => {
    expect(formatFeaturedPrice({ amount: 4900, currency: "eur" })).toBe("€49");
  });

  it("keeps cents otherwise", () => {
    expect(formatFeaturedPrice({ amount: 4950, currency: "usd" })).toBe(
      "US$49.50",
    );
  });
});

describe("formatFeaturedDate", () => {
  it("reads as day, short month, year", () => {
    expect(formatFeaturedDate("2027-01-17T10:00:00.000Z")).toBe("17 Jan 2027");
  });
});

describe("getFeaturedSavings", () => {
  const offer = { amount: 4900, currency: "eur", days: 30 } as const;
  const extendedOffer = { amount: 12495, currency: "eur", days: 90 } as const;

  it("compares the two current Featured prices", () => {
    expect(getFeaturedSavings({ offer, extendedOffer })).toBe(15);
  });

  it("only compares prices in the same currency", () => {
    expect(
      getFeaturedSavings({
        offer,
        extendedOffer: { ...extendedOffer, currency: "usd" },
      }),
    ).toBe(0);
  });
});
