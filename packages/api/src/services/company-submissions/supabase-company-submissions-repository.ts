import {
  getCompanySubmissionsByUser,
  hasUnprocessedSubmissionForDomain,
  insertCompanySubmission,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { CompanySubmissionsRepository } from "./types";

const ADAPTER = "SupabaseCompanySubmissionsRepository";

export const createSupabaseCompanySubmissionsRepository =
  (): CompanySubmissionsRepository => ({
    create: (submission) =>
      withAdapterError(ADAPTER, "creating submission", async () => {
        const row = await insertCompanySubmission(await createAdminClient(), {
          name: submission.name,
          website_url: submission.websiteUrl,
          website_domain: submission.websiteDomain,
          description: submission.description,
          categories: submission.categories,
          locations: submission.locations,
          suggested_categories: submission.suggestedCategories,
          suggested_locations: submission.suggestedLocations,
          other_location: submission.otherLocation,
          careers_url: submission.careersUrl,
          github_url: submission.githubUrl,
          submitter_email: submission.submitterEmail,
          submitted_by: submission.submittedBy,
        });
        return { id: row.id, createdAt: row.created_at };
      }),

    listForUser: (userId) =>
      withAdapterError(ADAPTER, "listing submissions", async () =>
        getCompanySubmissionsByUser(await createAdminClient(), userId),
      ),

    hasOpenForDomain: (websiteDomain) =>
      withAdapterError(ADAPTER, "checking submissions", async () =>
        hasUnprocessedSubmissionForDomain(
          await createAdminClient(),
          websiteDomain,
        ),
      ),
  });
