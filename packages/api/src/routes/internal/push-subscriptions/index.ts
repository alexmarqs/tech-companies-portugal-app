import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import { getPushSubscriptionsUseCases } from "../../../composition-root";
import type { SessionEnv } from "../../../middleware/session";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import {
  ErrorSchema,
  jsonBody,
  jsonContent,
} from "../../../openapi-schema-helpers";
import { toPushSubscriptionStatusResponse } from "./mappers";
import {
  PushEndpointBodySchema,
  PushStatusBodySchema,
  PushSubscriptionBodySchema,
  PushSubscriptionStatusSchema,
} from "./schemas";

const unauthorizedError = jsonContent(ErrorSchema, "Not signed in");
const validationError = jsonContent(ErrorSchema, "Invalid request");

const pushStatusRoute = createRoute({
  method: "post",
  path: "/status",
  request: jsonBody(PushStatusBodySchema),
  responses: {
    200: jsonContent(
      PushSubscriptionStatusSchema,
      "Whether this browser is registered, and how many others are",
    ),
    400: validationError,
    401: unauthorizedError,
  },
});

const savePushSubscriptionRoute = createRoute({
  method: "put",
  path: "/",
  request: jsonBody(PushSubscriptionBodySchema),
  responses: {
    204: { description: "Saved" },
    400: validationError,
    401: unauthorizedError,
    409: jsonContent(ErrorSchema, "Too many browsers registered"),
  },
});

const deletePushSubscriptionRoute = createRoute({
  method: "delete",
  path: "/",
  request: jsonBody(PushEndpointBodySchema),
  responses: {
    204: { description: "Removed" },
    400: validationError,
    401: unauthorizedError,
  },
});

const deleteAllPushSubscriptionsRoute = createRoute({
  method: "delete",
  path: "/all",
  responses: {
    204: { description: "All removed" },
    401: unauthorizedError,
  },
});

export const pushSubscriptionsApp = new OpenAPIHono<SessionEnv>({
  defaultHook: zodValidationHook,
})
  .openapi(pushStatusRoute, async (c) => {
    const { endpoint } = c.req.valid("json");
    const pushSubscriptionsUseCases = await getPushSubscriptionsUseCases();
    const status = await pushSubscriptionsUseCases.getPushStatusUseCase(
      c.get("userId"),
      endpoint,
    );
    return c.json(toPushSubscriptionStatusResponse(status), 200);
  })
  .openapi(savePushSubscriptionRoute, async (c) => {
    const { endpoint, keys } = c.req.valid("json");
    const pushSubscriptionsUseCases = await getPushSubscriptionsUseCases();
    await pushSubscriptionsUseCases.subscribePushUseCase(c.get("userId"), {
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      userAgent: c.req.header("user-agent"),
    });
    return c.body(null, 204);
  })
  .openapi(deletePushSubscriptionRoute, async (c) => {
    const pushSubscriptionsUseCases = await getPushSubscriptionsUseCases();
    await pushSubscriptionsUseCases.unsubscribePushUseCase(
      c.get("userId"),
      c.req.valid("json").endpoint,
    );
    return c.body(null, 204);
  })
  .openapi(deleteAllPushSubscriptionsRoute, async (c) => {
    const pushSubscriptionsUseCases = await getPushSubscriptionsUseCases();
    await pushSubscriptionsUseCases.unsubscribeAllPushUseCase(c.get("userId"));
    return c.body(null, 204);
  });
