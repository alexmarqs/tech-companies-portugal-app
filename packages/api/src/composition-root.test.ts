import { expect, it, vi } from "vitest";
import * as composition from "./composition-root";

vi.mock("@tech-companies-portugal/db/server", () => ({}));
vi.mock("@tech-companies-portugal/core/server", () => ({}));

const loaded = vi.hoisted(() => ({ stripe: false, mail: false }));
vi.mock("./clients/stripe", () => {
  loaded.stripe = true;
  return { getStripeClient: vi.fn() };
});
vi.mock("./composition/plunk", () => {
  loaded.mail = true;
  return { mailService: {} };
});

it("loads payments only for featured requests and defers mail until delivery", async () => {
  await composition.getCompaniesUseCases();
  expect(loaded.stripe).toBe(false);
  await composition.getFeaturedUseCases();
  expect(loaded.stripe).toBe(true);
  expect(loaded.mail).toBe(false);

  // Repeated and concurrent calls must resolve to the same instances.
  for (const getUseCases of Object.values(composition)) {
    const [first, second] = await Promise.all([getUseCases(), getUseCases()]);
    expect(first).toBeDefined();
    expect(second).toBe(first);
  }
});
