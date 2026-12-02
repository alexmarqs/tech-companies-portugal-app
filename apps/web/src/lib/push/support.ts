export type PushSupport =
  | "available"
  | "unsupported"
  | "needs-install"
  | "blocked";

export type PushEnvironment = {
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
  permission: NotificationPermission | undefined;
  userAgent: string;
  maxTouchPoints: number;
};

const IOS_USER_AGENT_REGEX = /iphone|ipad|ipod/i;

/** iPhone, iPad or iPod. iPadOS 13+ reports "Macintosh", so it needs touch. */
export const isIOSDevice = (
  userAgent: string,
  maxTouchPoints: number,
): boolean =>
  IOS_USER_AGENT_REGEX.test(userAgent) ||
  (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

export const getPushSupport = (env: PushEnvironment): PushSupport => {
  if (!(env.hasServiceWorker && env.hasPushManager && env.hasNotification)) {
    return isIOSDevice(env.userAgent, env.maxTouchPoints)
      ? "needs-install"
      : "unsupported";
  }
  if (env.permission === "denied") return "blocked";
  return "available";
};

export const urlBase64ToUint8Array = (base64Url: string): Uint8Array => {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
};
