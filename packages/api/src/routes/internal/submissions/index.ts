import { randomUUID } from "node:crypto";
import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import { getCompanySubmissionsUseCases } from "../../../composition-root";
import { getClientIp } from "../../../lib/client-ip";
import type { OptionalSessionEnv } from "../../../middleware/session";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import {
  ErrorSchema,
  jsonBody,
  jsonContent,
} from "../../../openapi-schema-helpers";
import { toSubmittedCompanyResponse } from "./mappers";
import { SubmitCompanyBodySchema, SubmittedCompanySchema } from "./schemas";

const submitCompanyRoute = createRoute({
  method: "post",
  path: "/",
  request: jsonBody(SubmitCompanyBodySchema),
  responses: {
    201: jsonContent(SubmittedCompanySchema, "Submitted for review"),
    400: jsonContent(ErrorSchema, "Invalid request"),
    409: jsonContent(ErrorSchema, "Already listed or under review"),
    429: jsonContent(ErrorSchema, "Too many submissions"),
  },
});

/** Mounted at `/submissions`; open to signed-out visitors. */
export const submissionsApp = new OpenAPIHono<OptionalSessionEnv>({
  defaultHook: zodValidationHook,
}).openapi(submitCompanyRoute, async (c) => {
  const { homepage, ...input } = c.req.valid("json");

  // Honeypot filled: a bot. Same answer as a real submission, nothing stored.
  if (homepage) {
    return c.json(
      toSubmittedCompanyResponse({
        id: randomUUID(),
        status: "pending",
        createdAt: new Date().toISOString(),
      }),
      201,
    );
  }

  const ip = getClientIp(
    c.req.header("x-forwarded-for"),
    c.req.header("x-real-ip"),
  );

  const companySubmissionsUseCases = await getCompanySubmissionsUseCases();
  const submitted = await companySubmissionsUseCases.submitCompanyUseCase(
    input,
    { submittedBy: c.get("userId") ?? null, rateLimitKey: `ip:${ip}` },
  );

  return c.json(toSubmittedCompanyResponse(submitted), 201);
});
