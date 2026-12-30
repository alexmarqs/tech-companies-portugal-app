import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import {
  type OptionalSessionEnv,
  type SessionEnv,
  withOptionalSession,
  withRequireSession,
} from "../../middleware/session";
import { zodValidationHook } from "../../middleware/zod-validation-hook";
import { apiKeysApp } from "./api-keys";
import { companiesApp } from "./companies";
import { featuredApp } from "./featured";
import { invitationsApp } from "./invitations";
import { meApp } from "./me";
import { pushSubscriptionsApp } from "./push-subscriptions";
import { submissionsApp } from "./submissions";

/**
 * The only internal routes a signed-out visitor may call. Everything else
 * requires a session, so a new route is protected unless it is listed here.
 */
const OPTIONAL_SESSION_ROUTES: { method: string; path: RegExp }[] = [
  { method: "POST", path: /^\/api\/internal\/submissions\/?$/ },
  { method: "GET", path: /^\/api\/internal\/featured\/?$/ },
  { method: "GET", path: /^\/api\/internal\/featured\/[^/]+\/?$/ },
  { method: "POST", path: /^\/api\/internal\/featured\/[^/]+\/checkout\/?$/ },
];

const isOptionalSessionRoute = (method: string, path: string) =>
  OPTIONAL_SESSION_ROUTES.some(
    (route) => route.method === method && route.path.test(path),
  );

/**
 * Routes for the web app only: session auth, same origin, no CORS. A separate
 * app from v1, so its routes never reach the public OpenAPI document; it has
 * its own registry if an internal spec is ever needed. Handlers use the admin
 * client, which bypasses RLS, so every query must be scoped by the session's
 * `userId`.
 */
const internal = new OpenAPIHono<SessionEnv>({
  defaultHook: zodValidationHook,
});

// Defaults include Cross-Origin-Resource-Policy: same-origin, so other sites
// can't embed these cookie-authenticated responses (unlike v1's cross-origin).
internal.use("*", secureHeaders());
internal.use("*", csrf());
// The optional-session sub-apps type `userId` as possibly missing.
internal.use("*", (c, next) =>
  isOptionalSessionRoute(c.req.method, c.req.path)
    ? withOptionalSession(c as unknown as Context<OptionalSessionEnv>, next)
    : withRequireSession(c, next),
);

// Internal spec, if ever needed: serve it outside production only. Here, after
// requireSession, it needs a signed-in session; above it, it is open in dev.
// if (process.env.NODE_ENV !== "production") {
//   internal.doc31("/openapi.json", {
//     openapi: "3.1.0",
//     info: { title: "Internal API", version: "0" },
//   });
// }

// Chained so `InternalApp` carries every route's types for `hc`.
export const internalApp = internal
  .route("/api-keys", apiKeysApp)
  .route("/me", meApp)
  .route("/push-subscriptions", pushSubscriptionsApp)
  .route("/companies", companiesApp)
  .route("/submissions", submissionsApp)
  .route("/invitations", invitationsApp)
  .route("/featured", featuredApp);

export type InternalApp = typeof internalApp;
