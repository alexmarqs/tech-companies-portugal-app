import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyReviewDecisions } from "./review-decisions";

const db = vi.hoisted(() => ({
  getDecidedUnprocessedSubmissions: vi.fn(),
  getAllCompanyWebsites: vi.fn(),
  getUserProfileById: vi.fn(),
  getVerifiedAuthEmail: vi.fn(),
  insertCompanyReturningId: vi.fn(),
  restoreArchivedCompany: vi.fn(),
  markCompanySubmissionProcessed: vi.fn(),
  hasCompanyOwner: vi.fn(),
  hasSubmissionForCompany: vi.fn(),
  setCompanyOwner: vi.fn(),
  getDecidedCompanyClaims: vi.fn(),
  deleteCompanyClaim: vi.fn(),
  deletePendingCompanyClaimsForCompany: vi.fn(),
  deleteExpiredCompanyInvitations: vi.fn(),
}));
const sendEmail = vi.hoisted(() => vi.fn());

vi.mock("@tech-companies-portugal/db/queries", () => db);
vi.mock("@tech-companies-portugal/db/server", () => ({
  createAdminClient: async () => ({}),
}));
vi.mock("@tech-companies-portugal/core/server", () => ({
  hydrateCompaniesWithLogos: async <T>(companies: T[]) =>
    companies.map((company) => ({ ...company, logoUrl: "https://logo" })),
}));
vi.mock("@tech-companies-portugal/email", () => ({
  DEFAULT_EMAIL_FROM_NOTIFICATIONS: "notifications@example.com",
  emailService: { sendEmail },
  render: async () => "<html />",
}));

const SUBMITTER_ID = "11111111-1111-4111-8111-111111111111";

const submission = (overrides: Record<string, unknown> = {}) => ({
  id: "s1",
  name: "Acme",
  website_url: "https://acme.pt",
  website_domain: "acme.pt",
  description: "Payments.",
  categories: ["FinTech 💰"],
  locations: [] as string[],
  other_location: "Peniche",
  careers_url: "",
  github_url: "",
  status: "approved",
  submitter_email: null,
  submitted_by: SUBMITTER_ID,
  ...overrides,
});

describe("applyReviewDecisions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([]);
    db.getAllCompanyWebsites.mockResolvedValue([]);
    db.getDecidedCompanyClaims.mockResolvedValue([]);
    db.deleteExpiredCompanyInvitations.mockResolvedValue(0);
    db.hasCompanyOwner.mockResolvedValue(false);
    db.hasSubmissionForCompany.mockResolvedValue(true);
    db.markCompanySubmissionProcessed.mockResolvedValue(true);
    db.insertCompanyReturningId.mockResolvedValue({ id: "c1", slug: "acme" });
    db.getUserProfileById.mockResolvedValue({ email: "ana@acme.pt" });
    db.getVerifiedAuthEmail.mockResolvedValue("ana@acme.pt");
  });

  it("lists an approved submission, owned by a submitter at its domain", async () => {
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([submission()]);

    const result = await applyReviewDecisions();

    expect(db.insertCompanyReturningId).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        slug: "acme",
        source: "app",
        locations: ["Peniche"],
        logo_url: "https://logo",
      }),
    );
    expect(db.markCompanySubmissionProcessed).toHaveBeenCalledWith({}, "s1", {
      status: "approved",
      companyId: "c1",
    });
    expect(db.setCompanyOwner).toHaveBeenCalledWith(
      {},
      { companyId: "c1", userId: SUBMITTER_ID },
    );
    // Owner first: a failure after the submission is closed is never retried.
    expect(db.setCompanyOwner.mock.invocationCallOrder[0]).toBeLessThan(
      db.markCompanySubmissionProcessed.mock.invocationCallOrder[0] ?? 0,
    );
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "ana@acme.pt" }),
    );
    expect(result).toMatchObject({ added: ["acme"], claimed: ["acme"] });
  });

  it("does not make an owner from the profile email, which the user can edit", async () => {
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([submission()]);
    db.getVerifiedAuthEmail.mockResolvedValue("ana@gmail.com");

    const result = await applyReviewDecisions();

    expect(result.added).toEqual(["acme"]);
    expect(result.claimed).toEqual([]);
    expect(db.setCompanyOwner).not.toHaveBeenCalled();
  });

  it("leaves the email to the run that closed the submission", async () => {
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([submission()]);
    db.markCompanySubmissionProcessed.mockResolvedValue(false);

    const result = await applyReviewDecisions();

    expect(result.added).toEqual([]);
    expect(result.claimed).toEqual([]);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("publishes the cities and categories approved on the row, including a legacy city", async () => {
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([
      submission({
        locations: ["Lisboa", "Tomar"],
        categories: ["Marine robotics"],
      }),
    ]);

    await applyReviewDecisions();

    expect(db.insertCompanyReturningId).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        categories: ["Marine robotics"],
        locations: ["Lisboa", "Tomar", "Peniche"],
      }),
    );
  });

  it("turns an approved duplicate into a rejection", async () => {
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([
      submission({ submitter_email: "someone@example.com" }),
    ]);
    db.getAllCompanyWebsites.mockResolvedValue([
      {
        id: "c0",
        slug: "acme-pt",
        website_url: "https://www.acme.pt",
        archived_at: null,
      },
    ]);

    const result = await applyReviewDecisions();

    expect(db.insertCompanyReturningId).not.toHaveBeenCalled();
    expect(db.markCompanySubmissionProcessed).toHaveBeenCalledWith({}, "s1", {
      status: "rejected",
      companyId: null,
    });
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "someone@example.com" }),
    );
    expect(result.duplicates).toEqual(["acme-pt"]);
  });

  it("closes a rejected submission and keeps going when the email fails", async () => {
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([
      submission({ status: "rejected" }),
    ]);
    sendEmail.mockRejectedValue(new Error("no key"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await applyReviewDecisions();

    expect(db.markCompanySubmissionProcessed).toHaveBeenCalledWith({}, "s1", {
      status: "rejected",
      companyId: null,
    });
    expect(result.rejected).toBe(1);
  });

  it("gives an approved claim the company only while it has no owner", async () => {
    db.getAllCompanyWebsites.mockResolvedValue([
      {
        id: "c1",
        slug: "acme",
        name: "Acme",
        website_url: "https://acme.pt",
        archived_at: null,
      },
    ]);
    db.getDecidedCompanyClaims.mockResolvedValue([
      { id: "k1", company_id: "c1", user_id: "u1", status: "approved" },
      { id: "k2", company_id: "c1", user_id: "u2", status: "approved" },
    ]);
    db.hasCompanyOwner.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    const result = await applyReviewDecisions();

    expect(db.setCompanyOwner).toHaveBeenCalledTimes(1);
    expect(db.setCompanyOwner).toHaveBeenCalledWith(
      {},
      { companyId: "c1", userId: "u1" },
    );
    expect(db.deleteCompanyClaim).toHaveBeenCalledWith({}, "k1");
    expect(db.deleteCompanyClaim).toHaveBeenCalledWith({}, "k2");
    expect(db.getUserProfileById).toHaveBeenCalledWith({}, "u1");
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "ana@acme.pt",
        subject: "Your claim for Acme was approved",
      }),
    );
    expect(result).toMatchObject({ claimed: ["acme"], dismissedClaims: 1 });
  });

  it("does not email rejected claimants", async () => {
    db.getAllCompanyWebsites.mockResolvedValue([
      { id: "c1", slug: "acme", name: "Acme", archived_at: null },
    ]);
    db.getDecidedCompanyClaims.mockResolvedValue([
      { id: "k1", company_id: "c1", user_id: "u1", status: "rejected" },
    ]);
    await applyReviewDecisions();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("promotes a claimant who is already an editor of an ownerless company", async () => {
    db.getAllCompanyWebsites.mockResolvedValue([
      {
        id: "c1",
        slug: "acme",
        name: "Acme",
        website_url: "https://acme.pt",
        archived_at: null,
      },
    ]);
    db.getDecidedCompanyClaims.mockResolvedValue([
      { id: "k1", company_id: "c1", user_id: "u1", status: "approved" },
    ]);

    await applyReviewDecisions();

    // One statement: their editor row becomes the owner row.
    expect(db.setCompanyOwner).toHaveBeenCalledWith(
      {},
      { companyId: "c1", userId: "u1" },
    );
  });

  it("finishes a submission whose company an earlier attempt already listed", async () => {
    db.getDecidedUnprocessedSubmissions.mockResolvedValue([submission()]);
    // The row the interrupted attempt wrote: same domain, from the app, and
    // no submission pointing at it yet.
    db.getAllCompanyWebsites.mockResolvedValue([
      {
        id: "c9",
        slug: "acme",
        name: "Acme",
        website_url: "https://acme.pt",
        archived_at: null,
        source: "app",
      },
    ]);
    db.hasSubmissionForCompany.mockResolvedValue(false);

    const result = await applyReviewDecisions();

    expect(db.insertCompanyReturningId).not.toHaveBeenCalled();
    expect(db.markCompanySubmissionProcessed).toHaveBeenCalledWith({}, "s1", {
      status: "approved",
      companyId: "c9",
    });
    expect(result).toMatchObject({ added: ["acme"], duplicates: [] });
  });
});
