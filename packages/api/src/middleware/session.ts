import { createClient } from "@tech-companies-portugal/db/server";
import { createMiddleware } from "hono/factory";
import { errorBody } from "../lib/api-error";

export type SessionEnv = { Variables: { userId: string } };

/** Routes open to signed-out visitors: `userId` is set only when signed in. */
export type OptionalSessionEnv = { Variables: { userId?: string } };

/** The signed-in user's id from the request's Supabase cookies, or null. */
const readSessionUserId = async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  return (error ? null : data?.claims.sub) ?? null;
};

/**
 * Web-app session auth for internal routes. Reads the Supabase auth cookies of
 * the current Next.js request (the API is mounted in a Next route handler).
 *
 * This relies on the API sharing the web app's origin and Next process: the
 * browser sends the session cookies on same-origin `fetch` by default, and
 * `next/headers` can read them. `getClaims()` verifies the JWT signature, so
 * `sub` is trusted.
 *
 * If the API ever moves to its own origin (e.g. `api.` subdomain), switch to a
 * Bearer token rather than sharing cookies: the client sends
 * `Authorization: Bearer <access_token>` from `supabase.auth.getSession()` and
 * this reads it with `getClaims(token)`. That avoids CORS with credentials, a
 * cookie domain shared across subdomains, and cross-origin CSRF allowances.
 */
export const withRequireSession = createMiddleware<SessionEnv>(
  async (c, next) => {
    const userId = await readSessionUserId();

    if (!userId) {
      return c.json(
        errorBody({ code: "unauthorized", message: "You must be signed in." }),
        401,
      );
    }

    c.set("userId", userId);

    await next();
  },
);

/** Sets `userId` when the visitor is signed in; never rejects. */
export const withOptionalSession = createMiddleware<OptionalSessionEnv>(
  async (c, next) => {
    const userId = await readSessionUserId();

    if (userId) c.set("userId", userId);

    await next();
  },
);
