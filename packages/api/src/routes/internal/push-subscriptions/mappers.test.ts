import { describe, expect, it } from "vitest";
import { toPushSubscriptionStatusResponse } from "./mappers";

describe("push subscriptions internal mappers", () => {
  it("maps push status to exactly its fields", () => {
    expect(
      toPushSubscriptionStatusResponse({
        thisBrowser: true,
        otherCount: 2,
        extra: "x",
      } as never),
    ).toEqual({ thisBrowser: true, otherCount: 2 });
  });
});
