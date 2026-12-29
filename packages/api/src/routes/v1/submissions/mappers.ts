import type { z } from "@hono/zod-openapi";
import type { SubmittedCompany } from "../../../use-cases/company-submissions/types";
import type { SubmissionResponseSchema } from "./schemas";

export const toSubmissionResponse = (
  submission: SubmittedCompany,
): z.infer<typeof SubmissionResponseSchema> => ({
  data: {
    id: submission.id,
    status: submission.status,
    createdAt: submission.createdAt,
  },
});
