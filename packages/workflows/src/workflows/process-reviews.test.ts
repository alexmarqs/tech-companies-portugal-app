import { beforeEach, expect, it, vi } from "vitest";
import { processReviewsWorkflow } from "./process-reviews";

const { apply, colors, refresh } = vi.hoisted(() => ({
  apply: vi.fn(),
  colors: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("../lib/brand-colors", () => ({ updateBrandColors: colors }));
vi.mock("../lib/review-decisions", () => ({ applyReviewDecisions: apply }));
vi.mock("../lib/revalidate-companies", () => ({
  revalidateCompaniesData: refresh,
}));

beforeEach(() => {
  vi.clearAllMocks();
  colors.mockResolvedValue(0);
});

it.each(["added", "claimed"])(
  "refreshes the directory for %s companies",
  async (field) => {
    const result = { added: [], claimed: [], [field]: ["acme"] };
    apply.mockResolvedValueOnce(result);
    expect(await processReviewsWorkflow()).toEqual(result);
    expect(refresh).toHaveBeenCalledTimes(1);
  },
);

it("works out the colours of added companies before the refresh", async () => {
  apply.mockResolvedValueOnce({ added: ["acme"], claimed: [] });
  await processReviewsWorkflow();
  expect(colors).toHaveBeenCalledTimes(1);
  expect(colors.mock.invocationCallOrder[0]).toBeLessThan(
    refresh.mock.invocationCallOrder[0] ?? 0,
  );
});

it("skips the colours when only claims were approved", async () => {
  apply.mockResolvedValueOnce({ added: [], claimed: ["acme"] });
  await processReviewsWorkflow();
  expect(colors).not.toHaveBeenCalled();
});

it("still refreshes when the colours fail", async () => {
  colors.mockRejectedValueOnce(new Error("step crashed"));
  apply.mockResolvedValueOnce({ added: ["acme"], claimed: [] });
  await processReviewsWorkflow();
  expect(refresh).toHaveBeenCalledTimes(1);
});

it("refreshes even when nothing is reported: a retry starts over empty", async () => {
  apply.mockResolvedValueOnce({ added: [], claimed: [] });
  await processReviewsWorkflow();
  expect(refresh).toHaveBeenCalledTimes(1);
});

it("refreshes after a partial failure and reports the error", async () => {
  apply.mockRejectedValueOnce(new Error("review failed"));
  await expect(processReviewsWorkflow()).rejects.toThrow("review failed");
  expect(refresh).toHaveBeenCalledTimes(1);
});
