import {
  countActiveApiKeysForUser,
  deleteInactiveApiKey,
  getActiveApiKeyByHash,
  getApiKeysForUser,
  insertApiKey,
  markApiKeyUsed,
  revokeApiKey,
  revokeApiKeysForUser,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { ApiKeysRepository } from "./types";

const ADAPTER = "SupabaseApiKeysRepository";

export const createSupabaseApiKeysRepository = (): ApiKeysRepository => ({
  findActiveByHash: (keyHash) =>
    withAdapterError(ADAPTER, "finding API key", async () => {
      const row = await getActiveApiKeyByHash(
        await createAdminClient(),
        keyHash,
      );
      if (!row) return null;

      return {
        id: row.id,
        userId: row.user_id,
        keyPrefix: row.key_prefix,
        permission: row.permission,
        rateLimitPerMinute: row.rate_limit_per_minute,
        expiresAt: row.expires_at,
      };
    }),

  listForUser: (userId) =>
    withAdapterError(ADAPTER, "listing API keys", async () =>
      getApiKeysForUser(await createAdminClient(), userId),
    ),

  countActiveForUser: (userId) =>
    withAdapterError(ADAPTER, "counting active API keys", async () =>
      countActiveApiKeysForUser(await createAdminClient(), userId),
    ),

  markUsed: (id) =>
    withAdapterError(ADAPTER, "marking API key used", async () =>
      markApiKeyUsed(await createAdminClient(), id),
    ),

  insert: (apiKey) =>
    withAdapterError(ADAPTER, "inserting API key", async () => {
      const { id } = await insertApiKey(await createAdminClient(), {
        user_id: apiKey.userId,
        name: apiKey.name,
        key_prefix: apiKey.keyPrefix,
        key_hash: apiKey.keyHash,
        permission: apiKey.permission,
        rate_limit_per_minute: apiKey.rateLimitPerMinute,
        expires_at: apiKey.expiresAt,
      });
      return { id };
    }),

  revoke: (input) =>
    withAdapterError(ADAPTER, "revoking API key", async () =>
      revokeApiKey(await createAdminClient(), input),
    ),

  deleteInactive: (input) =>
    withAdapterError(ADAPTER, "deleting API key", async () =>
      deleteInactiveApiKey(await createAdminClient(), input),
    ),

  revokeAllForUser: (userId) =>
    withAdapterError(ADAPTER, "revoking all API keys for user", async () =>
      revokeApiKeysForUser(await createAdminClient(), userId),
    ),
});
