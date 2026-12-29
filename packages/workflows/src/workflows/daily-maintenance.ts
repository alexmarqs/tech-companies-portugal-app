import { updateBrandColors } from "../lib/brand-colors";
import { sendFeaturedReminders } from "../lib/featured-reminders";
import { findMissingLogos } from "../lib/missing-logos";
import { revalidateCompaniesData } from "../lib/revalidate-companies";

export type DailyMaintenanceWorkflowResult = {
  /** Logos found for companies listed without one. */
  logos: number;
  /** Logos settled in this run: a colour stored, or that they have none. */
  brandColors: number;
  /** Owners emailed that their paid placement ends soon. */
  featuredReminders: number;
};

/**
 * The directory's daily upkeep. Companies themselves come from approved
 * submissions (`processReviewsWorkflow`) and their members' edits.
 */
export async function dailyMaintenanceWorkflow(): Promise<DailyMaintenanceWorkflowResult> {
  "use workflow";

  // Step 1: Tell owners whose paid placement ends soon. Never fatal.
  const featuredReminders = await remindEndingPlacements();

  // Step 2: Logos that were missing when a company was listed. Never fatal.
  const logos = await updateMissingLogos();

  // Step 3: Colours for the logos just found, and any still missing one.
  const brandColors = await updateBrandColors();

  if (logos > 0 || brandColors > 0) {
    await revalidateCompaniesData();
  }

  return { logos, brandColors, featuredReminders };
}

/**
 * One email per placement, a few days before it ends. A failure is logged
 * and tried again tomorrow.
 */
async function remindEndingPlacements(): Promise<number> {
  "use step";

  try {
    const { reminded, ownerless, failed } = await sendFeaturedReminders();
    if (reminded.length + ownerless.length + failed.length > 0) {
      console.log(
        `[daily-maintenance] featured reminders: ${reminded.length} sent, ${ownerless.length} without an owner, ${failed.length} failed`,
      );
    }
    return reminded.length;
  } catch (error) {
    console.error("[daily-maintenance] featured reminders failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return 0;
  }
}

/** Before the colours, so a logo found now gets its colour in this run. */
async function updateMissingLogos(): Promise<number> {
  "use step";

  try {
    const found = await findMissingLogos();
    if (found.length > 0) {
      console.log(`[daily-maintenance] logos found: ${found.join(", ")}`);
    }
    return found.length;
  } catch (error) {
    console.error("[daily-maintenance] logos failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return 0;
  }
}
