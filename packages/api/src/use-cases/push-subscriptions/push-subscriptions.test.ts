import { describe, expect, it, vi } from "vitest";
import type { PushSubscriptionsRepository } from "../../services/push-subscriptions/types";
import { ConflictError } from "../errors";
import { createPushSubscriptionsUseCases } from "./push-subscriptions";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc";

const setup = () => {
  const repository = {
    upsert: vi.fn<PushSubscriptionsRepository["upsert"]>(async () => {}),
    delete: vi.fn<PushSubscriptionsRepository["delete"]>(async () => {}),
    deleteAll: vi.fn<PushSubscriptionsRepository["deleteAll"]>(async () => {}),
    count: vi.fn<PushSubscriptionsRepository["count"]>(async () => 0),
    exists: vi.fn<PushSubscriptionsRepository["exists"]>(async () => false),
  } satisfies PushSubscriptionsRepository;

  return {
    repository,
    useCases: createPushSubscriptionsUseCases({
      pushSubscriptionsRepository: repository,
    }),
  };
};

describe("getPushStatusUseCase", () => {
  it("status without an endpoint", async () => {
    const { repository, useCases } = setup();
    repository.count.mockResolvedValue(2);

    await expect(useCases.getPushStatusUseCase(USER_ID)).resolves.toEqual({
      thisBrowser: false,
      otherCount: 2,
    });
    expect(repository.exists).not.toHaveBeenCalled();
  });

  it("status for a registered browser", async () => {
    const { repository, useCases } = setup();
    repository.exists.mockResolvedValue(true);
    repository.count.mockResolvedValue(3);

    await expect(
      useCases.getPushStatusUseCase(USER_ID, ENDPOINT),
    ).resolves.toEqual({ thisBrowser: true, otherCount: 2 });
    expect(repository.exists).toHaveBeenCalledWith(USER_ID, ENDPOINT);
  });

  it("status for a browser registered to someone else", async () => {
    const { repository, useCases } = setup();

    await expect(
      useCases.getPushStatusUseCase(USER_ID, ENDPOINT),
    ).resolves.toEqual({ thisBrowser: false, otherCount: 0 });
  });
});

describe("subscribePushUseCase", () => {
  it("subscribe passes the session user id", async () => {
    const { repository, useCases } = setup();
    const input = { endpoint: ENDPOINT, p256dh: "key", auth: "secret" };

    await useCases.subscribePushUseCase(USER_ID, input);

    expect(repository.upsert).toHaveBeenCalledWith(USER_ID, input);
  });

  it("rejects a new browser once the cap is reached", async () => {
    const { repository, useCases } = setup();
    repository.count.mockResolvedValue(20);

    await expect(
      useCases.subscribePushUseCase(USER_ID, {
        endpoint: ENDPOINT,
        p256dh: "key",
        auth: "secret",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(repository.upsert).not.toHaveBeenCalled();
  });

  it("re-subscribing an existing endpoint ignores the cap", async () => {
    const { repository, useCases } = setup();
    repository.count.mockResolvedValue(20);
    repository.exists.mockResolvedValue(true);

    await useCases.subscribePushUseCase(USER_ID, {
      endpoint: ENDPOINT,
      p256dh: "key",
      auth: "secret",
    });

    expect(repository.upsert).toHaveBeenCalled();
  });
});

describe("unsubscribe", () => {
  it("unsubscribe and unsubscribe-all are scoped to the user", async () => {
    const { repository, useCases } = setup();

    await useCases.unsubscribePushUseCase(USER_ID, ENDPOINT);
    await useCases.unsubscribeAllPushUseCase(USER_ID);

    expect(repository.delete).toHaveBeenCalledWith(USER_ID, ENDPOINT);
    expect(repository.deleteAll).toHaveBeenCalledWith(USER_ID);
  });
});
