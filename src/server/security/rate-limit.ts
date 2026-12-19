export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

const globalRateStore = globalThis as unknown as {
  __storageLeadRateLimits?: Map<string, BucketEntry>;
};

function getDefaultStore(): Map<string, BucketEntry> {
  if (!globalRateStore.__storageLeadRateLimits) {
    globalRateStore.__storageLeadRateLimits = new Map();
  }
  return globalRateStore.__storageLeadRateLimits;
}

/**
 * Sliding-window in-memory rate limiter for public widget endpoints.
 * Keeps public chat/lead routes protected from abuse without extra infra in MVP.
 */
export function checkRateLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
  nowMs?: number;
  store?: Map<string, BucketEntry>;
}): RateLimitResult {
  const {
    key,
    maxRequests,
    windowMs,
    nowMs = Date.now(),
    store = getDefaultStore(),
  } = params;

  const cutoff = nowMs - windowMs;
  const entry = store.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => ts > cutoff);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000),
    );
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(nowMs);
  store.set(key, { timestamps: recent });

  // Prevent unbounded memory growth in long-running processes
  if (store.size > 5_000) {
    for (const [entryKey, entryVal] of store.entries()) {
      const latest = entryVal.timestamps[entryVal.timestamps.length - 1] ?? 0;
      if (latest <= cutoff) {
        store.delete(entryKey);
      }
    }
    if (store.size > 10_000) {
      const overflow = store.size - 5_000;
      let removed = 0;
      for (const entryKey of store.keys()) {
        store.delete(entryKey);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "local";
}

export const MAX_PUBLIC_JSON_BYTES = 16_384; // 16 KB max public request payload

export async function readBoundedJsonBody(
  request: Request,
  maxBytes: number = MAX_PUBLIC_JSON_BYTES,
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string }> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: "Request payload exceeds the maximum allowed size.",
    };
  }

  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: "Request payload exceeds the maximum allowed size.",
    };
  }

  if (!rawText.trim()) {
    return { ok: true, data: {} };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) as unknown };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}
