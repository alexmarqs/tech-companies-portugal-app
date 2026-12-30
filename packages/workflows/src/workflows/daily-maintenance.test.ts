import { beforeEach, expect, it, vi } from "vitest";
import { dailyMaintenanceWorkflow } from "./daily-maintenance";

const { colors, logos, reminders, refresh } = vi.hoisted(() => ({
  colors: vi.fn(),
  logos: vi.fn(),
  reminders: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("../lib/brand-colors", () => ({ updateBrandColors: colors }));
vi.mock("../lib/featured-reminders", () => ({
  sendFeaturedReminders: reminders,
}));
vi.mock("../lib/missing-logos", () => ({ findMissingLogos: logos }));
vi.mock("../lib/revalidate-companies", () => ({
  revalidateCompaniesData: refresh,
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  colors.mockResolvedValue(0);
  logos.mockResolvedValue([]);
  reminders.mockResolvedValue({ reminded: [], ownerless: [], failed: [] });
});

it("refreshes the directory when a logo got its colour", async () => {
  colors.mockResolvedValue(1);

  expect(await dailyMaintenanceWorkflow()).toEqual({
    logos: 0,
    brandColors: 1,
    featuredReminders: 0,
  });
  expect(refresh).toHaveBeenCalledTimes(1);
});

it("looks for logos before colours, and refreshes when it found one", async () => {
  logos.mockResolvedValue(["acme"]);

  expect((await dailyMaintenanceWorkflow()).logos).toBe(1);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(logos.mock.invocationCallOrder[0]).toBeLessThan(
    colors.mock.invocationCallOrder[0] ?? 0,
  );
});

it("leaves the cache intact when nothing changed", async () => {
  await dailyMaintenanceWorkflow();
  expect(refresh).not.toHaveBeenCalled();
});

it("still works out colours when the other steps fail", async () => {
  logos.mockRejectedValue(new Error("db down"));
  reminders.mockRejectedValue(new Error("mail down"));

  expect(await dailyMaintenanceWorkflow()).toEqual({
    logos: 0,
    brandColors: 0,
    featuredReminders: 0,
  });
  expect(colors).toHaveBeenCalledTimes(1);
});
