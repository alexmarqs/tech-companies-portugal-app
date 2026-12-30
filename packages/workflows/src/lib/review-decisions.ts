import {
  type Company,
  type CompanySource,
  isEmailAtCompanyDomain,
  planSubmissionPlacement,
  toFilterSlug,
} from "@tech-companies-portugal/core";
import { hydrateCompaniesWithLogos } from "@tech-companies-portugal/core/server";
import {
  type CompanySubmissionRow,
  deleteCompanyClaim,
  deleteExpiredCompanyInvitations,
  deletePendingCompanyClaimsForCompany,
  getAllCompanyWebsites,
  getDecidedCompanyClaims,
  getDecidedUnprocessedSubmissions,
  getUserProfileById,
  getVerifiedAuthEmail,
  hasCompanyOwner,
  hasSubmissionForCompany,
  insertCompanyReturningId,
  markCompanySubmissionProcessed,
  restoreArchivedCompany,
  setCompanyOwner,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import type { DbClient } from "@tech-companies-portugal/db/types";
import {
  DEFAULT_EMAIL_FROM_NOTIFICATIONS,
  emailService,
  render,
} from "@tech-companies-portugal/email";
import ClaimApprovedEmail from "@tech-companies-portugal/email/templates/claim-approved";
import SubmissionReviewedEmail from "@tech-companies-portugal/email/templates/submission-reviewed";

export type ReviewDecisionsResult = {
  /** Slugs of companies added or restored from submissions. */
  added: string[];
  /** Approved submissions whose domain was listed by then. */
  duplicates: string[];
  rejected: number;
  /** Slugs of companies that got an owner from an approved claim. */
  claimed: string[];
  /** Claims deleted without an owner (rejected, or someone else owns it). */
  dismissedClaims: number;
  expiredInvitations: number;
};

const APP_SOURCE: CompanySource = "app";

const log = (message: string) => console.log(`[review-decisions] ${message}`);

const getAccountEmail = async (
  supabase: DbClient,
  userId: string | null,
): Promise<string | null> => {
  if (!userId) return null;

  try {
    return (await getUserProfileById(supabase, userId)).email;
  } catch {
    // The account was deleted since: the submission stays, unowned.
    return null;
  }
};

/**
 * The submitter's confirmed email from Supabase Auth: what ownership is
 * decided on. Never `users.email`, which the user can edit.
 */
const getVerifiedAccountEmail = async (
  supabase: DbClient,
  userId: string,
): Promise<string | null> => {
  try {
    return await getVerifiedAuthEmail(supabase, userId);
  } catch {
    // Not known right now: the company is listed, unowned, and can be claimed.
    return null;
  }
};

/** Best effort: a failed email never undoes or repeats the decision. */
const sendReviewEmail = async (
  to: string,
  subject: string,
  template: () => ReturnType<typeof SubmissionReviewedEmail>,
) => {
  try {
    const body = await render(template());
    await emailService.sendEmail({
      to,
      from: DEFAULT_EMAIL_FROM_NOTIFICATIONS,
      subject,
      body,
    });
  } catch (error) {
    console.error("[review-decisions] review email failed", {
      recipientDomain: to.split("@")[1] ?? "unknown",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

const sendSubmissionEmail = (
  to: string,
  companyName: string,
  companySlug: string | undefined,
) =>
  sendReviewEmail(
    to,
    companySlug
      ? `${companyName} is now on Tech Companies Portugal`
      : `About your submission of ${companyName}`,
    () => SubmissionReviewedEmail({ companyName, companySlug }),
  );

/**
 * Lists an approved submission: a new row, or an archived one with the same
 * domain brought back. Returns the company's id and slug, or the listed
 * company's slug when the domain is taken.
 */
const placeApprovedSubmission = async (
  supabase: DbClient,
  submission: CompanySubmissionRow,
): Promise<
  | { kind: "listed"; id: string; slug: string }
  | { kind: "duplicate"; slug: string }
> => {
  const companies = await getAllCompanyWebsites(supabase);
  const placement = planSubmissionPlacement(submission, companies);

  if (placement.kind === "duplicate") {
    // An earlier attempt may have stopped between listing the company and
    // closing the submission. Its row then looks like someone else's: a
    // listed `app` row with this domain. Every such row has the submission
    // it came from pointing at it, so one that has none is ours.
    const listed = companies.find(
      (company) =>
        company.slug === placement.slug &&
        company.source === APP_SOURCE &&
        company.archived_at === null,
    );
    if (listed && !(await hasSubmissionForCompany(supabase, listed.id))) {
      return { kind: "listed", id: listed.id, slug: listed.slug };
    }

    return placement;
  }

  // Older submissions had a separate city field. Keep it alongside
  // selected cities unless the reviewer already mapped it to the same name.
  const legacyCity = submission.other_location?.trim();
  const locations = [...submission.locations];
  if (
    legacyCity &&
    !locations.some((city) => toFilterSlug(city) === toFilterSlug(legacyCity))
  ) {
    locations.push(legacyCity);
  }

  const [hydrated] = await hydrateCompaniesWithLogos<Company>([
    {
      slug: placement.slug,
      name: submission.name,
      description: submission.description,
      websiteUrl: submission.website_url,
      careersUrl: submission.careers_url,
      githubUrl: submission.github_url,
      categories: submission.categories,
      locations,
    },
  ]);

  const fields = {
    name: submission.name,
    description: submission.description,
    website_url: submission.website_url,
    careers_url: submission.careers_url,
    github_url: submission.github_url,
    categories: submission.categories,
    locations,
    // A restored row comes from this submission now.
    source: APP_SOURCE,
    logo_url: hydrated?.logoUrl ?? null,
  };

  if (placement.kind === "restore") {
    await restoreArchivedCompany(supabase, placement.id, fields);
    return { kind: "listed", id: placement.id, slug: placement.slug };
  }

  const inserted = await insertCompanyReturningId(supabase, {
    ...fields,
    slug: placement.slug,
  });

  return { kind: "listed", ...inserted };
};

const applySubmissionDecisions = async (
  supabase: DbClient,
  result: ReviewDecisionsResult,
) => {
  for (const submission of await getDecidedUnprocessedSubmissions(supabase)) {
    const accountEmail = await getAccountEmail(
      supabase,
      submission.submitted_by,
    );
    // The email given with the submission, else the submitter's account.
    const recipient = submission.submitter_email ?? accountEmail;

    if (submission.status !== "approved") {
      const marked = await markCompanySubmissionProcessed(
        supabase,
        submission.id,
        { status: "rejected", companyId: null },
      );
      // Another run closed it, and emailed.
      if (!marked) continue;
      result.rejected++;
      log(`rejected ${submission.name} (${submission.website_domain})`);

      if (recipient)
        await sendSubmissionEmail(recipient, submission.name, undefined);
      continue;
    }

    const placed = await placeApprovedSubmission(supabase, submission);

    if (placed.kind === "duplicate") {
      const marked = await markCompanySubmissionProcessed(
        supabase,
        submission.id,
        { status: "rejected", companyId: null },
      );
      // Another run listed it and closed the submission, and emailed.
      if (!marked) continue;
      result.duplicates.push(placed.slug);
      log(`duplicate ${submission.name}: already listed as ${placed.slug}`);

      if (recipient)
        await sendSubmissionEmail(recipient, submission.name, undefined);
      continue;
    }

    // A submitter at the company's own domain owns the listing at once.
    // Before the submission is closed: were this to fail after, the retry
    // would skip the submission and the company would stay without them.
    // (A retry finds the company it listed: see `placeApprovedSubmission`.)
    const verifiedEmail = submission.submitted_by
      ? await getVerifiedAccountEmail(supabase, submission.submitted_by)
      : null;
    let ownerAdded = false;
    if (
      submission.submitted_by &&
      verifiedEmail &&
      isEmailAtCompanyDomain(verifiedEmail, submission.website_url) &&
      !(await hasCompanyOwner(supabase, placed.id))
    ) {
      await setCompanyOwner(supabase, {
        companyId: placed.id,
        userId: submission.submitted_by,
      });
      ownerAdded = true;
    }

    const marked = await markCompanySubmissionProcessed(
      supabase,
      submission.id,
      { status: "approved", companyId: placed.id },
    );
    // Another run closed it, and emailed.
    if (!marked) continue;

    result.added.push(placed.slug);
    log(`added ${placed.slug} from a submission`);
    if (ownerAdded) {
      result.claimed.push(placed.slug);
      log(`${placed.slug}: submitter is the owner`);
    }

    if (recipient)
      await sendSubmissionEmail(recipient, submission.name, placed.slug);
  }
};

const applyClaimDecisions = async (
  supabase: DbClient,
  result: ReviewDecisionsResult,
) => {
  const companies = new Map(
    (await getAllCompanyWebsites(supabase)).map((company) => [
      company.id,
      company,
    ]),
  );

  for (const claim of await getDecidedCompanyClaims(supabase)) {
    const company = companies.get(claim.company_id);

    if (
      claim.status === "approved" &&
      company &&
      company.archived_at === null &&
      !(await hasCompanyOwner(supabase, claim.company_id))
    ) {
      // The claimant may already be an editor here: a company loses its
      // owner, and keeps its editors, when the owner's account is deleted.
      // One statement adds them or promotes their editor row, so a failure
      // never leaves them with neither.
      await setCompanyOwner(supabase, {
        companyId: claim.company_id,
        userId: claim.user_id,
      });
      // Other people's pending claims on it are moot now.
      await deletePendingCompanyClaimsForCompany(supabase, claim.company_id);
      result.claimed.push(company.slug);
      log(`${company.slug}: claim approved`);
      const recipient = await getAccountEmail(supabase, claim.user_id);
      if (recipient) {
        await sendReviewEmail(
          recipient,
          `Your claim for ${company.name} was approved`,
          () =>
            ClaimApprovedEmail({
              companyName: company.name,
              companySlug: company.slug,
            }),
        );
      }
    } else {
      result.dismissedClaims++;
    }

    await deleteCompanyClaim(supabase, claim.id);
  }
};

/**
 * Applies what reviewers decided in the database since the last run:
 * approved submissions become companies (`source = 'app'`), approved claims
 * give the company its owner, and both kinds of rows are closed. Also drops
 * expired invitations. Each row is closed right after its own write, so a
 * retry carries on where the last attempt stopped.
 */
export async function applyReviewDecisions(): Promise<ReviewDecisionsResult> {
  "use step";

  const supabase = await createAdminClient();

  const result: ReviewDecisionsResult = {
    added: [],
    duplicates: [],
    rejected: 0,
    claimed: [],
    dismissedClaims: 0,
    expiredInvitations: 0,
  };

  await applySubmissionDecisions(supabase, result);
  await applyClaimDecisions(supabase, result);
  result.expiredInvitations = await deleteExpiredCompanyInvitations(supabase);

  log(
    `added=${result.added.length} duplicates=${result.duplicates.length} rejected=${result.rejected} claimed=${result.claimed.length} dismissedClaims=${result.dismissedClaims} expiredInvitations=${result.expiredInvitations}`,
  );

  return result;
}
