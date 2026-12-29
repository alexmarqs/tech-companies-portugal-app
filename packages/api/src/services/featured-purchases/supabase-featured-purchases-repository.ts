import {
  applyCompanyFeaturedOrder,
  countPaidFeaturedCompanies,
  getOverdueFeaturedCheckouts,
  releaseFeaturedCheckout,
  reserveCompanyFeaturedCheckout,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { FeaturedPurchasesRepository } from "./types";

const ADAPTER = "SupabaseFeaturedPurchasesRepository";

export const createSupabaseFeaturedPurchasesRepository =
  (): FeaturedPurchasesRepository => ({
    reserveCheckout: (reservation) =>
      withAdapterError(ADAPTER, "reserving a featured checkout", async () => {
        const result = await reserveCompanyFeaturedCheckout(
          await createAdminClient(),
          reservation,
        );
        switch (result) {
          case "reserved":
          case "complimentary":
          case "unavailable":
          case "sold_out":
            return { outcome: result };
          default:
            throw new Error("Unexpected checkout reservation outcome");
        }
      }),

    releaseCheckout: (id, provider) =>
      withAdapterError(ADAPTER, "releasing a featured checkout", async () =>
        releaseFeaturedCheckout(await createAdminClient(), id, provider),
      ),

    listOverdueCheckouts: (provider) =>
      withAdapterError(ADAPTER, "listing overdue checkouts", async () =>
        getOverdueFeaturedCheckouts(await createAdminClient(), provider),
      ),

    applyOrder: (purchase) =>
      withAdapterError(ADAPTER, "applying a featured purchase", async () => {
        const result = await applyCompanyFeaturedOrder(
          await createAdminClient(),
          purchase,
        );
        switch (result.outcome) {
          case "stale":
          case "unlinked":
            return { outcome: result.outcome };
          case "applied":
            return {
              outcome: result.outcome,
              featuredUntil: result.featured_until,
              newlyPaid: result.newly_paid,
              purchasedBy: result.purchased_by,
            };
          default:
            throw new Error("Unexpected featured order outcome");
        }
      }),

    countPaidFeaturedCompanies: (now) =>
      withAdapterError(ADAPTER, "listing paid featured companies", async () =>
        countPaidFeaturedCompanies(await createAdminClient(), now),
      ),
  });
