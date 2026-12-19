import { NextResponse } from "next/server";
import { createLocationInputSchema } from "@/domain/auth/schema";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageBusiness } from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = createLocationInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid location input." },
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

    assertCanManageBusiness(auth, {
      id: String(business.id),
      agencyId: String(business.agency_id),
    });

    const { data: location, error } = await supabase
      .from("locations")
      .insert({
        agency_id: business.agency_id,
        business_id: business.id,
        name: parsed.data.name,
        address_summary: parsed.data.addressSummary,
        timezone: parsed.data.timezone,
        is_active: true,
      })
      .select("*")
      .single();

    if (error || !location) {
      return NextResponse.json(
        { error: "Unable to create location." },
        { status: 500 },
      );
    }

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(business.agency_id),
      businessId: String(business.id),
      action: "location.created",
      targetType: "location",
      targetId: String(location.id),
    });

    return NextResponse.json({ location }, { status: 201 });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to create location." },
      { status: 500 },
    );
  }
}
