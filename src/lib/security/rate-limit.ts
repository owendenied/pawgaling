import "server-only";

/*
 * Lightweight in-process sliding-window rate limiter and concurrency lock.
 * Blocks rapid bursts and parallel TOCTOU races on a warm server instance
 * without external infrastructure; paired with database caps for durable
 * limits across restarts.
 */

const MAX_BUCKETS = 5_000;
const buckets = new Map<string, number[]>();
const locks = new Map<string, number>();

function pruneBuckets(now: number, maxWindowMs: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, times] of buckets) {
    const fresh = times.filter((t) => now - t < maxWindowMs);
    if (fresh.length === 0) buckets.delete(key);
    else buckets.set(key, fresh);
  }
  // If still full under a cardinality flood, drop the oldest inserted keys.
  while (buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (oldest === undefined) break;
    buckets.delete(oldest);
  }
}

/**
 * Records a request in a sliding window and returns whether it is allowed.
 *
 * @param key - Scope + subject identifier, e.g. `test-push:${ownerId}`.
 * @param limit - Maximum requests allowed inside `windowMs`.
 * @param windowMs - Window length in milliseconds.
 * @param now - Current epoch ms (injectable for tests).
 * @returns True when the request is within the limit.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): boolean {
  pruneBuckets(now, windowMs);
  const existing = buckets.get(key) ?? [];
  const fresh = existing.filter((t) => now - t < windowMs);
  if (fresh.length >= limit) {
    buckets.set(key, fresh);
    return false;
  }
  fresh.push(now);
  buckets.set(key, fresh);
  return true;
}

/**
 * Acquires a short-lived in-process mutex for a resource key (e.g. a
 * symptom check id) so concurrent requests cannot run the same AI call twice.
 *
 * @param key - Resource key to lock.
 * @param ttlMs - Failsafe expiry in milliseconds if release is skipped.
 * @param now - Current epoch ms.
 * @returns A release callback when acquired, or null if already locked.
 */
export function acquireLock(
  key: string,
  ttlMs: number,
  now: number = Date.now(),
): (() => void) | null {
  const expiresAt = locks.get(key);
  if (expiresAt !== undefined && expiresAt > now) return null;
  if (locks.size >= MAX_BUCKETS) {
    for (const [k, exp] of locks) {
      if (exp <= now) locks.delete(k);
    }
  }
  const token = now + ttlMs;
  locks.set(key, token);
  return () => {
    if (locks.get(key) === token) locks.delete(key);
  };
}

/** Clears all rate-limit buckets and locks. For unit tests only. */
export function resetRateLimitsForTest(): void {
  buckets.clear();
  locks.clear();
}
