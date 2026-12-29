import {
  type PushTarget,
  deletePushSubscriptionsByIds,
  getAllPushTargets,
  getListedCompaniesCreatedAfter,
  getListedFeaturedCompanies,
  getSubscribedUserEmails,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import {
  DEFAULT_EMAIL_FROM_NOTIFICATIONS,
  emailService,
  render,
} from "@tech-companies-portugal/email";
import WeeklyNewCompaniesEmail from "@tech-companies-portugal/email/templates/weekly-new-companies";
import { Redis } from "@upstash/redis";
import { FatalError, RetryableError, sleep } from "workflow";
import {
  type DigestCompany,
  type DigestPushPayload,
  buildWeeklyDigestPushPayload,
  isoWeekKey,
} from "../lib/digest-push";
import { isWebPushConfigured, sendWebPush } from "../lib/web-push";

const EMAIL_BATCH_SIZE = 3;
const EMAIL_BATCH_DELAY = "2s";
const PUSH_BATCH_SIZE = 100;
/** PostgREST puts `in (...)` filters in the URL, which has a length limit. */
const PUSH_DELETE_CHUNK_SIZE = 100;
/** 8 days: outlives the week it guards, then expires on its own. */
const PUSH_SLOT_TTL_SECONDS = 8 * 24 * 60 * 60;

/** Matches the weekly cron in `apps/web/vercel.json` (Mondays 09:00). */
const DIGEST_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

type NewCompany = DigestCompany;
type FeaturedCompany = { slug: string; name: string };

export type WeeklyDigestWorkflowResult = {
  status: "no-new-companies" | "sent";
  newCompaniesCount: number;
  email: {
    subscribersCount: number;
    sentCount: number;
    failedCount: number;
  };
  push: {
    subscribersCount: number;
    sentCount: number;
    failedCount: number;
    removedCount: number;
    skipped?: "already-sent" | "not-configured";
    error?: string;
  };
};

type EmailResult = WeeklyDigestWorkflowResult["email"];
type PushResult = WeeklyDigestWorkflowResult["push"];

/**
 * Workflow that emails and web-pushes subscribers about companies added to the
 * directory (`companies.created_at`) in the last week.
 */
export async function weeklyDigestWorkflow(): Promise<WeeklyDigestWorkflowResult> {
  "use workflow";

  // Get the new companies
  const newCompanies = await getNewCompanies();

  if (newCompanies.length === 0) {
    return {
      status: "no-new-companies",
      newCompaniesCount: 0,
      email: { subscribersCount: 0, sentCount: 0, failedCount: 0 },
      push: {
        subscribersCount: 0,
        sentCount: 0,
        failedCount: 0,
        removedCount: 0,
      },
    };
  }

  // Push first: it never throws, so an email step that fails (e.g. reading the
  // subscribers) cannot stop the push from going out.
  const push = await sendPushDigest(newCompanies);
  // Optional extra: a failed read sends the digest without the featured line
  // rather than failing the run before any email goes out.
  let featuredCompanies: FeaturedCompany[] = [];
  try {
    featuredCompanies = await getFeaturedCompanies();
  } catch (error) {
    console.error("[weekly-digest] reading featured companies failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
  const email = await sendEmailDigest(newCompanies, featuredCompanies);

  // Fail the run loudly so it shows up in `workflow inspect runs`. There is no
  // retry: next week's window will not include these companies.
  if (email.subscribersCount > 0 && email.sentCount === 0) {
    throw new FatalError(
      `Weekly digest: all ${email.failedCount} sends failed for ${newCompanies.length} new companies.`,
    );
  }

  return {
    status: "sent",
    newCompaniesCount: newCompanies.length,
    email,
    push,
  };
}

async function sendEmailDigest(
  newCompanies: NewCompany[],
  featuredCompanies: FeaturedCompany[],
): Promise<EmailResult> {
  // Get the subscribed users emails
  const subscribedUsersEmails = await getSubscribedUsersEmails();

  let sentCount = 0;
  let failedCount = 0;

  for (
    let index = 0;
    index < subscribedUsersEmails.length;
    index += EMAIL_BATCH_SIZE
  ) {
    const batch = subscribedUsersEmails.slice(index, index + EMAIL_BATCH_SIZE);

    // allSettled so one bad address cannot fail everyone else's email.
    const results = await Promise.allSettled(
      batch.map((email) =>
        sendDigestEmail(email, newCompanies, featuredCompanies),
      ),
    );

    for (const result of results) {
      if (result.status === "fulfilled") {
        sentCount += 1;
      } else {
        failedCount += 1;
      }
    }

    const hasMore = index + EMAIL_BATCH_SIZE < subscribedUsersEmails.length;

    if (hasMore) {
      await sleep(EMAIL_BATCH_DELAY);
    }
  }

  return {
    subscribersCount: subscribedUsersEmails.length,
    sentCount,
    failedCount,
  };
}

/**
 * Never throws: a push failure must not lose the run's result or replace the
 * email `FatalError` check. Returns the counts reached so far plus `error`.
 */
async function sendPushDigest(newCompanies: NewCompany[]): Promise<PushResult> {
  const result: PushResult = {
    subscribersCount: 0,
    sentCount: 0,
    failedCount: 0,
    removedCount: 0,
  };

  try {
    if (!(await isPushConfigured())) {
      return { ...result, skipped: "not-configured" };
    }

    const targets = await getPushTargets();

    result.subscribersCount = targets.length;

    if (targets.length === 0) {
      return result;
    }

    // Claimed only once the targets are loaded, so a failed read leaves the
    // week open for a re-run. Sends never throw, so past this point the week
    // counts as sent.
    if (!(await claimWeeklyPushSlot())) {
      return { ...result, skipped: "already-sent" };
    }

    const payload = buildWeeklyDigestPushPayload(newCompanies);
    const goneIds: string[] = [];

    for (let index = 0; index < targets.length; index += PUSH_BATCH_SIZE) {
      const batch = await sendPushBatch(
        targets.slice(index, index + PUSH_BATCH_SIZE),
        payload,
      );

      result.sentCount += batch.sent;
      result.failedCount += batch.failed;
      goneIds.push(...batch.goneIds);
    }

    if (goneIds.length > 0) {
      // Isolated: a cleanup error must not discard the sent/failed counts.
      try {
        await deleteGonePushSubscriptions(goneIds);
        result.removedCount = goneIds.length;
      } catch (error) {
        console.error("[weekly-digest] removing gone subscriptions failed", {
          error: error instanceof Error ? error.message : String(error),
        });
        result.error = "cleanup-failed";
      }
    }

    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[weekly-digest] push branch failed", { error: message });

    return { ...result, error: message };
  }
}

/**
 * Reads the `companies` table directly. `process-reviews`
 * expires the site's `companies-data` cache tag whenever it lists one, so a new
 * company's `/company/<slug>` page is live by the time this runs.
 */
async function getNewCompanies(): Promise<NewCompany[]> {
  "use step";

  // Computed inside the step so a workflow replay reuses the same window.
  const since = new Date(Date.now() - DIGEST_WINDOW_MS).toISOString();

  const rows = await getListedCompaniesCreatedAfter(
    await createAdminClient(),
    since,
  );

  console.log(`[weekly-digest] ${rows.length} companies added since ${since}`);

  return rows.map((row) => ({
    slug: row.slug,
    name: row.name,
    categories: row.categories,
    locations: row.locations,
    logoUrl: row.logo_url ?? undefined,
  }));
}

/** Featured companies (hand-picked or paid) get a line in every digest. */
async function getFeaturedCompanies(): Promise<FeaturedCompany[]> {
  "use step";

  return getListedFeaturedCompanies(await createAdminClient(), new Date());
}

async function getSubscribedUsersEmails(): Promise<string[]> {
  "use step";

  const emails = await getSubscribedUserEmails(await createAdminClient(), {
    type: "new_companies",
    channel: "email",
  });

  console.log(`[weekly-digest] ${emails.length} subscriber(s) to notify`);

  return emails;
}

// Read in a step: workflow functions must stay deterministic on replay.
async function isPushConfigured(): Promise<boolean> {
  "use step";

  const configured = isWebPushConfigured();

  if (!configured) {
    console.warn("[weekly-digest] web push not configured, skipping push");
  }

  return configured;
}

/**
 * At most one push digest per ISO week, so a re-run of the workflow cannot
 * notify everyone twice. Returns false when this week's slot is already taken.
 */
async function claimWeeklyPushSlot(): Promise<boolean> {
  "use step";

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    console.warn(
      "[weekly-digest] Upstash not configured, sending push without a once-a-week guard",
    );
    return true;
  }

  // Computed inside the step so a workflow replay reuses the same week.
  const key = `push:weekly-digest:${isoWeekKey(new Date())}`;
  const claimed = await new Redis({ url, token }).set(key, 1, {
    nx: true,
    ex: PUSH_SLOT_TTL_SECONDS,
  });

  if (claimed === null) {
    console.log("[weekly-digest] push already sent this week, skipping");
  }

  return claimed !== null;
}

async function getPushTargets(): Promise<PushTarget[]> {
  "use step";

  const targets = await getAllPushTargets(await createAdminClient());

  console.log(`[weekly-digest] ${targets.length} push subscription(s)`);

  return targets;
}

async function sendPushBatch(
  targets: PushTarget[],
  payload: DigestPushPayload,
): Promise<{ sent: number; failed: number; goneIds: string[] }> {
  "use step";

  // sendWebPush never throws, so one bad subscription cannot fail the rest.
  const results = await Promise.all(
    targets.map((target) => sendWebPush(target, payload)),
  );

  const goneIds = targets
    .filter((_, index) => results[index] === "gone")
    .map((target) => target.id);
  const sent = results.filter((result) => result === "sent").length;
  const failed = results.length - sent - goneIds.length;

  console.log(
    `[weekly-digest] push batch: ${sent} sent, ${failed} failed, ${goneIds.length} gone`,
  );

  return { sent, failed, goneIds };
}

// A retry would push again to everyone the first attempt already reached.
sendPushBatch.maxRetries = 0;

async function deleteGonePushSubscriptions(ids: string[]): Promise<void> {
  "use step";

  const supabase = await createAdminClient();

  for (let index = 0; index < ids.length; index += PUSH_DELETE_CHUNK_SIZE) {
    await deletePushSubscriptionsByIds(
      supabase,
      ids.slice(index, index + PUSH_DELETE_CHUNK_SIZE),
    );
  }

  console.log(`[weekly-digest] removed ${ids.length} gone subscription(s)`);
}

async function sendDigestEmail(
  email: string,
  newCompanies: NewCompany[],
  featuredCompanies: FeaturedCompany[],
): Promise<void> {
  "use step";

  const companyLabel = newCompanies.length === 1 ? "company" : "companies";

  try {
    const emailHtml = await render(
      WeeklyNewCompaniesEmail({
        newCompanies,
        featuredCompanies,
      }),
    );

    await emailService.sendEmail({
      to: email,
      from: DEFAULT_EMAIL_FROM_NOTIFICATIONS,
      subject: `${newCompanies.length} new tech ${companyLabel} in Portugal`,
      body: emailHtml,
    });
  } catch (error) {
    if (isRateLimitError(error)) {
      console.warn("[weekly-digest] Plunk rate limited, backing off");
      throw new RetryableError("Plunk rate limited", { retryAfter: "30s" });
    }

    console.error("[weekly-digest] send failed", {
      recipientDomain: email.split("@")[1] ?? "unknown",
      error: error instanceof Error ? error.message : String(error),
    });

    throw error;
  }

  console.log(
    `[weekly-digest] sent digest (${newCompanies.length} ${companyLabel}) to @${email.split("@")[1] ?? "unknown"}`,
  );
}

// Matches the old Inngest worker's `retries: 1` — one retry, two attempts.
sendDigestEmail.maxRetries = 1;

/**
 * Best-effort, because Plunk gives us nothing better to go on: for any non-2xx
 * other than 401/404 its client throws a plain `Error(data?.message)` with no
 * status attached, so matching the message is the only live test. The `status`
 * check below is forward-compat only — it does not fire against @plunk/node
 * 3.0.3 today.
 */
function isRateLimitError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  if ("status" in error && error.status === 429) {
    return true;
  }

  const message = error instanceof Error ? error.message : "";

  return /\b429\b|too many requests|rate limit/i.test(message);
}
