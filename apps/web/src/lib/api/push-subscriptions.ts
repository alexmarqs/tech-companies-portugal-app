import { internalApi, throwApiError } from "./internal-client";

const pushSubscriptionsApiClient = internalApi["push-subscriptions"];

export type PushStatus = { thisBrowser: boolean; otherCount: number };

export const getPushStatus = async (endpoint?: string): Promise<PushStatus> => {
  const response = await pushSubscriptionsApiClient.status.$post({
    json: { endpoint },
  });
  if (response.status !== 200) {
    return throwApiError(response, "Failed to get push status");
  }

  return response.json();
};

export const savePushSubscription = async (
  subscription: PushSubscriptionJSON,
): Promise<void> => {
  const { endpoint, keys } = subscription;
  if (!(endpoint && keys?.p256dh && keys.auth)) {
    throw new Error("Push subscription is missing its endpoint or keys");
  }

  const response = await pushSubscriptionsApiClient.$put({
    json: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
  });
  if (response.status !== 204) {
    return throwApiError(response, "Failed to save push subscription");
  }
};

export const deletePushSubscription = async (
  endpoint: string,
): Promise<void> => {
  const response = await pushSubscriptionsApiClient.$delete({
    json: { endpoint },
  });
  if (response.status !== 204) {
    return throwApiError(response, "Failed to delete push subscription");
  }
};

export const deleteAllPushSubscriptions = async (): Promise<void> => {
  const response = await pushSubscriptionsApiClient.all.$delete();
  if (response.status !== 204) {
    return throwApiError(response, "Failed to delete push subscriptions");
  }
};
