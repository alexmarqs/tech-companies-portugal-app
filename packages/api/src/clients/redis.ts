import { Redis } from "@upstash/redis";

let client: Redis | undefined;

/** Null when Upstash is not configured (local dev without Redis). */
export const getRedisClient = (): Redis | null => {
  if (client) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  client = new Redis({ url, token });
  return client;
};
