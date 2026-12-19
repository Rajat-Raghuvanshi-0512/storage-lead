import "server-only";
import { NextResponse } from "next/server";
import { getAuthContext } from "@/server/auth/context";
import { checkRateLimit, extractClientIp } from "@/server/security/rate-limit";

/**
 * Pure policy check for whether unauthenticated public mutations against the
 * shared demo workspace (`/api/demo/*` writes) are permitted.
 *
 * In production, public demo mutations are disabled by default to prevent
 * unauthenticated email relay abuse, OpenAI embedding credit burn, or demo
 * workspace defacement. Platform admins may still mutate, or operators can
 * explicitly opt in via `ENABLE_PUBLIC_DEMO_MUTATIONS=true`.
 */
export function isDemoMutationAllowed(params: {
  nodeEnv: string | undefined;
  enablePublicDemoMutations: string | undefined;
  isPlatformAdmin: boolean;
}): boolean {
  if (params.isPlatformAdmin) return true;
  if (params.enablePublicDemoMutations?.toLowerCase() === "true") return true;
  return params.nodeEnv !== "production";
}

export async function guardDemoMutationRequest(
  request: Request,
  bucket: string,
  maxRequests = 20,
  windowMs = 15 * 60_000,
): Promise<NextResponse | null> {
  const clientIp = extractClientIp(request);
  const rate = checkRateLimit({
    key: `demo:mutation:${bucket}:${clientIp}`,
    maxRequests,
    windowMs,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many demo requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }

  let isPlatformAdmin = false;
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ENABLE_PUBLIC_DEMO_MUTATIONS?.toLowerCase() !== "true"
  ) {
    const auth = await getAuthContext().catch(() => null);
    isPlatformAdmin = Boolean(auth?.isPlatformAdmin);
  }

  if (
    !isDemoMutationAllowed({
      nodeEnv: process.env.NODE_ENV,
      enablePublicDemoMutations: process.env.ENABLE_PUBLIC_DEMO_MUTATIONS,
      isPlatformAdmin,
    })
  ) {
    return NextResponse.json(
      {
        error:
          "Public demo mutations are read-only in production. Create a free agency workspace at /signup to manage your own businesses, FAQs, and notifications.",
      },
      { status: 403 },
    );
  }

  return null;
}
