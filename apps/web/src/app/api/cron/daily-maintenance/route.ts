import { verifyCronRequest } from "@/lib/cron";
import { dailyMaintenanceWorkflow } from "@tech-companies-portugal/workflows";
import { NextResponse } from "next/server";
import { start } from "workflow/api";

/**
 * Daily trigger for the directory's upkeep: placement reminders, missing
 * logos and the brand colours of new ones.
 */
export async function GET(request: Request) {
  const unauthorized = verifyCronRequest(request, "daily-maintenance");

  if (unauthorized) {
    return unauthorized;
  }

  const run = await start(dailyMaintenanceWorkflow);

  console.log(`[daily-maintenance] started run ${run.runId}`);

  return NextResponse.json({ runId: run.runId });
}
