import { NextResponse } from "next/server";
import { leadUpdateInputSchema } from "@/domain/leads/schema";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanAccessBusiness } from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ businessId: string; leadId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId, leadId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = leadUpdateInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid lead update." },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: business } = await supabase
      .from("businesses")
      .select("id, agency_id")
      .eq("id", businessId)
      .maybeSingle();

    if (!business) {
      return NextResponse.json(
        { error: "Business not found." },
        { status: 404 },
      );
    }

    assertCanAccessBusiness(auth, {
      id: String(business.id),
      agencyId: String(business.agency_id),
    });

    const patch: Record<string, unknown> = {};
    if (parsed.data.leadStatus !== undefined) {
      patch.lead_status = parsed.data.leadStatus;
    }
    if (parsed.data.internalNotes !== undefined) {
      patch.internal_notes = parsed.data.internalNotes;
    }

    const { data: updated, error } = await supabase
      .from("leads")
      .update(patch)
      .eq("id", leadId)
      .eq("business_id", businessId)
      .select("*")
      .maybeSingle();

    if (error || !updated) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ lead: updated });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to update lead." },
      { status: 500 },
    );
  }
}
