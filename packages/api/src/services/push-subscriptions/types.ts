export type PushSubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
};

export type PushSubscriptionsRepository = {
  /** Upserts on endpoint: a browser signing in as another user moves the row. */
  upsert: (userId: string, input: PushSubscriptionInput) => Promise<void>;
  delete: (userId: string, endpoint: string) => Promise<void>;
  deleteAll: (userId: string) => Promise<void>;
  count: (userId: string) => Promise<number>;
  exists: (userId: string, endpoint: string) => Promise<boolean>;
};
