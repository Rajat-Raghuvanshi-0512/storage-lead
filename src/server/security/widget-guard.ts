import "server-only";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/server/env";
import { getRepository } from "@/server/repository";
import type { ResolvedWidgetContext } from "@/server/repository/types";
import {
  buildWidgetCorsHeaders,
  checkWidgetOrigin,
} from "@/server/security/origins";
import { checkRateLimit, extractClientIp } from "@/server/security/rate-limit";

export interface GuardSuccess {
  ok: true;
  resolved: ResolvedWidgetContext;
  headers: Record<string, string>;
}

export interface GuardFailure {
  ok: false;
  response: NextResponse;
}

export async function guardPublicWidgetRequest(params: {
  request: Request;
  publicWidgetId: string;
  bucket: "config" | "conversations" | "messages" | "leads";
  maxRequests: number;
  windowMs: number;
}): Promise<GuardSuccess | GuardFailure> {
  const { request, publicWidgetId, bucket, maxRequests, windowMs } = params;
  const clientIp = extractClientIp(request);

  const rate = checkRateLimit({
    key: `widget:${bucket}:${publicWidgetId}:${clientIp}`,
    maxRequests,
    windowMs,
  });

  if (!rate.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Too many requests. Please wait a moment before trying again." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "X-RateLimit-Remaining": "0",
          },
        },
      ),
    };
  }

  const repository = getRepository();
  const resolved = await repository.resolveWidgetByPublicId(publicWidgetId);
  if (!resolved) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Widget configuration not found." },
        { status: 404 },
      ),
    };
  }

  const env = getServerEnv();
  const url = new URL(request.url);
  const originCheck = checkWidgetOrigin({
    originHeader: request.headers.get("origin"),
    refererHeader: request.headers.get("referer"),
    hostOriginParam: url.searchParams.get("hostOrigin"),
    allowedOrigins: resolved.widget.allowedOrigins,
    appOrigin: env.WIDGET_BASE_URL ?? env.NEXT_PUBLIC_APP_URL,
  });

  const corsHeaders = buildWidgetCorsHeaders(
    originCheck.resolvedOrigin,
    originCheck.allowed,
  );

  if (!originCheck.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "This website domain is not authorised to load this storage assistant widget.",
        },
        { status: 403, headers: corsHeaders },
      ),
    };
  }

  return {
    ok: true,
    resolved,
    headers: {
      ...corsHeaders,
      "X-RateLimit-Remaining": String(rate.remaining),
    },
  };
}

export async function handleWidgetOptions(
  request: Request,
  publicWidgetId: string,
): Promise<NextResponse> {
  const repository = getRepository();
  const resolved = await repository.resolveWidgetByPublicId(publicWidgetId);
  if (!resolved) {
    return new NextResponse(null, { status: 404 });
  }

  const env = getServerEnv();
  const check = checkWidgetOrigin({
    originHeader: request.headers.get("origin"),
    refererHeader: request.headers.get("referer"),
    allowedOrigins: resolved.widget.allowedOrigins,
    appOrigin: env.WIDGET_BASE_URL ?? env.NEXT_PUBLIC_APP_URL,
  });

  return new NextResponse(null, {
    status: check.allowed ? 204 : 403,
    headers: buildWidgetCorsHeaders(check.resolvedOrigin, check.allowed),
  });
}
