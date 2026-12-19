import { normalizeOrigin } from "@/domain/widget/schema";

export interface OriginCheckResult {
  allowed: boolean;
  resolvedOrigin: string | null;
}

/**
 * Verifies that a public widget request originates from either the StorageLead
 * application itself (same-origin iframe/preview) or an origin explicitly listed
 * in the widget's `allowedOrigins`.
 */
export function checkWidgetOrigin(params: {
  originHeader: string | null;
  refererHeader: string | null;
  hostOriginParam?: string | null;
  allowedOrigins: string[];
  appOrigin: string;
}): OriginCheckResult {
  const normalizedApp = normalizeOrigin(params.appOrigin);
  const allowSet = new Set<string>();
  if (normalizedApp) allowSet.add(normalizedApp);
  for (const raw of params.allowedOrigins) {
    const norm = normalizeOrigin(raw);
    if (norm) allowSet.add(norm);
  }

  // If explicit hostOriginParam is passed (e.g. iframe informing server of parent host),
  // verify it is also in the allowlist.
  if (params.hostOriginParam) {
    const normHost = normalizeOrigin(params.hostOriginParam);
    if (!normHost || !allowSet.has(normHost)) {
      return { allowed: false, resolvedOrigin: normHost };
    }
  }

  const candidateRaw = params.originHeader || params.refererHeader;
  if (!candidateRaw) {
    // Non-browser direct server/test requests without Origin or Referer are permitted
    // unless a disallowed hostOriginParam was passed above.
    return { allowed: true, resolvedOrigin: normalizedApp };
  }

  const resolvedOrigin = normalizeOrigin(candidateRaw);
  if (!resolvedOrigin) {
    return { allowed: false, resolvedOrigin: null };
  }

  return {
    allowed: allowSet.has(resolvedOrigin),
    resolvedOrigin,
  };
}

/**
 * Builds a strict Content-Security-Policy `frame-ancestors` directive permitting
 * only `'self'` and normalized configured allowed origins.
 */
export function buildFrameAncestorsCsp(
  allowedOrigins: string[],
  appOrigin?: string,
): string {
  const unique = new Set<string>();
  if (appOrigin) {
    const normApp = normalizeOrigin(appOrigin);
    if (normApp) unique.add(normApp);
  }
  for (const raw of allowedOrigins) {
    const norm = normalizeOrigin(raw);
    if (norm) unique.add(norm);
  }
  const list = Array.from(unique).join(" ");
  return list ? `frame-ancestors 'self' ${list};` : "frame-ancestors 'self';";
}

export function buildWidgetCorsHeaders(
  resolvedOrigin: string | null,
  allowed: boolean,
): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
  if (allowed && resolvedOrigin) {
    headers["Access-Control-Allow-Origin"] = resolvedOrigin;
  }
  return headers;
}
