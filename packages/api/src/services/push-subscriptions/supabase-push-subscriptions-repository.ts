import {
  countPushSubscriptionsForUser,
  deletePushSubscription,
  deletePushSubscriptionsForUser,
  hasPushSubscription,
  upsertPushSubscription,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { PushSubscriptionsRepository } from "./types";

const ADAPTER = "SupabasePushSubscriptionsRepository";

const MAX_USER_AGENT_LENGTH = 256;

export const createSupabasePushSubscriptionsRepository =
  (): PushSubscriptionsRepository => ({
    upsert: (userId, { endpoint, p256dh, auth, userAgent }) =>
      withAdapterError(ADAPTER, "upserting push subscription", async () =>
        upsertPushSubscription(await createAdminClient(), {
          user_id: userId,
          endpoint,
          p256dh,
          auth,
          user_agent: userAgent?.slice(0, MAX_USER_AGENT_LENGTH) ?? null,
        }),
      ),

    delete: (userId, endpoint) =>
      withAdapterError(ADAPTER, "deleting push subscription", async () =>
        deletePushSubscription(await createAdminClient(), {
          userId,
          endpoint,
        }),
      ),

    deleteAll: (userId) =>
      withAdapterError(ADAPTER, "deleting push subscriptions", async () =>
        deletePushSubscriptionsForUser(await createAdminClient(), userId),
      ),

    count: (userId) =>
      withAdapterError(ADAPTER, "counting push subscriptions", async () =>
        countPushSubscriptionsForUser(await createAdminClient(), userId),
      ),

    exists: (userId, endpoint) =>
      withAdapterError(ADAPTER, "checking push subscription", async () =>
        hasPushSubscription(await createAdminClient(), {
          userId,
          endpoint,
        }),
      ),
  });
