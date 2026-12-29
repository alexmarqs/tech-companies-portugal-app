import { getRedisClient } from "../clients/redis";
import { noopRateLimitService } from "../services/ratelimit/noop-rate-limit-service";
import { createRedisRateLimitService } from "../services/ratelimit/redis-rate-limit-service";

export const redis = getRedisClient();
export const rateLimitService = redis
  ? createRedisRateLimitService({ redis })
  : noopRateLimitService;
