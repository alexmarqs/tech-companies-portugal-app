import type { DbClient } from "../types";

/** Deletes the Auth user; needs the admin (service role) client. */
export const deleteAuthUser = async (supabase: DbClient, userId: string) => {
  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) throw error;
};

/**
 * The email Supabase Auth holds for the user, lowercased, or null when it is
 * not confirmed (or the user is gone). Needs the admin client. Use this, not
 * `users.email`, for any decision: a user can write to their own `users` row.
 */
export const getVerifiedAuthEmail = async (
  supabase: DbClient,
  userId: string,
): Promise<string | null> => {
  const { data, error } = await supabase.auth.admin.getUserById(userId);
  if (error) {
    if (error.status === 404) return null;
    throw error;
  }

  const user = data.user;
  if (!user?.email_confirmed_at) return null;

  return user.email?.trim().toLowerCase() || null;
};
