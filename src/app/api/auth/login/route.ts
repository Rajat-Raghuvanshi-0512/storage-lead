import { NextResponse } from "next/server";
import { signInInputSchema } from "@/domain/auth/schema";
import { getAuthContext } from "@/server/auth/context";
import { getDefaultHomeRoute } from "@/server/auth/permissions";
import { isSupabaseConfigured } from "@/server/env";
import { checkRateLimit, extractClientIp } from "@/server/security/rate-limit";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request);
    const rate = checkRateLimit({
      key: `auth:login:${clientIp}`,
      maxRequests: 15,
      windowMs: 15 * 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a few minutes and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase Auth is not configured." },
        { status: 503 },
      );
    }

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = signInInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login details." },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const authContext = await getAuthContext();
    const redirectTo = authContext ? getDefaultHomeRoute(authContext) : "/agency";

    return NextResponse.json({
      user: authContext,
      redirectTo,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 },
    );
  }
}
