import { NextResponse } from "next/server";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { validateInvitationAcceptance } from "@/server/auth/permissions";
import { checkRateLimit, extractClientIp } from "@/server/security/rate-limit";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseAdminClient } from "@/server/supabase/admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const clientIp = extractClientIp(request);
    const rate = checkRateLimit({
      key: `invite:accept:${clientIp}`,
      maxRequests: 15,
      windowMs: 15 * 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many invitation requests. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    const auth = await requireAuthContext();
    const { token } = await context.params;
    const admin = createSupabaseAdminClient();

    const { data: invite } = await admin
      .from("invitations")
      .select("*")
      .eq("token", token)
      .maybeSingle();

    if (!invite) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 },
      );
    }

    validateInvitationAcceptance({
      invitation: {
        email: String(invite.email),
        acceptedAt: invite.accepted_at ? String(invite.accepted_at) : null,
        expiresAt: String(invite.expires_at),
      },
      actorEmail: auth.email,
    });

    const { data: claimedInvite } = await admin
      .from("invitations")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", invite.id)
      .is("accepted_at", null)
      .select("id")
      .maybeSingle();

    if (!claimedInvite) {
      return NextResponse.json(
        { error: "This invitation has already been accepted." },
        { status: 409 },
      );
    }

    const role = String(invite.role);
    let redirectTo = "/agency";

    if (role === "agency_admin" || role === "agency_member") {
      await admin.from("agency_memberships").upsert(
        {
          agency_id: invite.agency_id,
          user_id: auth.userId,
          role,
        },
        { onConflict: "agency_id,user_id" },
      );
      redirectTo = "/agency";
    } else if (invite.business_id) {
      await admin.from("business_memberships").upsert(
        {
          agency_id: invite.agency_id,
          business_id: invite.business_id,
          user_id: auth.userId,
          role,
        },
        { onConflict: "business_id,user_id" },
      );
      redirectTo = `/portal/${invite.business_id}`;
    }

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(invite.agency_id),
      businessId: invite.business_id ? String(invite.business_id) : null,
      action: "invitation.accepted",
      targetType: "invitation",
      targetId: String(invite.id),
      metadata: { role },
    });

    return NextResponse.json({ ok: true, redirectTo });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to accept invitation." },
      { status: 500 },
    );
  }
}
