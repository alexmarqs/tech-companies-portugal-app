import { backfillBrandColors } from "@tech-companies-portugal/core/server";
import { createAdminClient } from "@tech-companies-portugal/db/server";

const MAX_BRAND_COLORS_PER_RUN = 100;

/**
 * Works out the colour of every logo that has none stored. Runs right after
 * the two places that find logos: approvals and the daily lookup. The daily
 * run also covers colours that failed before and logos changed by hand (the
 * database clears the colour then). Never throws: a failure only means those
 * headers keep the default wash until the next run. Returns how many logos it
 * settled, those with no usable colour included: the site has to refresh for
 * them too, or it keeps showing the old logo and colour.
 */
export async function updateBrandColors(): Promise<number> {
  "use step";

  try {
    const { colored, colorless, failed } = await backfillBrandColors(
      await createAdminClient(),
      { limit: MAX_BRAND_COLORS_PER_RUN },
    );
    if (colored.length + colorless.length + failed.length > 0) {
      console.log(
        `[brand-colors] ${colored.length} found, ${colorless.length} without, ${failed.length} failed`,
      );
    }
    return colored.length + colorless.length;
  } catch (error) {
    console.error("[brand-colors] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return 0;
  }
}
