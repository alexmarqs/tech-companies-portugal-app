import type { DbClient, Tables } from "../types";

export type PushSubscriptionRow = Tables<"push_subscriptions">;

export type PushTarget = Pick<
  PushSubscriptionRow,
  "id" | "endpoint" | "p256dh" | "auth"
>;

const PAGE_SIZE = 1000;

/** Upserts on endpoint: a browser signing in as another user moves the row. */
export const upsertPushSubscription = async (
  supabase: DbClient,
  row: {
    user_id: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    user_agent: string | null;
  },
): Promise<void> => {
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert(
      { ...row, updated_at: new Date().toISOString() },
      { onConflict: "endpoint" },
    );

  if (error) throw error;
};

export const deletePushSubscription = async (
  supabase: DbClient,
  { userId, endpoint }: { userId: string; endpoint: string },
): Promise<void> => {
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", userId)
    .eq("endpoint", endpoint);

  if (error) throw error;
};

export const deletePushSubscriptionsForUser = async (
  supabase: DbClient,
  userId: string,
): Promise<void> => {
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", userId);

  if (error) throw error;
};

export const countPushSubscriptionsForUser = async (
  supabase: DbClient,
  userId: string,
): Promise<number> => {
  const { count, error } = await supabase
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) throw error;

  return count ?? 0;
};

export const hasPushSubscription = async (
  supabase: DbClient,
  { userId, endpoint }: { userId: string; endpoint: string },
): Promise<boolean> => {
  const { count, error } = await supabase
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("endpoint", endpoint);

  if (error) throw error;

  return (count ?? 0) > 0;
};

/** Every subscription, paged because PostgREST caps rows per request. */
export const getAllPushTargets = async (
  supabase: DbClient,
): Promise<PushTarget[]> => {
  const targets: PushTarget[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;

    targets.push(...data);

    if (data.length < PAGE_SIZE) return targets;
  }
};

export const deletePushSubscriptionsByIds = async (
  supabase: DbClient,
  ids: string[],
): Promise<void> => {
  if (ids.length === 0) return;

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .in("id", ids);

  if (error) throw error;
};
