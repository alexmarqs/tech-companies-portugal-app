import { z } from "@hono/zod-openapi";
import { SubmissionFieldsSchema } from "../../company-fields";

/**
 * The submit form's body. `homepage` is a honeypot: the form hides it, so
 * only bots fill it in, and the route then pretends to succeed.
 */
export const SubmitCompanyBodySchema = SubmissionFieldsSchema.extend({
  homepage: z.string().max(500).optional(),
});

export const SubmittedCompanySchema = z.object({
  id: z.uuid(),
  status: z.literal("pending"),
  createdAt: z.string(),
});

export const CompanySubmissionSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  websiteUrl: z.string(),
  status: z.enum(["pending", "approved", "rejected"]),
  /** Set when the company was added to the directory. */
  companySlug: z.string().nullable(),
  /** True while the listed company has no owner. */
  companyClaimable: z.boolean(),
  processedAt: z.string().nullable(),
  createdAt: z.string(),
});
