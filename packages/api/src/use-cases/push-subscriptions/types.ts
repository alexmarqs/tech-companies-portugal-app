import type { PushSubscriptionInput } from "../../services/push-subscriptions/types";

export type PushSubscriptionStatus = {
  /** The given endpoint is registered to the user. */
  thisBrowser: boolean;
  /** Registrations on the user's other browsers. */
  otherCount: number;
};

export type PushSubscriptionsUseCases = {
  subscribePushUseCase: (
    userId: string,
    input: PushSubscriptionInput,
  ) => Promise<void>;
  unsubscribePushUseCase: (userId: string, endpoint: string) => Promise<void>;
  unsubscribeAllPushUseCase: (userId: string) => Promise<void>;
  getPushStatusUseCase: (
    userId: string,
    endpoint?: string,
  ) => Promise<PushSubscriptionStatus>;
};
