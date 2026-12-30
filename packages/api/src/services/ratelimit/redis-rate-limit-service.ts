import { Ratelimit } from "@upstash/ratelimit";
import type { Redis } from "@upstash/redis";
import { withAdapterError } from "../../lib/adapter-error";
import type { RateLimitService } from "./types";

const ADAPTER = "RedisRateLimitService";

/** Database lookups (cache misses) allowed per client IP. */
const AUTH_LOOKUPS_PER_MINUTE = 30;

/** Company submissions per client (IP or API key) per hour. */
const SUBMISSIONS_PER_HOUR = 5;

/**
 * Featured checkouts a client IP may start per hour (each is a provider
 * call). Kept under the five paid spots: a started checkout holds one for
 * about half an hour, so one visitor must not be able to hold them all.
 */
const FEATURED_CHECKOUTS_PER_HOUR = 3;

/** Invitation emails (new or resent) a user may send per hour. */
const INVITATIONS_PER_HOUR = 5;

const limitOrThrow = async (
  limiter: Ratelimit,
  identifier: string,
  operation: string,
) =>
  withAdapterError(ADAPTER, `limiting ${operation}`, async () => {
    const result = await limiter.limit(identifier);
    // Upstash returns success on timeout even though Redis did not confirm the quota.
    if (result.reason === "timeout") {
      throw new Error("Redis rate limit check timed out");
    }
    return result;
  });

export const createRedisRateLimitService = ({
  redis,
}: {
  redis: Redis;
}): RateLimitService => {
  // Reuse one limiter per requests-per-minute value for this Redis client.
  const limiterCache = new Map<number, Ratelimit>();

  const authLookupLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(AUTH_LOOKUPS_PER_MINUTE, "1 m"),
    prefix: "tcp:api-auth-lookup",
  });

  const submissionLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(SUBMISSIONS_PER_HOUR, "1 h"),
    prefix: "tcp:company-submissions",
  });

  const featuredCheckoutLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(FEATURED_CHECKOUTS_PER_HOUR, "1 h"),
    prefix: "tcp:featured-checkouts",
  });

  const invitationLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(INVITATIONS_PER_HOUR, "1 h"),
    prefix: "tcp:company-invitations",
  });

  const getApiRateLimiter = (requestsPerMinute: number) => {
    const existing = limiterCache.get(requestsPerMinute);
    if (existing) return existing;

    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(requestsPerMinute, "1 m"),
      prefix: "tcp:api-rate-limit",
    });
    limiterCache.set(requestsPerMinute, limiter);
    return limiter;
  };

  return {
    limitAuthLookup: (clientIp) =>
      limitOrThrow(authLookupLimiter, clientIp, "auth lookup"),
    limitFeaturedCheckout: (clientIp) =>
      limitOrThrow(featuredCheckoutLimiter, clientIp, "featured checkout"),
    limitInvitation: (userId) =>
      limitOrThrow(invitationLimiter, userId, "invitation"),
    limitSubmission: (clientKey) =>
      limitOrThrow(submissionLimiter, clientKey, "submission"),
    limitApiKey: (keyId, requestsPerMinute) =>
      limitOrThrow(getApiRateLimiter(requestsPerMinute), keyId, "API key"),
  };
};
