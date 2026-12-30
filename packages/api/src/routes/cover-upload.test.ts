import { beforeEach, expect, it, vi } from "vitest";
import { app } from "../app";

const ORIGIN = "https://techcompaniesportugal.fyi";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const COMPANY_ID = "33333333-3333-4333-8333-333333333333";
const COVER_URL = `https://storage.test/company-covers/${COMPANY_ID}/cover.png`;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const company = {
  id: COMPANY_ID,
  slug: "acme",
  name: "Acme",
  website_url: "https://acme.pt",
  description: "Payments.",
  careers_url: "",
  github_url: "",
  instagram_url: "",
  facebook_url: "",
  categories: ["FinTech 💳"],
  locations: ["Lisboa"],
  logo_url: null,
  cover_url: null as string | null,
  brand_color: null,
  is_featured: false,
  featured_until: null,
  updated_at: "2026-12-01T00:00:00.000Z",
};

const session = vi.hoisted(() => ({ userId: null as string | null }));
const db = vi.hoisted(() => ({
  getCompanyMemberRole: vi.fn(),
  getListedCompanyBySlug: vi.fn(),
  updateCompanyListing: vi.fn(),
  uploadCompanyCoverFile: vi.fn(),
  removeCompanyCoverFiles: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@tech-companies-portugal/core/server", () => ({
  getParsedCompaniesData: async () => ({ companies: [], updatedAtISODate: "" }),
}));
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
vi.mock("@tech-companies-portugal/db/queries", () => ({ ...db }));

const upload = (bytes: Uint8Array<ArrayBuffer>) => {
  const form = new FormData();
  form.set("file", new File([bytes], "cover.png", { type: "image/png" }));
  return app.request(`${ORIGIN}/api/internal/companies/acme/cover`, {
    method: "PUT",
    headers: { Origin: ORIGIN },
    body: form,
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  session.userId = USER_ID;
  db.getListedCompanyBySlug.mockResolvedValue(company);
  db.getCompanyMemberRole.mockResolvedValue("editor");
  db.uploadCompanyCoverFile.mockResolvedValue(COVER_URL);
  db.updateCompanyListing.mockImplementation(async (_client, { patch }) => ({
    ...company,
    ...patch,
  }));
});

it("stores a member's upload and returns the company with its cover", async () => {
  const response = await upload(PNG);

  expect(response.status).toBe(200);
  expect((await response.json()).coverUrl).toBe(COVER_URL);
  expect(db.uploadCompanyCoverFile).toHaveBeenCalledWith({}, COMPANY_ID, {
    image: PNG,
    contentType: "image/png",
  });
  expect(db.updateCompanyListing).toHaveBeenCalledWith(
    {},
    { id: COMPANY_ID, patch: { cover_url: COVER_URL }, updatedBy: USER_ID },
  );
  expect(db.removeCompanyCoverFiles).toHaveBeenCalledWith({}, COMPANY_ID, {
    keepUrl: COVER_URL,
  });
});

it("refuses a visitor who is not signed in", async () => {
  session.userId = null;

  expect((await upload(PNG)).status).toBe(401);
  expect(db.uploadCompanyCoverFile).not.toHaveBeenCalled();
});

it("refuses someone who is not a member", async () => {
  db.getCompanyMemberRole.mockResolvedValue(null);

  expect((await upload(PNG)).status).toBe(403);
  expect(db.uploadCompanyCoverFile).not.toHaveBeenCalled();
});

it("refuses a file that is not an image, whatever it is called", async () => {
  const response = await upload(new TextEncoder().encode("<svg/>"));

  expect(response.status).toBe(400);
  expect(db.uploadCompanyCoverFile).not.toHaveBeenCalled();
});

it("refuses images over 2 MB, and stops reading well above that", async () => {
  const image = (bytes: number) => {
    const data = new Uint8Array(bytes);
    data.set(PNG);
    return data;
  };

  expect((await upload(image(2 * 1024 * 1024 + 1))).status).toBe(400);
  expect((await upload(image(4 * 1024 * 1024))).status).toBe(413);
  expect(db.uploadCompanyCoverFile).not.toHaveBeenCalled();
});
