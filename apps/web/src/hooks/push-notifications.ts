import {
  deleteAllPushSubscriptions,
  deletePushSubscription,
  getPushStatus,
  savePushSubscription,
} from "@/lib/api/push-subscriptions";
import { useSession } from "@/lib/contexts/SessionContext";
import {
  getCurrentSubscription,
  readPushEnvironment,
  subscribeThisBrowser,
} from "@/lib/push/browser";
import {
  type PushNotificationsStatus,
  type PushState,
  toStatus,
} from "@/lib/push/status";
import { getPushSupport } from "@/lib/push/support";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type { PushNotificationsStatus };

export const PUSH_STATE_QUERY_KEY = ["PUSH_NOTIFICATIONS_STATE"] as const;

const readPushState = async (isAuthenticated: boolean): Promise<PushState> => {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const environment = readPushEnvironment();
  const support = vapidPublicKey ? getPushSupport(environment) : "unsupported";
  const empty = {
    support,
    permission: environment.permission,
    hasLocalSubscription: false,
    thisBrowser: false,
    otherCount: 0,
  };
  if (support === "unsupported" || support === "needs-install") return empty;

  const subscription = await getCurrentSubscription();
  // signed-out visitors never hit the API
  if (!isAuthenticated) {
    return { ...empty, hasLocalSubscription: subscription !== null };
  }
  const { thisBrowser, otherCount } = await getPushStatus(
    subscription?.endpoint,
  );
  return {
    ...empty,
    hasLocalSubscription: subscription !== null,
    thisBrowser,
    otherCount,
  };
};

/**
 * Status for signed-out callers: `loading` while the session loads, then
 * `unsupported` / `needs-install` / `blocked` when they apply, else `off`.
 * No server call and no toast for them.
 */
export const usePushNotifications = () => {
  const { userId, isAuthenticated, isLoading: isSessionLoading } = useSession();
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: PUSH_STATE_QUERY_KEY });

  const stateQuery = useQuery({
    queryKey: [...PUSH_STATE_QUERY_KEY, userId],
    queryFn: () => readPushState(isAuthenticated),
    enabled: !isSessionLoading,
    // permission or another tab may have changed while this one was away
    refetchOnWindowFocus: true,
    staleTime: 0,
    meta: { errorMessage: "Failed to get push notification status" },
  });

  const enableMutation = useMutation({
    mutationFn: async () => {
      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) throw new Error("Push notifications unavailable");
      // first await, so the prompt opens inside the click (iOS needs that)
      const permission = await Notification.requestPermission();
      // dismissed or denied: a normal no-op, the refetch shows the new status
      if (permission !== "granted") return;
      try {
        const subscription = await subscribeThisBrowser(vapidPublicKey);
        await savePushSubscription(subscription.toJSON());
      } catch (error) {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          return;
        }
        throw error;
      }
    },
    onSettled: refresh,
  });

  const disableMutation = useMutation({
    mutationFn: async () => {
      const subscription = await getCurrentSubscription();
      if (!subscription) return;
      await deletePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    },
    onSettled: refresh,
  });

  const disableEverywhereMutation = useMutation({
    mutationFn: async () => {
      await deleteAllPushSubscriptions();
      const subscription = await getCurrentSubscription();
      await subscription?.unsubscribe();
    },
    onSettled: refresh,
  });

  return {
    status: toStatus({
      isSessionLoading,
      isAuthenticated,
      isError: stateQuery.isError,
      state: stateQuery.data,
    }),
    otherCount: stateQuery.data?.otherCount ?? 0,
    enable: () => enableMutation.mutateAsync(),
    disable: () => disableMutation.mutateAsync(),
    disableEverywhere: () => disableEverywhereMutation.mutateAsync(),
    isPending:
      enableMutation.isPending ||
      disableMutation.isPending ||
      disableEverywhereMutation.isPending,
  };
};
