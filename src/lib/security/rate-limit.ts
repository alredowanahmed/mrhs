import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';

// Sliding-window in-memory rate limiter (fallback for local dev / pre-migration environments)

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

/**
 * Cross-instance serverless rate limiter backed by PostgreSQL (`consume_rate_limit` RPC).
 * Automatically falls back to the in-memory sliding-window limiter when the service role
 * key is not configured or the RPC has not yet been deployed.
 */
export async function checkDistributedRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000
): Promise<RateLimitResult> {
  if (isSupabaseServiceConfigured()) {
    try {
      const db = createServiceRoleClient();
      const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
      const { data, error } = await (db.rpc as any)('consume_rate_limit', {
        p_key: key.slice(0, 200),
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });

      if (!error && data) {
        const row = Array.isArray(data) ? data[0] : data;
        if (row && typeof row.allowed === 'boolean') {
          return {
            allowed: row.allowed,
            remaining: Number(row.remaining ?? 0),
            retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
          };
        }
      }
    } catch {
      // Fall through to local sliding-window limiter
    }
  }

  return checkRateLimit(key, limit, windowMs);
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headers.get('x-real-ip') || 'unknown';
}
