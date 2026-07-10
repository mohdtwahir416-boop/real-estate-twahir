/**
 * Simple in-memory rate limiter.
 *
 * Suitable for development and low-traffic production deployments.
 * For high-traffic production, replace with an Upstash Redis-based limiter.
 *
 * NOTE: State resets on every cold start (new serverless function invocation).
 */

interface RateLimitEntry {
  count: number;
  resetAt: number; // Unix ms timestamp when the window resets
}

const store = new Map<string, RateLimitEntry>();

interface RateLimitOptions {
  /** Maximum number of requests allowed within the window */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

interface RateLimitResult {
  success: boolean;
  /** Remaining requests allowed this window */
  remaining: number;
  /** ISO timestamp when the rate limit resets */
  resetAt: string;
}

/**
 * Check and increment rate limit for a given key (usually an IP address).
 *
 * @example
 * const ip = request.headers.get("x-forwarded-for") ?? "127.0.0.1";
 * const result = rateLimit(ip, { limit: 5, windowMs: 60_000 });
 * if (!result.success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
 */
export function rateLimit(
  key: string,
  { limit, windowMs }: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  
  if (process.env.NODE_ENV === "development") {
    return {
      success: true,
      remaining: limit,
      resetAt: new Date(now + windowMs).toISOString(),
    };
  }

  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    // New window
    store.set(key, { count: 1, resetAt: now + windowMs });
    return {
      success: true,
      remaining: limit - 1,
      resetAt: new Date(now + windowMs).toISOString(),
    };
  }

  if (entry.count >= limit) {
    return {
      success: false,
      remaining: 0,
      resetAt: new Date(entry.resetAt).toISOString(),
    };
  }

  entry.count += 1;
  return {
    success: true,
    remaining: limit - entry.count,
    resetAt: new Date(entry.resetAt).toISOString(),
  };
}

/**
 * Build rate-limit headers to include in API responses.
 */
export function getRateLimitHeaders(result: RateLimitResult, limit: number) {
  return {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": result.resetAt,
  };
}
