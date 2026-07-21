import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

// Fallback in-memory rate limiter if Upstash Redis credentials are not provided
const inMemoryStore = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(identifier: string, maxRequests = 30, windowMs = 10000): Promise<{ success: boolean; remaining: number }> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token && !url.includes("localhost")) {
    try {
      const redis = new Redis({ url, token });
      const ratelimit = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(maxRequests, `${Math.floor(windowMs / 1000)} s`),
      });

      const res = await ratelimit.limit(identifier);
      return { success: res.success, remaining: res.remaining };
    } catch (err) {
      console.warn("Upstash Redis error, falling back to memory rate limiter:", err);
    }
  }

  // In-memory fallback
  const now = Date.now();
  const entry = inMemoryStore.get(identifier) || { count: 0, resetAt: now + windowMs };

  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }

  entry.count += 1;
  inMemoryStore.set(identifier, entry);

  if (entry.count > maxRequests) {
    return { success: false, remaining: 0 };
  }

  return { success: true, remaining: maxRequests - entry.count };
}
