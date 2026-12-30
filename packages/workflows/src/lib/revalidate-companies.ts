import { COMPANIES_DATA_TAG } from "@tech-companies-portugal/core";
import { revalidateTag } from "next/cache";

/**
 * Expires the company accessor's cache so the change shows on the next
 * request instead of within the 24h revalidation window.
 */
export async function revalidateCompaniesData(): Promise<void> {
  "use step";

  revalidateTag(COMPANIES_DATA_TAG, { expire: 0 });

  console.log(`[companies] revalidated tag ${COMPANIES_DATA_TAG}`);
}
