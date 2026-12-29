import { hashApiKey } from "@tech-companies-portugal/security";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";

// Route-level checks for the endpoints that create submissions: who may call
// them and what reaches the database. Use-case rules have their own tests.

const USER_ID = "22222222-2222-4222-8222-222222222222";
const KEY_ID = "11111111-1111-4111-8111-111111111111";
const TEST_API_KEY = `tcp_live_${"k".repeat(43)}`;
const ORIGIN = "https://techcompaniesportugal.fyi";

const session = vi.hoisted(() => ({ userId: null as string | null }));
const db = vi.hoisted(() => ({
  insertCompanySubmission: vi.fn(),
  hasUnprocessedSubmissionForDomain: vi.fn(),
  getCompanySubmissionsByUser: vi.fn(),
  getAllCompanyWebsites: vi.fn(),
  getListedCompanyBySlug: vi.fn(),
  getCompanyMemberRole: vi.fn(),
  updateCompanyListing: vi.fn(),
}));

vi.mock("@tech-companies-portugal/core/server", () => ({
  getParsedCompaniesData: async () => ({
    companies: [],
    availableCategories: ["FinTech 💳"],
    availableLocations: ["Lisboa"],
    updatedAtISODate: "",
  }),
}));

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

vi.mock("@tech-companies-portugal/db/server", () => ({
  createAdminClient: async () => ({}),
  createClient: async () => ({
    auth: {
      getClaims: async () => ({
        data: session.userId ? { claims: { sub: session.userId } } : null,
        error: null,
      }),
    },
  }),
}));

vi.mock("@tech-companies-portugal/db/queries", () => ({
  getActiveApiKeyByHash: async (_client: unknown, keyHash: string) =>
    keyHash === hashApiKey(TEST_API_KEY)
      ? {
          id: KEY_ID,
          user_id: USER_ID,
          key_prefix: "tcp_live_test",
          permission: "read",
          rate_limit_per_minute: 60,
          expires_at: null,
        }
      : null,
  markApiKeyUsed: async () => {},
  ...db,
}));

const submission = {
  name: "Acme",
  websiteUrl: "https://acme.pt",
  description: "Payments.",
  categories: ["fintech"],
  locations: ["lisboa"],
};

const post = (url: string, body: unknown, headers: HeadersInit = {}) =>
  app.request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("company submission routes", () => {
  beforeEach(() => {
    session.userId = null;
    vi.clearAllMocks();
    db.getAllCompanyWebsites.mockResolvedValue([]);
    db.hasUnprocessedSubmissionForDomain.mockResolvedValue(false);
    db.getCompanySubmissionsByUser.mockResolvedValue([]);
    db.insertCompanySubmission.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      created_at: "2026-12-17T00:00:00.000Z",
    });
  });

  describe("internal", () => {
    const submit = (body: unknown) =>
      post(`${ORIGIN}/api/internal/submissions`, body, { Origin: ORIGIN });

    it("accepts a signed-out visitor's submission", async () => {
      const response = await submit(submission);

      expect(response.status).toBe(201);
      expect(await response.json()).toMatchObject({ status: "pending" });
      expect(db.insertCompanySubmission).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          name: "Acme",
          website_domain: "acme.pt",
          categories: ["FinTech 💳"],
          submitted_by: null,
        }),
      );
    });

    it("records the signed-in submitter", async () => {
      session.userId = USER_ID;

      expect((await submit(submission)).status).toBe(201);
      expect(db.insertCompanySubmission).toHaveBeenCalledWith(
        {},
        expect.objectContaining({ submitted_by: USER_ID }),
      );
    });

    it("answers a filled honeypot like a success and stores nothing", async () => {
      const response = await submit({ ...submission, homepage: "spam" });

      expect(response.status).toBe(201);
      expect(db.insertCompanySubmission).not.toHaveBeenCalled();
    });

    it("rejects an unknown category with a field path", async () => {
      const response = await submit({ ...submission, categories: ["x"] });

      expect(response.status).toBe(400);
      expect((await response.json()).error.details).toEqual([
        expect.objectContaining({ path: "categories.0" }),
      ]);
    });

    it("rejects a GitHub link that is not on github.com", async () => {
      const response = await submit({
        ...submission,
        githubUrl: "https://gitlab.com/acme",
      });

      expect(response.status).toBe(400);
    });

    it("still requires a session for everything else", async () => {
      const responses = await Promise.all([
        app.request(`${ORIGIN}/api/internal/me/submissions`),
        app.request(`${ORIGIN}/api/internal/submissions`),
        post(
          `${ORIGIN}/api/internal/companies/acme/claim`,
          {},
          { Origin: ORIGIN },
        ),
      ]);

      // GET /submissions has no route, but must not be reachable signed out.
      expect(responses.map((response) => response.status)).toEqual([
        401, 401, 401,
      ]);
    });

    it("lists the user's submissions, saying which can be claimed", async () => {
      session.userId = USER_ID;
      db.getCompanySubmissionsByUser.mockResolvedValue([
        {
          id: "s1",
          name: "Acme",
          website_url: "https://acme.pt",
          status: "approved",
          processed_at: "2026-12-10T05:00:00.000Z",
          created_at: "2026-12-09T05:00:00.000Z",
          company_slug: "acme",
          company_claimable: true,
        },
      ]);

      const response = await app.request(
        `${ORIGIN}/api/internal/me/submissions`,
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([
        expect.objectContaining({
          companySlug: "acme",
          companyClaimable: true,
        }),
      ]);
      expect(db.getCompanySubmissionsByUser).toHaveBeenCalledWith(
        expect.anything(),
        USER_ID,
      );
    });

    it("never lets a non-member edit a listing", async () => {
      session.userId = USER_ID;
      db.getListedCompanyBySlug.mockResolvedValue({
        id: "c1",
        slug: "acme",
      });
      db.getCompanyMemberRole.mockResolvedValue(null);

      const response = await app.request(
        `${ORIGIN}/api/internal/companies/acme`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Origin: ORIGIN },
          body: JSON.stringify({ description: "Hijacked." }),
        },
      );

      expect(response.status).toBe(403);
      expect(db.updateCompanyListing).not.toHaveBeenCalled();
    });
  });

  describe("v1", () => {
    it("requires an API key", async () => {
      const response = await post("/api/v1/submissions", submission);

      expect(response.status).toBe(401);
      expect(db.insertCompanySubmission).not.toHaveBeenCalled();
    });

    it("submits on behalf of the key's owner", async () => {
      const response = await post("/api/v1/submissions", submission, {
        Authorization: `Bearer ${TEST_API_KEY}`,
      });

      expect(response.status).toBe(201);
      expect(await response.json()).toMatchObject({
        data: { status: "pending" },
      });
      expect(db.insertCompanySubmission).toHaveBeenCalledWith(
        {},
        expect.objectContaining({ submitted_by: USER_ID }),
      );
    });

    it("is documented in the OpenAPI document", async () => {
      const document = await (await app.request("/api/v1/openapi.json")).json();

      expect(document.paths["/submissions"]?.post?.operationId).toBe(
        "submitCompany",
      );
    });
  });
});
