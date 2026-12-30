import type { PushSupport } from "./support";

export type PushNotificationsStatus =
  | "loading"
  | "unsupported"
  | "needs-install"
  | "blocked"
  | "off"
  | "on";

export type PushState = {
  support: PushSupport;
  permission: NotificationPermission | undefined;
  hasLocalSubscription: boolean;
  /** Server answer. Always false/0 for signed-out visitors (no call is made). */
  thisBrowser: boolean;
  otherCount: number;
};

/**
 * Maps the hook's inputs to its public status.
 * - `loading` while the session or the first read is pending.
 * - Signed out: `unsupported` / `needs-install` / `blocked` when they apply,
 *   otherwise `off` (never `on`, no server call).
 * - Query error: `off`, so the UI never spins forever.
 * - `on` needs support `available`, permission `granted`, a local subscription
 *   and the server saying `thisBrowser: true`.
 */
export const toStatus = ({
  isSessionLoading,
  isAuthenticated,
  isError,
  state,
}: {
  isSessionLoading: boolean;
  isAuthenticated: boolean;
  isError: boolean;
  state: PushState | undefined;
}): PushNotificationsStatus => {
  if (isSessionLoading) return "loading";
  if (!state) return isError ? "off" : "loading";
  if (state.support !== "available") return state.support;
  if (!isAuthenticated) return "off";
  return state.hasLocalSubscription &&
    state.thisBrowser &&
    state.permission === "granted"
    ? "on"
    : "off";
};
