import type { z } from "@hono/zod-openapi";
import type {
  CompanySubmissionSummary,
  SubmittedCompany,
} from "../../../use-cases/company-submissions/types";
import type {
  CompanySubmissionSchema,
  SubmittedCompanySchema,
} from "./schemas";

export const toSubmittedCompanyResponse = (
  submission: SubmittedCompany,
): z.infer<typeof SubmittedCompanySchema> => ({
  id: submission.id,
  status: submission.status,
  createdAt: submission.createdAt,
});

export const toCompanySubmissionResponse = (
  submission: CompanySubmissionSummary,
): z.infer<typeof CompanySubmissionSchema> => ({
  id: submission.id,
  name: submission.name,
  websiteUrl: submission.website_url,
  status: submission.status,
  companySlug: submission.company_slug,
  companyClaimable: submission.company_claimable,
  processedAt: submission.processed_at,
  createdAt: submission.created_at,
});
