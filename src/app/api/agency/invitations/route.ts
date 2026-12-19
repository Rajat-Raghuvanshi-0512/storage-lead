import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createInvitationInputSchema } from "@/domain/auth/schema";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import {
  assertCanManageAgency,
  canManageBusinessTeam,
} from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(request: Request) {
  try {
    const auth = await requireAuthContext();
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = createInvitationInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid invitation." },
        { status: 400 },
      );
    }

    const { agencyId, businessId, email, role } = parsed.data;
    const supabase = await createSupabaseServerClient();

    if (businessId) {
      const { data: business } = await supabase
        .from("businesses")
        .select("id, agency_id")
        .eq("id", businessId)
        .eq("agency_id", agencyId)
        .maybeSingle();

      if (!business) {
        return NextResponse.json(
          { error: "Target business not found in this agency." },
          { status: 404 },
        );
      }

      if (
        !canManageBusinessTeam(auth, {
          id: String(business.id),
          agencyId: String(business.agency_id),
        })
      ) {
        throw new ServiceHttpError(
          403,
          "You do not have permission to invite users to this business.",
        );
      }
    } else {
      assertCanManageAgency(auth, agencyId);
    }

    const token = randomBytes(24).toString("hex");
    const { data: invitation, error } = await supabase
      .from("invitations")
      .insert({
        token,
        agency_id: agencyId,
        business_id: businessId,
        email,
        role,
        invited_by_user_id: auth.userId,
      })
      .select("*")
      .single();

    if (error || !invitation) {
      return NextResponse.json(
        { error: "Unable to create invitation." },
        { status: 500 },
      );
    }

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId,
      businessId,
      action: "invitation.created",
      targetType: "invitation",
      targetId: String(invitation.id),
      metadata: { role },
    });

    return NextResponse.json(
      {
        invitation,
        invitePath: `/invite/${token}`,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to create invitation." },
      { status: 500 },
    );
  }
}
