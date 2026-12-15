import { logger } from "@/lib/server/logger";
import { getRedisCreds, redisCommand, redisPipeline } from "@/lib/server/storage/kv-client";

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
}

const localWindows = new Map<string, number[]>();
const localStrikes = new Map<string, { strikes: number[]; cooldownUntil?: number }>();

function pruneLocalMap<T>(map: Map<string, T>, shouldDelete: (val: T) => boolean): void {
  if (map.size <= 500) return;
  for (const [k, v] of map.entries()) {
    if (shouldDelete(v)) map.delete(k);
  }
}

export async function consumeRateLimit(options: {
  bucket: string;
  key: string;
  maxRequests: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  const { bucket, key, maxRequests, windowMs } = options;
  const redisKey = `caelsen:rl:${bucket}:${key}`;

  if (getRedisCreds()) {
    try {
      const windowBucket = Math.floor(Date.now() / windowMs);
      const slottedKey = `${redisKey}:${windowBucket}`;
      const res = await redisPipeline<number>([
        ["INCR", slottedKey],
        ["PEXPIRE", slottedKey, windowMs, "NX"],
        ["PTTL", slottedKey],
      ]);
      const count = Number(res?.[0]?.result ?? 1);
      const ttlMs = Number(res?.[2]?.result ?? windowMs);
      const retryAfterSec = Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : windowMs) / 1000));
      if (count > maxRequests) {
        return { allowed: false, retryAfterSec, remaining: 0 };
      }
      return {
        allowed: true,
        retryAfterSec: 0,
        remaining: Math.max(0, maxRequests - count),
      };
    } catch (err) {
      logger.warn("rate-limit", "Redis rate limit failed, falling back to local window", {
        error: err,
        bucket,
      });
    }
  }

  const now = Date.now();
  const composite = `${bucket}:${key}`;
  const recent = (localWindows.get(composite) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    localWindows.set(composite, recent);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  recent.push(now);
  localWindows.set(composite, recent);
  pruneLocalMap(localWindows, (list) => list.every((ts) => now - ts >= windowMs));

  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, maxRequests - recent.length),
  };
}

export async function resetRateLimitBucket(bucket: string, key: string): Promise<void> {
  if (getRedisCreds()) {
    try {
      const windowMs = 10 * 60_000;
      const windowBucket = Math.floor(Date.now() / windowMs);
      await redisCommand(["DEL", `caelsen:rl:${bucket}:${key}:${windowBucket}`]);
    } catch (err) {
      logger.warn("rate-limit", "Failed to clear Redis rate limit bucket", {
        error: err,
        bucket,
      });
    }
  }
  localWindows.delete(`${bucket}:${key}`);
}

const STRIKE_WINDOW_MS = 10 * 60_000;
const COOLDOWN_DURATION_MS = 15 * 60_000;
const MAX_HIGH_STRIKES = 3;

export async function checkModerationCooldown(
  ip: string
): Promise<{ blocked: boolean; retryAfterSec: number }> {
  const coolKey = `caelsen:modcool:${ip}`;
  if (getRedisCreds()) {
    try {
      const ttlMs = await redisCommand<number>(["PTTL", coolKey]);
      if (typeof ttlMs === "number" && ttlMs > 0) {
        return { blocked: true, retryAfterSec: Math.max(1, Math.ceil(ttlMs / 1000)) };
      }
      return { blocked: false, retryAfterSec: 0 };
    } catch (err) {
      logger.warn("rate-limit", "Redis cooldown check failed", { error: err });
    }
  }

  const now = Date.now();
  const state = localStrikes.get(ip);
  if (!state?.cooldownUntil) return { blocked: false, retryAfterSec: 0 };
  if (state.cooldownUntil > now) {
    return {
      blocked: true,
      retryAfterSec: Math.max(1, Math.ceil((state.cooldownUntil - now) / 1000)),
    };
  }
  localStrikes.delete(ip);
  return { blocked: false, retryAfterSec: 0 };
}

export async function recordModerationStrike(ip: string): Promise<void> {
  const strikeKey = `caelsen:modstrike:${ip}`;
  const coolKey = `caelsen:modcool:${ip}`;

  if (getRedisCreds()) {
    try {
      const res = await redisPipeline<number>([
        ["INCR", strikeKey],
        ["PEXPIRE", strikeKey, STRIKE_WINDOW_MS, "NX"],
      ]);
      const count = Number(res?.[0]?.result ?? 1);
      if (count >= MAX_HIGH_STRIKES) {
        await redisCommand(["SET", coolKey, "1", "PX", COOLDOWN_DURATION_MS]);
      }
      return;
    } catch (err) {
      logger.warn("rate-limit", "Redis strike recording failed", { error: err });
    }
  }

  const now = Date.now();
  const prev = localStrikes.get(ip);
  const recent = (prev?.strikes ?? []).filter((ts) => now - ts < STRIKE_WINDOW_MS);
  recent.push(now);
  if (recent.length >= MAX_HIGH_STRIKES) {
    localStrikes.set(ip, { strikes: recent, cooldownUntil: now + COOLDOWN_DURATION_MS });
  } else {
    localStrikes.set(ip, { strikes: recent, cooldownUntil: prev?.cooldownUntil });
  }

  pruneLocalMap(localStrikes, (item) => {
    const hasFresh = item.strikes.some((ts) => now - ts < STRIKE_WINDOW_MS);
    const hasCool = Boolean(item.cooldownUntil && item.cooldownUntil > now);
    return !hasFresh && !hasCool;
  });
}

export function clearLocalRateLimitStateForTests(): void {
  localWindows.clear();
  localStrikes.clear();
}
