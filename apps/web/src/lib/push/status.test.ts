import { describe, expect, it } from "vitest";
import { type PushState, toStatus } from "./status";

const state: PushState = {
  support: "available",
  permission: "granted",
  hasLocalSubscription: true,
  thisBrowser: true,
  otherCount: 0,
};
const base = {
  isSessionLoading: false,
  isAuthenticated: true,
  isError: false,
  state,
};

describe("toStatus", () => {
  it("is loading while the session loads or nothing was read", () => {
    expect(toStatus({ ...base, isSessionLoading: true })).toBe("loading");
    expect(toStatus({ ...base, state: undefined })).toBe("loading");
  });

  it("is on only with available, granted, local subscription and server yes", () => {
    expect(toStatus(base)).toBe("on");
    expect(
      toStatus({ ...base, state: { ...state, permission: "default" } }),
    ).toBe("off");
    expect(
      toStatus({ ...base, state: { ...state, hasLocalSubscription: false } }),
    ).toBe("off");
    expect(toStatus({ ...base, state: { ...state, thisBrowser: false } })).toBe(
      "off",
    );
  });

  it("passes support problems through", () => {
    for (const support of [
      "unsupported",
      "needs-install",
      "blocked",
    ] as const) {
      expect(toStatus({ ...base, state: { ...state, support } })).toBe(support);
    }
  });

  it("signed out is off, or the support problem, never on", () => {
    const signedOut = { ...base, isAuthenticated: false };
    expect(toStatus(signedOut)).toBe("off");
    expect(
      toStatus({
        ...signedOut,
        state: { ...state, support: "needs-install" },
      }),
    ).toBe("needs-install");
    expect(
      toStatus({ ...signedOut, state: { ...state, support: "blocked" } }),
    ).toBe("blocked");
  });

  it("falls back to off on a query error", () => {
    expect(toStatus({ ...base, state: undefined, isError: true })).toBe("off");
  });
});
