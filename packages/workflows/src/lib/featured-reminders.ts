import { APP_URL } from "@tech-companies-portugal/core";
import {
  getCompaniesWithPlacementEnding,
  getCompanyMembers,
  setFeaturedReminderFor,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import {
  DEFAULT_EMAIL_FROM_NOTIFICATIONS,
  emailService,
  render,
} from "@tech-companies-portugal/email";
import FeaturedEndingEmail from "@tech-companies-portugal/email/templates/featured-ending";

/** How long before the end the owner is told. The sync runs once a day. */
export const FEATURED_REMINDER_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Lisbon",
  }).format(new Date(iso));

export type FeaturedRemindersResult = {
  /** Slugs whose owner was emailed. */
  reminded: string[];
  /** Ending soon, but nobody owns the listing: no one to tell. */
  ownerless: string[];
  /** The email failed; tried again on the next run. */
  failed: string[];
};

/**
 * Emails the owner of each company whose paid placement ends within
 * `FEATURED_REMINDER_DAYS`, once per end date. Only the owner: whoever paid
 * without an account left no address here. Marked after the email is sent,
 * so a failed send is retried on the next run.
 */
export async function sendFeaturedReminders(
  now: Date = new Date(),
): Promise<FeaturedRemindersResult> {
  const supabase = await createAdminClient();
  const ending = await getCompaniesWithPlacementEnding(supabase, {
    from: now,
    until: new Date(now.getTime() + FEATURED_REMINDER_DAYS * DAY_MS),
  });
  const result: FeaturedRemindersResult = {
    reminded: [],
    ownerless: [],
    failed: [],
  };

  for (const company of ending) {
    try {
      const members = await getCompanyMembers(supabase, company.id);
      const owner = members.find((member) => member.role === "owner");
      if (!owner?.user?.email) {
        result.ownerless.push(company.slug);
        continue;
      }

      const featuredUntil = formatDate(company.featured_until);
      await emailService.sendEmail({
        to: owner.user.email,
        from: DEFAULT_EMAIL_FROM_NOTIFICATIONS,
        subject: `${company.name}'s featured placement ends on ${featuredUntil}`,
        body: await render(
          FeaturedEndingEmail({
            companyName: company.name,
            featuredUntil,
            companyUrl: `${APP_URL}/company/${company.slug}`,
          }),
        ),
      });
      await setFeaturedReminderFor(
        supabase,
        company.id,
        company.featured_until,
      );
      result.reminded.push(company.slug);
    } catch (error) {
      console.error("[featured-reminders] reminder failed", {
        company: company.slug,
        error: error instanceof Error ? error.message : String(error),
      });
      result.failed.push(company.slug);
    }
  }

  return result;
}
