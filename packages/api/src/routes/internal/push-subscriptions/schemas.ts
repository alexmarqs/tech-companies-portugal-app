import { z } from "@hono/zod-openapi";

const PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
]);
const PUSH_HOST_SUFFIXES = [".push.apple.com", ".notify.windows.com"];

const isPushServiceHost = (value: string): boolean => {
  try {
    const { hostname } = new URL(value);
    return (
      PUSH_HOSTS.has(hostname) ||
      PUSH_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
    );
  } catch {
    return false;
  }
};

const PushEndpointSchema = z
  .url({ protocol: /^https$/ })
  .max(2048)
  .refine(isPushServiceHost, "Not a known push service");
const Base64UrlSchema = z
  .string()
  .max(256)
  .regex(/^[A-Za-z0-9_-]+={0,2}$/);

export const PushSubscriptionBodySchema = z.object({
  endpoint: PushEndpointSchema,
  keys: z.object({
    p256dh: Base64UrlSchema,
    auth: Base64UrlSchema,
  }),
});

export const PushEndpointBodySchema = z.object({
  endpoint: PushEndpointSchema,
});

export const PushStatusBodySchema = z.object({
  endpoint: PushEndpointSchema.optional(),
});

export const PushSubscriptionStatusSchema = z.object({
  thisBrowser: z.boolean(),
  otherCount: z.number().int().min(0),
});
