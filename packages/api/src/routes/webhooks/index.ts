import { Hono } from "hono";
import { getFeaturedUseCases } from "../../composition-root";

/**
 * Mounted at `/api/webhooks`: calls from payment providers. No session, no
 * CSRF, no CORS: each request proves itself with the provider's signature,
 * checked against the raw body before anything is parsed.
 *
 * Answers 200 for anything valid, including events we ignore, so the provider
 * stops retrying; 403 for a bad signature; 500 (from the shared error
 * handler) when applying fails, so the provider retries later.
 */
export const webhooksApp = new Hono().post("/stripe", async (c) => {
  const body = await c.req.text();
  const headers = Object.fromEntries(c.req.raw.headers.entries());

  const featuredUseCases = await getFeaturedUseCases();
  const result = await featuredUseCases.receivePaymentWebhookUseCase(
    body,
    headers,
  );

  if (result === "invalid") {
    return c.json(
      { error: { code: "invalid_signature", message: "Invalid webhook." } },
      403,
    );
  }

  return c.body(null, 200);
});
