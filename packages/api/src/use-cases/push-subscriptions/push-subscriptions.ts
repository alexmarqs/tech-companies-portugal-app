import type { PushSubscriptionsRepository } from "../../services/push-subscriptions/types";
import { ConflictError } from "../errors";
import type { PushSubscriptionsUseCases } from "./types";

const MAX_BROWSERS_PER_USER = 20;

export const createPushSubscriptionsUseCases = ({
  pushSubscriptionsRepository,
}: {
  pushSubscriptionsRepository: PushSubscriptionsRepository;
}): PushSubscriptionsUseCases => ({
  async subscribePushUseCase(userId, input) {
    const [alreadyRegistered, total] = await Promise.all([
      pushSubscriptionsRepository.exists(userId, input.endpoint),
      pushSubscriptionsRepository.count(userId),
    ]);

    if (!alreadyRegistered && total >= MAX_BROWSERS_PER_USER) {
      throw new ConflictError(
        `You can enable push notifications on up to ${MAX_BROWSERS_PER_USER} browsers. Turn one off first.`,
      );
    }

    await pushSubscriptionsRepository.upsert(userId, input);
  },

  unsubscribePushUseCase(userId, endpoint) {
    return pushSubscriptionsRepository.delete(userId, endpoint);
  },

  unsubscribeAllPushUseCase(userId) {
    return pushSubscriptionsRepository.deleteAll(userId);
  },

  async getPushStatusUseCase(userId, endpoint) {
    const [thisBrowser, total] = await Promise.all([
      endpoint ? pushSubscriptionsRepository.exists(userId, endpoint) : false,
      pushSubscriptionsRepository.count(userId),
    ]);

    return { thisBrowser, otherCount: total - (thisBrowser ? 1 : 0) };
  },
});
