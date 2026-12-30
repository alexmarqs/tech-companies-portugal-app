import { deletePushSubscription } from "@/lib/api/push-subscriptions";
import { type getPushSupport, urlBase64ToUint8Array } from "./support";

export const readPushEnvironment = (): Parameters<
  typeof getPushSupport
>[0] => ({
  hasServiceWorker: "serviceWorker" in navigator,
  hasPushManager: "PushManager" in window,
  hasNotification: "Notification" in window,
  permission: "Notification" in window ? Notification.permission : undefined,
  userAgent: navigator.userAgent,
  maxTouchPoints: navigator.maxTouchPoints,
});

export const getCurrentSubscription =
  async (): Promise<PushSubscription | null> => {
    const registration = await navigator.serviceWorker.getRegistration("/");
    return registration ? registration.pushManager.getSubscription() : null;
  };

const sameBytes = (a: ArrayBuffer | null, b: Uint8Array): boolean => {
  if (!a || a.byteLength !== b.length) return false;
  const view = new Uint8Array(a);
  return view.every((byte, index) => byte === b[index]);
};

export const subscribeThisBrowser = async (
  vapidPublicKey: string,
): Promise<PushSubscription> => {
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  const registration = await navigator.serviceWorker.ready;
  const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

  // subscribe() rejects with InvalidStateError when a subscription made with
  // another key exists (e.g. after a VAPID key change): replace it
  const existing = await registration.pushManager.getSubscription();
  if (existing) {
    if (
      sameBytes(existing.options.applicationServerKey, applicationServerKey)
    ) {
      return existing;
    }
    await existing.unsubscribe();
  }

  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: applicationServerKey as BufferSource,
  });
};

const SIGN_OUT_CLEANUP_TIMEOUT_MS = 3000;

/**
 * Best effort, used before sign-out: every error is swallowed and it gives up
 * after 3 s so a slow network can never hold sign-out back.
 */
export const unsubscribeThisBrowserFromPush = async (): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, SIGN_OUT_CLEANUP_TIMEOUT_MS);
  });
  const cleanup = (async () => {
    try {
      const subscription = await getCurrentSubscription();
      if (!subscription) return;
      await deletePushSubscription(subscription.endpoint).catch(() => {});
      await subscription.unsubscribe();
    } catch {
      // nothing to do: sign-out must go ahead
    }
  })();

  try {
    await Promise.race([cleanup, timeout]);
  } finally {
    clearTimeout(timer);
  }
};
