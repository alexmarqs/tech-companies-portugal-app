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
import {
  type QueryKey,
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export type { PushNotificationsStatus };

export const PUSH_STATE_QUERY_KEY = ["PUSH_NOTIFICATIONS_STATE"] as const;

type OptimisticContext = {
  /** The account the change was made for, even if the session changes. */
  queryKey: QueryKey;
  previous: PushState | undefined;
};

type OptimisticMutationOptions = Pick<
  UseMutationOptions<unknown, Error, void, OptimisticContext>,
  "networkMode" | "onMutate" | "onError" | "onSettled"
>;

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
 *
 * Changes are optimistic: the cache shows the outcome at once, goes back if
 * the change fails, and is refetched either way.
 */
export const usePushNotifications = () => {
  const { userId, isAuthenticated, isLoading: isSessionLoading } = useSession();
  const queryClient = useQueryClient();
  const queryKey = [...PUSH_STATE_QUERY_KEY, userId];

  const rollBack = (context: OptimisticContext | undefined) => {
    if (context) queryClient.setQueryData(context.queryKey, context.previous);
  };

  const optimistic = (
    outcome: Partial<PushState>,
  ): OptimisticMutationOptions => ({
    // offline, fail and go back; the default would pause and look done
    networkMode: "always",
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PushState>(queryKey);
      if (previous) {
        queryClient.setQueryData<PushState>(queryKey, {
          ...previous,
          ...outcome,
        });
      }
      return { queryKey, previous };
    },
    onError: (_error, _variables, context) => rollBack(context),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const stateQuery = useQuery({
    queryKey,
    queryFn: () => readPushState(isAuthenticated),
    enabled: !isSessionLoading,
    // permission or another tab may have changed while this one was away
    refetchOnWindowFocus: true,
    staleTime: 0,
    meta: { errorMessage: "Failed to get push notification status" },
  });

  const enableMutation = useMutation({
    /** Resolves to whether push was enabled. */
    mutationFn: async (): Promise<boolean> => {
      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) throw new Error("Push notifications unavailable");
      // before any slow await, so the prompt opens inside the click (iOS)
      const permission = await Notification.requestPermission();
      // dismissed or denied: a normal no-op, the refetch shows the new status
      if (permission !== "granted") return false;
      try {
        const subscription = await subscribeThisBrowser(vapidPublicKey);
        await savePushSubscription(subscription.toJSON());
        return true;
      } catch (error) {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          return false;
        }
        throw error;
      }
    },
    ...optimistic({
      permission: "granted",
      hasLocalSubscription: true,
      thisBrowser: true,
    }),
    onSuccess: (isEnabled, _variables, context) => {
      if (!isEnabled) rollBack(context);
    },
  });

  const disableMutation = useMutation({
    mutationFn: async () => {
      const subscription = await getCurrentSubscription();
      if (!subscription) return;
      await deletePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    },
    ...optimistic({ hasLocalSubscription: false, thisBrowser: false }),
  });

  const disableEverywhereMutation = useMutation({
    mutationFn: async () => {
      await deleteAllPushSubscriptions();
      const subscription = await getCurrentSubscription();
      await subscription?.unsubscribe();
    },
    ...optimistic({
      hasLocalSubscription: false,
      thisBrowser: false,
      otherCount: 0,
    }),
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
