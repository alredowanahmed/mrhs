// Sliding-window in-memory rate limiter for Next.js API routes

interface RateLimitBucket {
  timestamps: number[];
}

const store = new Map<string, RateLimitBucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = store.get(key) || { timestamps: [] };
  const active = existing.timestamps.filter((t) => t > windowStart);

  if (active.length >= limit) {
    const oldest = active[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(key, { timestamps: active });
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  active.push(now);
  store.set(key, { timestamps: active });

  // Periodic cleanup to avoid unbounded map growth
  if (store.size > 2000) {
    for (const [bucketKey, bucket] of store.entries()) {
      const fresh = bucket.timestamps.filter((t) => t > windowStart);
      if (fresh.length === 0) store.delete(bucketKey);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - active.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headers.get('x-real-ip') || 'unknown';
}
