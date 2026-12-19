import { NextResponse } from "next/server";
import { updateBusinessInputSchema } from "@/domain/auth/schema";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import {
  assertCanManageAgency,
  assertCanManageBusiness,
} from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = updateBusinessInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid business update." },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("businesses")
      .select("id, agency_id")
      .eq("id", businessId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { error: "Business not found." },
        { status: 404 },
      );
    }

    assertCanManageBusiness(auth, {
      id: String(existing.id),
      agencyId: String(existing.agency_id),
    });

    // Monthly conversation caps and business archival are strictly agency-admin operations
    if (
      parsed.data.monthlyConversationLimit !== undefined ||
      parsed.data.archived !== undefined
    ) {
      assertCanManageAgency(auth, String(existing.agency_id));
    }

    const patch: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) patch.name = parsed.data.name;
    if (parsed.data.contactEmail !== undefined) {
      patch.contact_email = parsed.data.contactEmail;
    }
    if (parsed.data.timezone !== undefined) patch.timezone = parsed.data.timezone;
    if (parsed.data.monthlyConversationLimit !== undefined) {
      patch.monthly_conversation_limit = parsed.data.monthlyConversationLimit;
    }
    if (parsed.data.archived !== undefined) {
      patch.archived_at = parsed.data.archived ? new Date().toISOString() : null;
    }

    const { data: updated, error } = await supabase
      .from("businesses")
      .update(patch)
      .eq("id", businessId)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Unable to update business." },
        { status: 500 },
      );
    }

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(existing.agency_id),
      businessId,
      action:
        parsed.data.archived !== undefined
          ? parsed.data.archived
            ? "business.archived"
            : "business.restored"
          : "business.updated",
      targetType: "business",
      targetId: businessId,
    });

    return NextResponse.json({ business: updated });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to update business." },
      { status: 500 },
    );
  }
}
