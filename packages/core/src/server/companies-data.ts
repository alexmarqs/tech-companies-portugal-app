import { getListedCompanyRows } from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import {
  buildCompaniesCatalog,
  expireEndedPlacements,
} from "../companies-catalog";
import { COMPANIES_DATA_TAG } from "../constants";

/**
 * The shared company accessor. Reads the `companies` table: approved
 * submissions, and what each company's members edit.
 *
 * Throws on an empty table rather than caching and rendering an empty
 * directory for a day.
 */
const getCachedCompaniesData = unstable_cache(
  async () => {
    const supabase = await createAdminClient();

    const rows = await getListedCompanyRows(supabase);

    if (rows.length === 0) {
      throw new Error("No companies found in the database");
    }

    return buildCompaniesCatalog(rows);
  },
  ["companies-db-v2"],
  { revalidate: 86400, tags: [COMPANIES_DATA_TAG] }, // 1 day
);

/**
 * The cached catalogue, minus the paid placements that ended after it was
 * cached (once per request).
 */
export const getParsedCompaniesData = cache(async () =>
  expireEndedPlacements(await getCachedCompaniesData()),
);
