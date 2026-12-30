import { describe, expect, it } from "vitest";
import { getPushSupport, urlBase64ToUint8Array } from "./support";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const MAC_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";

const full = {
  hasServiceWorker: true,
  hasPushManager: true,
  hasNotification: true,
  permission: "default" as NotificationPermission | undefined,
  userAgent: MAC_UA,
  maxTouchPoints: 0,
};

describe("getPushSupport", () => {
  it("needs install on iPhone without PushManager", () => {
    expect(
      getPushSupport({
        ...full,
        hasPushManager: false,
        userAgent: IPHONE_UA,
        maxTouchPoints: 5,
      }),
    ).toBe("needs-install");
  });

  it("needs install on iPad (Macintosh UA with touch) without PushManager", () => {
    expect(
      getPushSupport({ ...full, hasPushManager: false, maxTouchPoints: 5 }),
    ).toBe("needs-install");
  });

  it("is unsupported on a Mac without PushManager", () => {
    expect(getPushSupport({ ...full, hasPushManager: false })).toBe(
      "unsupported",
    );
  });

  it("is blocked when permission is denied", () => {
    expect(getPushSupport({ ...full, permission: "denied" })).toBe("blocked");
  });

  it("is available when permission is default", () => {
    expect(getPushSupport(full)).toBe("available");
  });
});

describe("urlBase64ToUint8Array", () => {
  it("decodes base64url", () => {
    expect(urlBase64ToUint8Array("AQID")).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("handles - and _", () => {
    // "-_-_" is "+/+/" in standard base64
    expect(urlBase64ToUint8Array("-_-_")).toEqual(
      new Uint8Array([251, 255, 191]),
    );
  });
});
