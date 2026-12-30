import { describe, expect, it } from "vitest";
import type { UserCompanies } from "./api/users";
import {
  EMPTY_SUBMIT_COMPANY_FORM,
  getSubmissionClaim,
  getSubmissionStatus,
  normalizeUrlInput,
  toFieldErrors,
  toSubmitCompanyBody,
  validateSubmission,
} from "./company-submissions";

describe("normalizeUrlInput", () => {
  it("adds https:// when there is no scheme", () => {
    expect(normalizeUrlInput(" acme.pt ")).toBe("https://acme.pt");
  });

  it("keeps a URL with a scheme", () => {
    expect(normalizeUrlInput("http://acme.pt")).toBe("http://acme.pt");
  });

  it("keeps empty input empty", () => {
    expect(normalizeUrlInput("  ")).toBe("");
  });
});

describe("validateSubmission", () => {
  it("requires a category and a city", () => {
    expect(validateSubmission(EMPTY_SUBMIT_COMPANY_FORM)).toEqual({
      categories: expect.any(String),
      locations: expect.any(String),
    });
  });

  it("accepts typed entries as the only category and city", () => {
    expect(
      validateSubmission({
        ...EMPTY_SUBMIT_COMPANY_FORM,
        categories: ["Marine robotics"],
        locations: ["Tomar"],
      }),
    ).toEqual({});
  });
});

describe("toSubmitCompanyBody", () => {
  it("omits empty optional fields", () => {
    const body = toSubmitCompanyBody(
      {
        ...EMPTY_SUBMIT_COMPANY_FORM,
        name: " Acme ",
        websiteUrl: "acme.pt",
        description: " Payments ",
        categories: ["FinTech 💰"],
        locations: ["Lisboa"],
      },
      { categories: ["FinTech 💰"], locations: ["Lisboa"] },
    );

    expect(body).toEqual({
      name: "Acme",
      websiteUrl: "https://acme.pt",
      description: "Payments",
      categories: ["FinTech 💰"],
      locations: ["Lisboa"],
      homepage: "",
    });
    expect(body).not.toHaveProperty("submitterEmail");
  });

  it("sends filled optional fields, trimmed", () => {
    expect(
      toSubmitCompanyBody(
        {
          ...EMPTY_SUBMIT_COMPANY_FORM,
          categories: ["Marine robotics"],
          locations: ["Lisboa", "Tomar"],
          careersUrl: "acme.pt/jobs",
          githubUrl: "https://github.com/acme",
          submitterEmail: " me@acme.pt ",
          homepage: "bot",
        },
        { categories: ["FinTech"], locations: ["Lisboa"] },
      ),
    ).toMatchObject({
      categories: [],
      locations: ["Lisboa"],
      suggestedCategories: ["Marine robotics"],
      suggestedLocations: ["Tomar"],
      careersUrl: "https://acme.pt/jobs",
      githubUrl: "https://github.com/acme",
      submitterEmail: "me@acme.pt",
      homepage: "bot",
    });
  });
});

describe("toFieldErrors", () => {
  it("maps nested paths to their field, first message wins", () => {
    expect(
      toFieldErrors([
        { code: "x", message: "Unknown category", path: "categories.0" },
        { code: "x", message: "Second", path: "categories.1" },
        { code: "x", message: "Use an http(s) URL.", path: "websiteUrl" },
        { code: "x", message: "Whole body", path: "" },
      ]),
    ).toEqual({
      categories: "Unknown category",
      websiteUrl: "Use an http(s) URL.",
      form: "Whole body",
    });
  });
});

describe("getSubmissionStatus", () => {
  it("pending is under review", () => {
    expect(
      getSubmissionStatus({
        status: "pending",
        companySlug: null,
        processedAt: null,
      }),
    ).toEqual({ label: "Under review", tone: "pending", href: null });
  });

  it("approved but not processed goes live soon", () => {
    expect(
      getSubmissionStatus({
        status: "approved",
        companySlug: null,
        processedAt: null,
      }).label,
    ).toBe("Approved, live soon");
  });

  it("approved and processed links to the company", () => {
    expect(
      getSubmissionStatus({
        status: "approved",
        companySlug: "acme",
        processedAt: "2026-12-10T05:00:00.000Z",
      }),
    ).toEqual({ label: "Added", tone: "added", href: "/company/acme" });
  });

  it("rejected is not added", () => {
    expect(
      getSubmissionStatus({
        status: "rejected",
        companySlug: null,
        processedAt: "2026-12-10T05:00:00.000Z",
      }).label,
    ).toBe("Not added");
  });
});

describe("getSubmissionClaim", () => {
  const submission = { companySlug: "acme", companyClaimable: true };
  const company = { slug: "acme", name: "Acme", logoUrl: null };
  const none: UserCompanies = { memberships: [], claims: [] };

  it("offers the claim while nobody owns the company", () => {
    expect(getSubmissionClaim(submission, none)).toBe("claimable");
  });

  it("says when the user's claim is waiting", () => {
    expect(
      getSubmissionClaim(submission, {
        ...none,
        claims: [{ id: "1", status: "pending", createdAt: "", company }],
      }),
    ).toBe("pending");
  });

  it("offers nothing to the company's own team", () => {
    expect(
      getSubmissionClaim(submission, {
        ...none,
        memberships: [
          { role: "editor", joinedAt: "", memberCount: 1, company },
        ],
      }),
    ).toBeNull();
  });

  it("offers nothing when it has an owner or isn't listed", () => {
    expect(
      getSubmissionClaim({ ...submission, companyClaimable: false }, none),
    ).toBeNull();
    expect(
      getSubmissionClaim({ companySlug: null, companyClaimable: false }, none),
    ).toBeNull();
  });
});
