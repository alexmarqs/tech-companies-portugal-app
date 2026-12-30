import { updateBrandColors } from "../lib/brand-colors";
import { revalidateCompaniesData } from "../lib/revalidate-companies";
import {
  type ReviewDecisionsResult,
  applyReviewDecisions,
} from "../lib/review-decisions";

export async function processReviewsWorkflow(): Promise<ReviewDecisionsResult> {
  "use workflow";

  let reviews: ReviewDecisionsResult;
  try {
    reviews = await applyReviewDecisions();
  } catch (error) {
    // Earlier decisions may already have changed the directory.
    await revalidateCompaniesData();
    throw error;
  }
  if (reviews.added.length) {
    // Even a crashed step must not keep the new companies off the site; the
    // daily run works out the colours then.
    await updateBrandColors().catch(() => 0);
  }
  // Always: a retried step doesn't report what its first attempt changed.
  await revalidateCompaniesData();
  return reviews;
}
