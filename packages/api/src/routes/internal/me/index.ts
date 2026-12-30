import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import {
  getCompanyClaimsUseCases,
  getCompanyMembersUseCases,
  getCompanySubmissionsUseCases,
  getUsersUseCases,
} from "../../../composition-root";
import type { SessionEnv } from "../../../middleware/session";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import {
  ErrorSchema,
  jsonBody,
  jsonContent,
} from "../../../openapi-schema-helpers";
import { toCompanySubmissionResponse } from "../submissions/mappers";
import { CompanySubmissionSchema } from "../submissions/schemas";
import {
  toNotificationSettingResponse,
  toUserCompaniesResponse,
  toUserProfileResponse,
} from "./mappers";
import {
  NotificationSettingSchema,
  UpdateUserProfileBodySchema,
  UpsertNotificationSettingBodySchema,
  UserCompaniesSchema,
  UserProfileSchema,
} from "./schemas";

const unauthorizedError = jsonContent(ErrorSchema, "Not signed in");
const validationError = jsonContent(ErrorSchema, "Invalid request");

const getProfileRoute = createRoute({
  method: "get",
  path: "/",
  responses: {
    200: jsonContent(UserProfileSchema, "The signed-in user's profile"),
    401: unauthorizedError,
  },
});

const updateProfileRoute = createRoute({
  method: "patch",
  path: "/",
  request: jsonBody(UpdateUserProfileBodySchema),
  responses: {
    204: { description: "Updated" },
    400: validationError,
    401: unauthorizedError,
  },
});

const deleteAccountRoute = createRoute({
  method: "delete",
  path: "/",
  responses: {
    204: { description: "Account deleted" },
    401: unauthorizedError,
  },
});

const listNotificationSettingsRoute = createRoute({
  method: "get",
  path: "/notification-settings",
  responses: {
    200: jsonContent(
      z.array(NotificationSettingSchema),
      "The signed-in user's notification settings",
    ),
    401: unauthorizedError,
  },
});

const upsertNotificationSettingRoute = createRoute({
  method: "put",
  path: "/notification-settings",
  request: jsonBody(UpsertNotificationSettingBodySchema),
  responses: {
    200: jsonContent(NotificationSettingSchema, "The saved setting"),
    400: validationError,
    401: unauthorizedError,
  },
});

const listSubmissionsRoute = createRoute({
  method: "get",
  path: "/submissions",
  responses: {
    200: jsonContent(
      z.array(CompanySubmissionSchema),
      "Companies the user submitted while signed in, newest first",
    ),
    401: unauthorizedError,
  },
});

const listCompaniesRoute = createRoute({
  method: "get",
  path: "/companies",
  responses: {
    200: jsonContent(
      UserCompaniesSchema,
      "Companies the user belongs to, and their pending claims",
    ),
    401: unauthorizedError,
  },
});

export const meApp = new OpenAPIHono<SessionEnv>({
  defaultHook: zodValidationHook,
})
  .openapi(getProfileRoute, async (c) => {
    const usersUseCases = await getUsersUseCases();
    const profile = await usersUseCases.getProfileUseCase(c.get("userId"));
    return c.json(toUserProfileResponse(profile), 200);
  })
  .openapi(updateProfileRoute, async (c) => {
    const usersUseCases = await getUsersUseCases();
    await usersUseCases.updateProfileUseCase(
      c.get("userId"),
      c.req.valid("json"),
    );
    return c.body(null, 204);
  })
  .openapi(deleteAccountRoute, async (c) => {
    const usersUseCases = await getUsersUseCases();
    await usersUseCases.deleteAccountUseCase(c.get("userId"));
    return c.body(null, 204);
  })
  .openapi(listNotificationSettingsRoute, async (c) => {
    const usersUseCases = await getUsersUseCases();
    const settings = await usersUseCases.listNotificationSettingsUseCase(
      c.get("userId"),
    );
    return c.json(settings.map(toNotificationSettingResponse), 200);
  })
  .openapi(upsertNotificationSettingRoute, async (c) => {
    const usersUseCases = await getUsersUseCases();
    const setting = await usersUseCases.upsertNotificationSettingUseCase(
      c.get("userId"),
      c.req.valid("json"),
    );
    return c.json(toNotificationSettingResponse(setting), 200);
  })
  .openapi(listSubmissionsRoute, async (c) => {
    const companySubmissionsUseCases = await getCompanySubmissionsUseCases();
    const submissions =
      await companySubmissionsUseCases.listUserSubmissionsUseCase(
        c.get("userId"),
      );
    return c.json(submissions.map(toCompanySubmissionResponse), 200);
  })
  .openapi(listCompaniesRoute, async (c) => {
    const userId = c.get("userId");
    const companyClaimsUseCases = await getCompanyClaimsUseCases();
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const [memberships, claims] = await Promise.all([
      companyMembersUseCases.listUserCompaniesUseCase(userId),
      companyClaimsUseCases.listUserClaimsUseCase(userId),
    ]);
    return c.json(toUserCompaniesResponse({ memberships, claims }), 200);
  });
