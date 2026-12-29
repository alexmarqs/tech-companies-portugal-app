import { beforeEach, expect, it, vi } from "vitest";
import { updateBrandColors } from "./brand-colors";

const { backfill } = vi.hoisted(() => ({ backfill: vi.fn() }));
vi.mock("@tech-companies-portugal/core/server", () => ({
  backfillBrandColors: backfill,
}));
vi.mock("@tech-companies-portugal/db/server", () => ({
  createAdminClient: async () => ({}),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

it("counts the logos it settled, with a colour or without", async () => {
  backfill.mockResolvedValue({
    colored: [{ slug: "acme", color: "#ff0000" }],
    colorless: ["mono"],
    failed: ["broken"],
  });

  expect(await updateBrandColors()).toBe(2);
});

it("never throws", async () => {
  backfill.mockRejectedValue(new Error("db down"));

  expect(await updateBrandColors()).toBe(0);
});
