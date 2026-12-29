import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import { createClient } from "@tech-companies-portugal/db/server";
import { getCompanyInvitationsUseCases } from "../../../composition-root";
import type { SessionEnv } from "../../../middleware/session";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import { ErrorSchema, jsonContent } from "../../../openapi-schema-helpers";
import {
  toAcceptedInvitationResponse,
  toInvitationDetailsResponse,
} from "./mappers";
import {
  AcceptedInvitationSchema,
  InvitationDetailsSchema,
  InvitationParamsSchema,
} from "./schemas";

const notFoundError = jsonContent(ErrorSchema, "Invitation unavailable");

const getInvitationRoute = createRoute({
  method: "get",
  path: "/{invitationId}",
  request: { params: InvitationParamsSchema },
  responses: {
    200: jsonContent(InvitationDetailsSchema, "The invitation"),
    401: jsonContent(ErrorSchema, "Not signed in"),
    404: notFoundError,
  },
});

const acceptInvitationRoute = createRoute({
  method: "post",
  path: "/{invitationId}/accept",
  request: { params: InvitationParamsSchema },
  responses: {
    200: jsonContent(AcceptedInvitationSchema, "Now an editor"),
    401: jsonContent(ErrorSchema, "Not signed in"),
    404: notFoundError,
  },
});

const getVerifiedEmail = async (userId: string): Promise<string | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data?.user;
  if (error || user?.id !== userId || !user.email_confirmed_at) return null;
  return user.email?.trim().toLowerCase() || null;
};

export const invitationsApp = new OpenAPIHono<SessionEnv>({
  defaultHook: zodValidationHook,
})
  .openapi(getInvitationRoute, async (c) => {
    c.header("Cache-Control", "private, no-store");
    const verifiedEmail = await getVerifiedEmail(c.get("userId"));
    const companyInvitationsUseCases = await getCompanyInvitationsUseCases();
    const invitation =
      await companyInvitationsUseCases.getCompanyInvitationUseCase(
        c.req.valid("param").invitationId,
        verifiedEmail,
      );
    return c.json(toInvitationDetailsResponse(invitation), 200);
  })
  .openapi(acceptInvitationRoute, async (c) => {
    const userId = c.get("userId");
    const verifiedEmail = await getVerifiedEmail(userId);

    const companyInvitationsUseCases = await getCompanyInvitationsUseCases();
    const accepted =
      await companyInvitationsUseCases.acceptCompanyInvitationUseCase(
        userId,
        c.req.valid("param").invitationId,
        verifiedEmail,
      );
    return c.json(toAcceptedInvitationResponse(accepted), 200);
  });
