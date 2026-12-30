import { z } from "@hono/zod-openapi";
import { SubmissionFieldsSchema } from "../../company-fields";

export const SubmitCompanyBodySchema = SubmissionFieldsSchema.openapi(
  "CompanySubmissionRequest",
);

export const SubmissionResponseSchema = z
  .object({
    data: z.object({
      id: z.uuid(),
      status: z.literal("pending"),
      createdAt: z.iso.datetime({ offset: true }),
    }),
  })
  .openapi("CompanySubmissionResponse");
