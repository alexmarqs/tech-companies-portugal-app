import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import { getCompanySubmissionsUseCases } from "../../../composition-root";
import type { ApiKeyEnv } from "../../../middleware/api-key";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import {
  ErrorSchema,
  jsonBody,
  jsonContent,
} from "../../../openapi-schema-helpers";
import { protectedErrors, validationError } from "../responses";
import { toSubmissionResponse } from "./mappers";
import { SubmissionResponseSchema, SubmitCompanyBodySchema } from "./schemas";

const submitCompanyRoute = createRoute({
  method: "post",
  path: "/",
  operationId: "submitCompany",
  summary: "Submit a company",
  description: [
    "Proposes a company for the directory.",
    "",
    "Send existing values by name or slug in `categories` and `locations`.",
    "Use `suggestedCategories` and `suggestedLocations` for values missing from",
    "the directory. Provide at least one category and city across the fields.",
    "Submissions are limited to 5 per hour per API key, and to 5 waiting for",
    "review at once per account (409 with `limit_reached`).",
  ].join("\n"),
  tags: ["Submissions"],
  request: jsonBody(SubmitCompanyBodySchema),
  responses: {
    201: jsonContent(SubmissionResponseSchema, "Submitted for review"),
    400: validationError,
    409: jsonContent(
      ErrorSchema,
      "The company is already listed or waiting for review, or the account has too many waiting",
    ),
    ...protectedErrors,
  },
});

/** Mounted at `/submissions`. */
export const submissionsApp = new OpenAPIHono<ApiKeyEnv>({
  defaultHook: zodValidationHook,
}).openapi(submitCompanyRoute, async (c) => {
  const apiKey = c.get("apiKey");

  const companySubmissionsUseCases = await getCompanySubmissionsUseCases();
  const submitted = await companySubmissionsUseCases.submitCompanyUseCase(
    c.req.valid("json"),
    { submittedBy: apiKey.userId, rateLimitKey: `key:${apiKey.id}` },
  );

  return c.json(toSubmissionResponse(submitted), 201);
});
