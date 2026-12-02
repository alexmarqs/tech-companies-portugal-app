import {
  countPushSubscriptionsForUser,
  deletePushSubscription,
  deletePushSubscriptionsForUser,
  hasPushSubscription,
  upsertPushSubscription,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import type { PushSubscriptionsRepository } from "./types";

const MAX_USER_AGENT_LENGTH = 256;

export const createSupabasePushSubscriptionsRepository =
  (): PushSubscriptionsRepository => ({
    async upsert(userId, { endpoint, p256dh, auth, userAgent }) {
      try {
        await upsertPushSubscription(await createAdminClient(), {
          user_id: userId,
          endpoint,
          p256dh,
          auth,
          user_agent: userAgent?.slice(0, MAX_USER_AGENT_LENGTH) ?? null,
        });
      } catch (error) {
        throw new Error(
          "[SupabasePushSubscriptionsRepository] Error upserting push subscription",
          { cause: error },
        );
      }
    },

    async delete(userId, endpoint) {
      try {
        await deletePushSubscription(await createAdminClient(), {
          userId,
          endpoint,
        });
      } catch (error) {
        throw new Error(
          "[SupabasePushSubscriptionsRepository] Error deleting push subscription",
          { cause: error },
        );
      }
    },

    async deleteAll(userId) {
      try {
        await deletePushSubscriptionsForUser(await createAdminClient(), userId);
      } catch (error) {
        throw new Error(
          "[SupabasePushSubscriptionsRepository] Error deleting push subscriptions",
          { cause: error },
        );
      }
    },

    async count(userId) {
      try {
        return await countPushSubscriptionsForUser(
          await createAdminClient(),
          userId,
        );
      } catch (error) {
        throw new Error(
          "[SupabasePushSubscriptionsRepository] Error counting push subscriptions",
          { cause: error },
        );
      }
    },

    async exists(userId, endpoint) {
      try {
        return await hasPushSubscription(await createAdminClient(), {
          userId,
          endpoint,
        });
      } catch (error) {
        throw new Error(
          "[SupabasePushSubscriptionsRepository] Error checking push subscription",
          { cause: error },
        );
      }
    },
  });
