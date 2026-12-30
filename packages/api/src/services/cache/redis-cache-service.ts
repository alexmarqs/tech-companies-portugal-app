import type { Redis } from "@upstash/redis";
import { withAdapterError } from "../../lib/adapter-error";
import type { CacheService } from "./types";

const ADAPTER = "RedisCacheService";

export const createRedisCacheService = ({
  redis,
}: {
  redis: Redis;
}): CacheService => ({
  get: (key) =>
    withAdapterError(ADAPTER, "getting cache key", async () => redis.get(key)),

  set: (key, value, ttlSeconds) =>
    withAdapterError(ADAPTER, "setting cache key", async () => {
      await redis.set(key, value, { ex: ttlSeconds });
    }),

  setIfAbsent: (key, value, ttlSeconds) =>
    withAdapterError(ADAPTER, "setting cache key if absent", async () => {
      await redis.set(key, value, { ex: ttlSeconds, nx: true });
    }),
});
