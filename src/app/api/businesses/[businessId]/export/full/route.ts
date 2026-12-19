import { connection, NextResponse } from "next/server";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageBusiness } from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  await connection();
  try {
    const auth = await requireAuthContext();
    const { businessId } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { data: business } = await supabase
      .from("businesses")
      .select("*")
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

    const [
      locationsRes,
      widgetsRes,
      knowledgeRes,
      conversationsRes,
      messagesRes,
      leadsRes,
      notificationsRes,
    ] = await Promise.all([
      supabase.from("locations").select("*").eq("business_id", businessId),
      supabase.from("widgets").select("*").eq("business_id", businessId),
      supabase
        .from("knowledge_sources")
        .select("*")
        .eq("business_id", businessId),
      supabase.from("conversations").select("*").eq("business_id", businessId),
      supabase
        .from("messages")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: true }),
      supabase.from("leads").select("*").eq("business_id", businessId),
      supabase
        .from("notification_destinations")
        .select("*")
        .eq("business_id", businessId),
    ]);

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(business.agency_id),
      businessId,
      action: "business.data_exported",
      targetType: "business",
      targetId: businessId,
      metadata: {
        leadsCount: leadsRes.data?.length ?? 0,
        conversationsCount: conversationsRes.data?.length ?? 0,
      },
    });

    const stamp = new Date().toISOString().slice(0, 10);
    const bundle = {
      exportedAt: new Date().toISOString(),
      business,
      locations: locationsRes.data ?? [],
      widgets: widgetsRes.data ?? [],
      knowledgeSources: knowledgeRes.data ?? [],
      notificationDestinations: notificationsRes.data ?? [],
      conversations: conversationsRes.data ?? [],
      messages: messagesRes.data ?? [],
      leads: leadsRes.data ?? [],
    };

    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="business-export-${businessId.slice(0, 8)}-${stamp}.json"`,
      },
    });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to export business data." },
      { status: 500 },
    );
  }
}
