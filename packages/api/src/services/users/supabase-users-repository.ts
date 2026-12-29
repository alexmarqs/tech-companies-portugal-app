import {
  deleteAuthUser,
  getNotificationSettingsByUserId,
  getUserProfileById,
  getVerifiedAuthEmail,
  updateUserProfileById,
  upsertNotificationSetting,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { UsersRepository } from "./types";

const ADAPTER = "SupabaseUsersRepository";

export const createSupabaseUsersRepository = (): UsersRepository => ({
  getProfile: (userId) =>
    withAdapterError(ADAPTER, "getting user profile", async () =>
      getUserProfileById(await createAdminClient(), userId),
    ),

  getVerifiedEmail: (userId) =>
    withAdapterError(ADAPTER, "getting verified email", async () =>
      getVerifiedAuthEmail(await createAdminClient(), userId),
    ),

  updateProfile: (userId, patch) =>
    withAdapterError(ADAPTER, "updating user profile", async () =>
      updateUserProfileById(await createAdminClient(), userId, patch),
    ),

  listNotificationSettings: (userId) =>
    withAdapterError(ADAPTER, "listing notification settings", async () =>
      getNotificationSettingsByUserId(await createAdminClient(), userId),
    ),

  upsertNotificationSetting: (userId, setting) =>
    withAdapterError(ADAPTER, "upserting notification setting", async () =>
      upsertNotificationSetting(await createAdminClient(), {
        ...setting,
        user_id: userId,
      }),
    ),

  deleteUser: (userId) =>
    withAdapterError(ADAPTER, "deleting user", async () =>
      deleteAuthUser(await createAdminClient(), userId),
    ),
});
