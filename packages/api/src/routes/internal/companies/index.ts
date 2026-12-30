import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import {
  getCompanyClaimsUseCases,
  getCompanyInvitationsUseCases,
  getCompanyMembersUseCases,
} from "../../../composition-root";
import type { SessionEnv } from "../../../middleware/session";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import {
  ErrorSchema,
  jsonBody,
  jsonContent,
} from "../../../openapi-schema-helpers";
import { UploadImageFormSchema } from "../../company-fields";
import { imageBodyLimit } from "../../image-upload";
import {
  toClaimResultResponse,
  toCompanyForEditingResponse,
  toCompanyInvitationResponse,
  toCompanyTeamResponse,
  toEditableCompanyResponse,
  toLeaveCompanyResultResponse,
} from "./mappers";
import {
  ClaimCompanyBodySchema,
  ClaimResultSchema,
  CompanyForEditingSchema,
  CompanyInvitationParamsSchema,
  CompanyInvitationSchema,
  CompanyMemberParamsSchema,
  CompanySlugParamsSchema,
  CompanyTeamSchema,
  EditableCompanySchema,
  InviteEditorBodySchema,
  LeaveCompanyResultSchema,
  TransferOwnershipBodySchema,
  UpdateCompanyBodySchema,
} from "./schemas";

const unauthorizedError = jsonContent(ErrorSchema, "Not signed in");
const validationError = jsonContent(ErrorSchema, "Invalid request");
const forbiddenError = jsonContent(ErrorSchema, "Not a member, or not owner");
const notFoundError = jsonContent(ErrorSchema, "Company not found");

const params = { params: CompanySlugParamsSchema };

const claimCompanyRoute = createRoute({
  method: "post",
  path: "/{slug}/claim",
  request: { ...params, ...jsonBody(ClaimCompanyBodySchema) },
  responses: {
    200: jsonContent(ClaimResultSchema, "Approved, or waiting for review"),
    400: validationError,
    401: unauthorizedError,
    404: notFoundError,
    409: jsonContent(ErrorSchema, "Already claimed, or limit reached"),
  },
});

const getCompanyForEditingRoute = createRoute({
  method: "get",
  path: "/{slug}/edit",
  request: params,
  responses: {
    200: jsonContent(CompanyForEditingSchema, "The listing to edit"),
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const updateCompanyRoute = createRoute({
  method: "patch",
  path: "/{slug}",
  request: { ...params, ...jsonBody(UpdateCompanyBodySchema) },
  responses: {
    200: jsonContent(EditableCompanySchema, "The updated listing"),
    400: validationError,
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const uploadCoverRoute = createRoute({
  method: "put",
  path: "/{slug}/cover",
  middleware: [imageBodyLimit] as const,
  request: {
    ...params,
    body: {
      required: true,
      content: { "multipart/form-data": { schema: UploadImageFormSchema } },
    },
  },
  responses: {
    200: jsonContent(EditableCompanySchema, "The listing with its new cover"),
    400: validationError,
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const uploadLogoRoute = createRoute({
  method: "put",
  path: "/{slug}/logo",
  middleware: [imageBodyLimit] as const,
  request: {
    ...params,
    body: {
      required: true,
      content: { "multipart/form-data": { schema: UploadImageFormSchema } },
    },
  },
  responses: {
    200: jsonContent(EditableCompanySchema, "The listing with its new logo"),
    400: validationError,
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const removeLogoRoute = createRoute({
  method: "delete",
  path: "/{slug}/logo",
  request: params,
  responses: {
    200: jsonContent(EditableCompanySchema, "The listing without a logo"),
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const getCompanyTeamRoute = createRoute({
  method: "get",
  path: "/{slug}/team",
  request: params,
  responses: {
    200: jsonContent(CompanyTeamSchema, "Members and pending invitations"),
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const removeMemberRoute = createRoute({
  method: "delete",
  path: "/{slug}/members/{userId}",
  request: { params: CompanyMemberParamsSchema },
  responses: {
    204: { description: "Removed" },
    400: validationError,
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const leaveCompanyRoute = createRoute({
  method: "post",
  path: "/{slug}/leave",
  request: params,
  responses: {
    200: jsonContent(LeaveCompanyResultSchema, "Left the company"),
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const transferOwnershipRoute = createRoute({
  method: "post",
  path: "/{slug}/transfer",
  request: { ...params, ...jsonBody(TransferOwnershipBodySchema) },
  responses: {
    204: { description: "Ownership handed over" },
    400: validationError,
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

const inviteEditorRoute = createRoute({
  method: "post",
  path: "/{slug}/invitations",
  request: { ...params, ...jsonBody(InviteEditorBodySchema) },
  responses: {
    201: jsonContent(CompanyInvitationSchema, "Invitation sent"),
    400: validationError,
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
    409: jsonContent(ErrorSchema, "Already on the team, or too many"),
    429: jsonContent(ErrorSchema, "Too many invitations sent"),
  },
});

const cancelInvitationRoute = createRoute({
  method: "delete",
  path: "/{slug}/invitations/{invitationId}",
  request: { params: CompanyInvitationParamsSchema },
  responses: {
    204: { description: "Cancelled" },
    401: unauthorizedError,
    403: forbiddenError,
    404: notFoundError,
  },
});

/**
 * Mounted at `/companies`: claiming and member management. Every route acts
 * as the session user; ownership is always checked against it.
 */
export const companiesApp = new OpenAPIHono<SessionEnv>({
  defaultHook: zodValidationHook,
})
  .openapi(claimCompanyRoute, async (c) => {
    const companyClaimsUseCases = await getCompanyClaimsUseCases();
    const result = await companyClaimsUseCases.claimCompanyUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
      c.req.valid("json"),
    );
    return c.json(toClaimResultResponse(result), 200);
  })
  .openapi(getCompanyForEditingRoute, async (c) => {
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const result = await companyMembersUseCases.getCompanyForEditingUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
    );
    return c.json(toCompanyForEditingResponse(result), 200);
  })
  .openapi(updateCompanyRoute, async (c) => {
    const body = c.req.valid("json");
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const updated = await companyMembersUseCases.updateCompanyListingUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
      {
        description: body.description,
        website_url: body.websiteUrl,
        cover_url: body.coverUrl,
        careers_url: body.careersUrl,
        github_url: body.githubUrl,
        instagram_url: body.instagramUrl,
        facebook_url: body.facebookUrl,
        categories: body.categories,
        locations: body.locations,
      },
    );
    return c.json(toEditableCompanyResponse(updated), 200);
  })
  .openapi(uploadCoverRoute, async (c) => {
    const { file } = c.req.valid("form");
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const updated = await companyMembersUseCases.uploadCompanyCoverUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
      {
        image: new Uint8Array(await file.arrayBuffer()),
        contentType: file.type,
      },
    );
    return c.json(toEditableCompanyResponse(updated), 200);
  })
  .openapi(uploadLogoRoute, async (c) => {
    const { file } = c.req.valid("form");
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const updated = await companyMembersUseCases.uploadCompanyLogoUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
      new Uint8Array(await file.arrayBuffer()),
    );
    return c.json(toEditableCompanyResponse(updated), 200);
  })
  .openapi(removeLogoRoute, async (c) => {
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const updated = await companyMembersUseCases.removeCompanyLogoUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
    );
    return c.json(toEditableCompanyResponse(updated), 200);
  })
  .openapi(getCompanyTeamRoute, async (c) => {
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const team = await companyMembersUseCases.getCompanyTeamUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
    );
    return c.json(toCompanyTeamResponse(team), 200);
  })
  .openapi(removeMemberRoute, async (c) => {
    const { slug, userId } = c.req.valid("param");
    const companyMembersUseCases = await getCompanyMembersUseCases();
    await companyMembersUseCases.removeCompanyMemberUseCase(
      c.get("userId"),
      slug,
      userId,
    );
    return c.body(null, 204);
  })
  .openapi(leaveCompanyRoute, async (c) => {
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const result = await companyMembersUseCases.leaveCompanyUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
    );
    return c.json(toLeaveCompanyResultResponse(result), 200);
  })
  .openapi(transferOwnershipRoute, async (c) => {
    const companyMembersUseCases = await getCompanyMembersUseCases();
    await companyMembersUseCases.transferCompanyOwnershipUseCase(
      c.get("userId"),
      c.req.valid("param").slug,
      c.req.valid("json").userId,
    );
    return c.body(null, 204);
  })
  .openapi(inviteEditorRoute, async (c) => {
    const companyInvitationsUseCases = await getCompanyInvitationsUseCases();
    const invitation =
      await companyInvitationsUseCases.inviteCompanyEditorUseCase(
        c.get("userId"),
        c.req.valid("param").slug,
        c.req.valid("json").email,
      );
    return c.json(toCompanyInvitationResponse(invitation), 201);
  })
  .openapi(cancelInvitationRoute, async (c) => {
    const { slug, invitationId } = c.req.valid("param");
    const companyInvitationsUseCases = await getCompanyInvitationsUseCases();
    await companyInvitationsUseCases.cancelCompanyInvitationUseCase(
      c.get("userId"),
      slug,
      invitationId,
    );
    return c.body(null, 204);
  });
