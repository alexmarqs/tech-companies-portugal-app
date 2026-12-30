import { beforeEach, expect, it, vi } from "vitest";
import { findMissingLogos } from "./missing-logos";

const { list, store, hydrate } = vi.hoisted(() => ({
  list: vi.fn(),
  store: vi.fn(),
  hydrate: vi.fn(),
}));
vi.mock("@tech-companies-portugal/db/queries", () => ({
  getListedCompaniesWithoutLogo: list,
  setMissingCompanyLogo: store,
}));
vi.mock("@tech-companies-portugal/db/server", () => ({
  createAdminClient: async () => ({}),
}));
vi.mock("@tech-companies-portugal/core/server", () => ({
  hydrateCompaniesWithLogos: hydrate,
}));

const NOW = new Date("2026-12-28T05:00:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
});

it("stores the logos found, for companies added in the last 60 days", async () => {
  list.mockResolvedValue([
    { id: "c1", slug: "acme", website_url: "https://acme.pt" },
    { id: "c2", slug: "nologo", website_url: "https://nologo.pt" },
  ]);
  hydrate.mockImplementation(async (companies: { slug: string }[]) =>
    companies.map((company) => ({
      ...company,
      logoUrl: company.slug === "acme" ? "https://logo/acme" : undefined,
    })),
  );

  expect(await findMissingLogos(NOW)).toEqual(["acme"]);
  expect(list).toHaveBeenCalledWith({}, "2026-10-29T05:00:00.000Z");
  expect(store).toHaveBeenCalledTimes(1);
  expect(store).toHaveBeenCalledWith(
    {},
    { id: "c1", logoUrl: "https://logo/acme" },
  );
});

it("asks for nothing when every recent company has a logo", async () => {
  list.mockResolvedValue([]);

  expect(await findMissingLogos(NOW)).toEqual([]);
  expect(hydrate).not.toHaveBeenCalled();
});
