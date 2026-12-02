import { describe, expect, it } from "vitest";
import {
  APP_ICON,
  type DigestCompany,
  buildWeeklyDigestPushPayload,
  isoWeekKey,
} from "./digest-push";

const company = (name: string, extra: Partial<DigestCompany> = {}) => ({
  slug: name.toLowerCase(),
  name,
  categories: [],
  locations: [],
  ...extra,
});

describe("buildWeeklyDigestPushPayload", () => {
  it("builds a single-company payload", () => {
    expect(
      buildWeeklyDigestPushPayload([
        company("Acme", {
          categories: ["Fintech", "Other"],
          locations: ["Lisbon", "Porto"],
          logoUrl: "https://logo.example/acme.png",
        }),
      ]),
    ).toEqual({
      title: "Acme joined Tech Companies Portugal",
      body: "Fintech · Lisbon",
      url: "/company/acme",
      icon: "https://logo.example/acme.png",
    });
  });

  it("falls back to the app icon without a logo", () => {
    expect(
      buildWeeklyDigestPushPayload([
        company("Acme", { categories: ["Fintech"], locations: ["Lisbon"] }),
      ]).icon,
    ).toBe(APP_ICON);
  });

  it("uses only the parts that are present", () => {
    expect(
      buildWeeklyDigestPushPayload([company("Acme", { locations: ["Lisbon"] })])
        .body,
    ).toBe("Lisbon");
    expect(
      buildWeeklyDigestPushPayload([
        company("Acme", { categories: ["Fintech"] }),
      ]).body,
    ).toBe("Fintech");
  });

  it("uses a generic body with no category and no location", () => {
    expect(buildWeeklyDigestPushPayload([company("Acme")]).body).toBe(
      "New on Tech Companies Portugal",
    );
  });

  it("lists two and three companies", () => {
    const two = buildWeeklyDigestPushPayload([
      company("Acme"),
      company("Foobar"),
    ]);

    expect(two.title).toBe("2 new tech companies in Portugal");
    expect(two.body).toBe("Acme and Foobar");

    expect(
      buildWeeklyDigestPushPayload([
        company("Acme"),
        company("Foobar"),
        company("Lumen"),
      ]).body,
    ).toBe("Acme, Foobar and Lumen");
  });

  it("summarises four or more companies", () => {
    expect(
      buildWeeklyDigestPushPayload([
        company("Acme"),
        company("Foobar"),
        company("Lumen"),
        company("Zeta"),
      ]),
    ).toEqual({
      title: "4 new tech companies in Portugal",
      body: "Acme, Foobar, Lumen and 1 more",
      url: "/?sort=newest",
      icon: APP_ICON,
    });
  });
});

describe("isoWeekKey", () => {
  it("returns the ISO week", () => {
    expect(isoWeekKey(new Date("2026-11-09T09:00:00Z"))).toBe("2026-W46");
  });

  it("handles a 53-week year", () => {
    expect(isoWeekKey(new Date("2027-01-01T09:00:00Z"))).toBe("2026-W53");
  });

  it("uses the ISO week-numbering year", () => {
    expect(isoWeekKey(new Date("2025-12-29T09:00:00Z"))).toBe("2026-W01");
  });
});
