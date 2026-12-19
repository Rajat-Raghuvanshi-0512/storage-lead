const SENSITIVE_KEY_PATTERN =
  /^(email|phone|visitor_?name|full_?name|password|token|secret|authorization|api_?key|content|message|additional_?notes|internal_?notes)$/i;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const SECRET_TOKEN_PATTERN =
  /\b(?:sk-[A-Za-z0-9_-]{12,}|re_[A-Za-z0-9_-]{12,}|sb_secret_[A-Za-z0-9_-]{8,}|eyJ[A-Za-z0-9_-]{16,})\b/g;
const PHONE_PATTERN = /(?<![A-Za-z0-9-])\+?\d[\d\s()-]{7,18}\d(?![A-Za-z0-9-])/g;

export function scrubStringPii(input: string): string {
  if (UUID_PATTERN.test(input.trim())) return input;
  return input
    .replace(SECRET_TOKEN_PATTERN, "[REDACTED_SECRET]")
    .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]")
    .replace(PHONE_PATTERN, "[REDACTED_PHONE]");
}

/**
 * Recursively strips PII and secret tokens from structured log payloads so
 * server logs and error monitoring never capture personal contact details or keys.
 */
export function scrubLogPayload(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[TRUNCATED]";
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return scrubStringPii(value);
  if (typeof value === "number" || typeof value === "boolean") return value;

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => scrubLogPayload(item, depth + 1));
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = scrubLogPayload(val, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

export function logSafeEvent(
  level: "info" | "warn" | "error",
  event: string,
  meta?: Record<string, unknown>,
) {
  const payload = JSON.stringify({
    level,
    event,
    timestamp: new Date().toISOString(),
    ...(meta ? (scrubLogPayload(meta) as Record<string, unknown>) : {}),
  });

  if (level === "error") {
    console.error(payload);
  } else if (level === "warn") {
    console.warn(payload);
  } else {
    console.info(payload);
  }
}
