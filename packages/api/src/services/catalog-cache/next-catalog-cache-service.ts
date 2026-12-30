import { COMPANIES_DATA_TAG } from "@tech-companies-portugal/core";
import { revalidateTag } from "next/cache";
import { withAdapterError } from "../../lib/adapter-error";
import type { CatalogCacheService } from "./types";

const ADAPTER = "NextCatalogCacheService";

/**
 * Expires the `companies-data` tag of `getParsedCompaniesData`, as the
 * workflows do, so a member's edit shows on the next request
 * instead of within the 1-day revalidation window. Only works inside a Next
 * request (the API runs in a Next route handler).
 */
export const createNextCatalogCacheService = (): CatalogCacheService => ({
  expireCatalog: () =>
    withAdapterError(ADAPTER, "expiring catalog", async () => {
      revalidateTag(COMPANIES_DATA_TAG, { expire: 0 });
    }),
});
