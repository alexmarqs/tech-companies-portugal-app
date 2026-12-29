import { verifyCronRequest } from "@/lib/cron";
import { processReviewsWorkflow } from "@tech-companies-portugal/workflows";
import { NextResponse } from "next/server";
import { start } from "workflow/api";

/**
 * Apply submission and ownership decisions twice a day. Two once-a-day entries
 * in `vercel.json`, as Vercel's Hobby plan rejects a schedule that runs more
 * often. The morning one is before Monday's weekly digest.
 */
export async function GET(request: Request) {
  const unauthorized = verifyCronRequest(request, "process-reviews");

  if (unauthorized) {
    return unauthorized;
  }

  const run = await start(processReviewsWorkflow);

  console.log(`[process-reviews] started run ${run.runId}`);

  return NextResponse.json({ runId: run.runId });
}
