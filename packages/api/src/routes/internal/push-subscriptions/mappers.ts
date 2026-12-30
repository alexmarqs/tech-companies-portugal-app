import type { z } from "@hono/zod-openapi";
import type { PushSubscriptionStatus } from "../../../use-cases/push-subscriptions/types";
import type { PushSubscriptionStatusSchema } from "./schemas";

export const toPushSubscriptionStatusResponse = (
  status: PushSubscriptionStatus,
): z.infer<typeof PushSubscriptionStatusSchema> => ({
  thisBrowser: status.thisBrowser,
  otherCount: status.otherCount,
});
