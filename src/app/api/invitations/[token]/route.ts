import { connection, NextResponse } from "next/server";
import { isSupabaseAdminConfigured } from "@/server/env";
import { checkRateLimit, extractClientIp } from "@/server/security/rate-limit";
import { createSupabaseAdminClient } from "@/server/supabase/admin";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  await connection();
  try {
    const clientIp = extractClientIp(request);
    const rate = checkRateLimit({
      key: `invite:lookup:${clientIp}`,
      maxRequests: 25,
      windowMs: 15 * 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many invitation checks. Please try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: "Invitations require Supabase configuration." },
        { status: 503 },
      );
    }

    const { token } = await context.params;
    const admin = createSupabaseAdminClient();

    const { data: invite } = await admin
      .from("invitations")
      .select(
        "id, email, role, accepted_at, expires_at, agencies(name), businesses(name)",
      )
      .eq("token", token)
      .maybeSingle();

    if (!invite) {
      return NextResponse.json(
        { error: "Invitation link not found." },
        { status: 404 },
      );
    }

    const agencyRel = invite.agencies as
      | { name?: string }
      | Array<{ name?: string }>
      | null;
    const bizRel = invite.businesses as
      | { name?: string }
      | Array<{ name?: string }>
      | null;

    const agencyName = Array.isArray(agencyRel)
      ? agencyRel[0]?.name
      : agencyRel?.name;
    const businessName = Array.isArray(bizRel) ? bizRel[0]?.name : bizRel?.name;

    const status = invite.accepted_at
      ? "accepted"
      : new Date(String(invite.expires_at)).getTime() < Date.now()
        ? "expired"
        : "valid";

    return NextResponse.json({
      invitation: {
        email: String(invite.email),
        role: String(invite.role),
        agencyName: agencyName ?? "Agency Workspace",
        businessName: businessName ?? null,
        status,
        expiresAt: String(invite.expires_at),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load invitation." },
      { status: 500 },
    );
  }
}
