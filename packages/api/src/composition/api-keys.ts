import { createSupabaseApiKeysRepository } from "../services/api-keys/supabase-api-keys-repository";
import { noopCacheService } from "../services/cache/noop-cache-service";
import { createRedisCacheService } from "../services/cache/redis-cache-service";
import { createApiKeysUseCases } from "../use-cases/api-keys/api-keys";
import { rateLimitService, redis } from "./rate-limit";

const cacheService = redis
  ? createRedisCacheService({ redis })
  : noopCacheService;

const apiKeysRepository = createSupabaseApiKeysRepository();

export const apiKeysUseCases = createApiKeysUseCases({
  cacheService,
  rateLimitService,
  apiKeysRepository,
});
