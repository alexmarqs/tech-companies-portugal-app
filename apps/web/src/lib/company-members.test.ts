import { describe, expect, it } from "vitest";
import {
  type ListingFormValues,
  formatInvitationExpiry,
  getLeaveCompanyCopy,
  getListingChanges,
  getWebsiteError,
} from "./company-members";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-10T12:00:00.000Z");

describe("formatInvitationExpiry", () => {
  it("counts whole days left", () => {
    expect(
      formatInvitationExpiry(new Date(NOW + 5 * DAY_MS).toISOString(), NOW),
    ).toBe("Expires in 5 days");
  });

  it("says within a day for the last day", () => {
    expect(
      formatInvitationExpiry(new Date(NOW + 60 * 60 * 1000).toISOString(), NOW),
    ).toBe("Expires within a day");
  });

  it("says expired once past", () => {
    expect(formatInvitationExpiry(new Date(NOW - 1).toISOString(), NOW)).toBe(
      "Expired",
    );
  });
});

describe("getWebsiteError", () => {
  it("accepts another address on the same domain", () => {
    expect(getWebsiteError("http://acme.pt", "https://www.acme.pt/en")).toBe(
      null,
    );
    expect(getWebsiteError("https://acme.pt", "acme.pt/pt")).toBe(null);
  });

  it("refuses another domain, a subdomain and a blank value", () => {
    expect(getWebsiteError("https://acme.pt", "https://other.pt")).toMatch(
      "acme.pt",
    );
    expect(getWebsiteError("https://acme.pt", "https://jobs.acme.pt")).toMatch(
      "acme.pt",
    );
    expect(getWebsiteError("https://acme.pt", " ")).toBe(
      "Enter the company's website.",
    );
  });
});

describe("getListingChanges", () => {
  const initial: ListingFormValues = {
    description: "Payments",
    websiteUrl: "https://acme.pt",
    careersUrl: "https://acme.pt/jobs",
    githubUrl: "",
    instagramUrl: "",
    facebookUrl: "",
    categories: ["FinTech", "SaaS"],
    locations: ["Lisboa"],
  };

  it("is empty when nothing changed (order and whitespace ignored)", () => {
    expect(
      getListingChanges(initial, {
        ...initial,
        description: " Payments ",
        categories: ["SaaS", "FinTech"],
      }),
    ).toEqual({});
  });

  it("returns only changed fields, URLs normalized and clearable", () => {
    expect(
      getListingChanges(initial, {
        ...initial,
        careersUrl: "",
        githubUrl: "github.com/acme",
        locations: ["Lisboa", "Porto"],
      }),
    ).toEqual({
      careersUrl: "",
      githubUrl: "https://github.com/acme",
      locations: ["Lisboa", "Porto"],
    });
  });
});

describe("getLeaveCompanyCopy", () => {
  it("warns the owner that the company becomes unclaimed", () => {
    const copy = getLeaveCompanyCopy({
      role: "owner",
      companyName: "Acme",
      hasEditors: true,
    });

    expect(copy.description).toContain("every member and pending invitation");
    expect(copy.description).toContain("make one of the editors the owner");
  });

  it("skips the hand-over hint when there are no editors", () => {
    expect(
      getLeaveCompanyCopy({
        role: "owner",
        companyName: "Acme",
        hasEditors: false,
      }).description,
    ).not.toContain("editors the owner");
  });

  it("keeps it short for editors", () => {
    expect(
      getLeaveCompanyCopy({
        role: "editor",
        companyName: "Acme",
        hasEditors: false,
      }).title,
    ).toBe("Leave Acme?");
  });
});
