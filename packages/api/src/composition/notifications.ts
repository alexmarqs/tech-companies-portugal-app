import { createSupabasePushSubscriptionsRepository } from "../services/push-subscriptions/supabase-push-subscriptions-repository";
import { createPushSubscriptionsUseCases } from "../use-cases/push-subscriptions/push-subscriptions";

const pushSubscriptionsRepository = createSupabasePushSubscriptionsRepository();

export const pushSubscriptionsUseCases = createPushSubscriptionsUseCases({
  pushSubscriptionsRepository,
});
