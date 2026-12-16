/**
 * Abuse limits for /api/draw.
 *
 *  - per client: MAX_REQUESTS draws per WINDOW_SECONDS
 *  - global:     DAILY_EMAIL_CAP emails per UTC day (env override, default 200)
 *
 * Counters live in Upstash Redis when UPSTASH_REDIS_REST_URL / _TOKEN (or the
 * KV_REST_API_URL / _TOKEN pair that Vercel's integration sets) are present.
 * Without them, or if Redis is unreachable, counters fall back to this
 * process's memory. On serverless hosting every instance has its own memory,
 * so the fallback is only a weak brake: configure Redis in production.
 *
 * Only counters are stored. Client IPs are hashed before they are used as a key.
 */

import { createHash } from "node:crypto";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 3;
const DAY_SECONDS = 24 * 60 * 60;
const DEFAULT_DAILY_EMAIL_CAP = 200;
const MAX_MEMORY_ENTRIES = 5_000;

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const hasRedis = Boolean(redisUrl && redisToken);

if (!hasRedis && process.env.NODE_ENV === "production") {
  console.warn(
    "[GhostyRaffle] No Redis configured: rate limits are per instance only. " +
      "Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN."
  );
}

function dailyCap(): number {
  const parsed = Number(process.env.DAILY_EMAIL_CAP);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_DAILY_EMAIL_CAP;
}

// ── Client identification ────────────────────────────────────────────────────

/**
 * Picks the client address from headers the hosting platform sets, not ones
 * the client can choose. For x-forwarded-for that means the right-most entry
 * (appended by the nearest proxy); the left-most is whatever the client sent.
 * Clients with no usable header share one bucket.
 */
export function getClientIp(headers: Headers): string {
  const vercel = headers.get("x-vercel-forwarded-for");
  if (process.env.VERCEL && vercel) return vercel.split(",")[0].trim();

  const forwarded = headers.get("x-forwarded-for");
  const lastHop = forwarded?.split(",").pop()?.trim();
  return lastHop || headers.get("x-real-ip")?.trim() || "unknown";
}

function hashKey(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

// ── Redis (Upstash REST) ─────────────────────────────────────────────────────

type RedisCommand = (string | number)[];

async function redisPipeline(commands: RedisCommand[]): Promise<unknown[]> {
  const res = await fetch(`${redisUrl}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(2_000),
  });
  if (!res.ok) throw new Error(`Redis responded ${res.status}`);

  const replies = (await res.json()) as { result?: unknown; error?: string }[];
  return replies.map((reply) => {
    if (reply.error) throw new Error("Redis command failed");
    return reply.result;
  });
}

/** Adds `amount` to a counter that expires `ttlSeconds` after its first use. */
async function redisIncrement(key: string, amount: number, ttlSeconds: number): Promise<number> {
  const replies = await redisPipeline([
    ["SET", key, 0, "EX", ttlSeconds, "NX"],
    ["INCRBY", key, amount],
  ]);
  return Number(replies[1]);
}

// ── In-memory fallback ───────────────────────────────────────────────────────

interface Counter {
  count: number;
  expiresAt: number;
}

const memory = new Map<string, Counter>();

function memoryIncrement(key: string, amount: number, ttlSeconds: number): number {
  const now = Date.now();

  if (memory.size >= MAX_MEMORY_ENTRIES) {
    for (const [k, entry] of memory) if (entry.expiresAt <= now) memory.delete(k);
    // Still full: a flood of distinct keys. Start over rather than grow without bound.
    if (memory.size >= MAX_MEMORY_ENTRIES) memory.clear();
  }

  const entry = memory.get(key);
  if (!entry || entry.expiresAt <= now) {
    memory.set(key, { count: amount, expiresAt: now + ttlSeconds * 1000 });
    return amount;
  }
  entry.count += amount;
  return entry.count;
}

async function increment(key: string, amount: number, ttlSeconds: number): Promise<number> {
  if (hasRedis) {
    try {
      return await redisIncrement(key, amount, ttlSeconds);
    } catch {
      console.error("[GhostyRaffle] Rate-limit store unreachable, using in-memory counters.");
    }
  }
  return memoryIncrement(key, amount, ttlSeconds);
}

// ── Public API ───────────────────────────────────────────────────────────────

/** Returns true if this client may start another draw, false if rate-limited. */
export async function checkRateLimit(ip: string): Promise<boolean> {
  const count = await increment(`gr:ip:${hashKey(ip)}`, 1, WINDOW_SECONDS);
  return count <= MAX_REQUESTS;
}

/**
 * Reserves `emailCount` sends against today's global budget.
 * Returns false, reserving nothing, if that would exceed the cap.
 */
export async function reserveDailyEmails(emailCount: number): Promise<boolean> {
  const key = `gr:day:${new Date().toISOString().slice(0, 10)}`;
  const total = await increment(key, emailCount, DAY_SECONDS);
  if (total <= dailyCap()) return true;

  await increment(key, -emailCount, DAY_SECONDS);
  return false;
}
