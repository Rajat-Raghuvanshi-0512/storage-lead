import { connection, NextResponse } from "next/server";
import { requireAuthContext } from "@/server/auth/context";
import {
  assertCanAccessAgency,
  canManageAgency,
} from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function GET(request: Request) {
  await connection();
  try {
    const auth = await requireAuthContext();
    const { searchParams } = new URL(request.url);
    const requestedAgencyId = searchParams.get("agencyId");

    const agencyId =
      requestedAgencyId ?? auth.agencyMemberships[0]?.agencyId ?? null;

    if (!agencyId) {
      return NextResponse.json(
        { error: "No agency workspace assigned to this account." },
        { status: 403 },
      );
    }

    assertCanAccessAgency(auth, agencyId);
    const isAdmin = canManageAgency(auth, agencyId);

    // User-scoped Supabase client: PostgreSQL RLS enforces agency boundaries
    const supabase = await createSupabaseServerClient();

    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    ).toISOString();

    const [
      agencyRes,
      businessesRes,
      locationsRes,
      widgetsRes,
      leadsRes,
      monthConvsRes,
      monthUsageRes,
      agencyMembersRes,
      businessMembersRes,
      invitationsRes,
    ] = await Promise.all([
      supabase
        .from("agencies")
        .select("id, name, slug, created_at")
        .eq("id", agencyId)
        .single(),
      supabase
        .from("businesses")
        .select(
          "id, agency_id, name, contact_email, timezone, default_locale, default_currency, monthly_conversation_limit, is_demo, archived_at, created_at",
        )
        .eq("agency_id", agencyId)
        .order("created_at", { ascending: false }),
      supabase
        .from("locations")
        .select("id, business_id, name, address_summary, timezone, is_active")
        .eq("agency_id", agencyId)
        .order("name", { ascending: true }),
      supabase
        .from("widgets")
        .select("id, business_id, public_widget_id, assistant_name, is_active")
        .eq("agency_id", agencyId),
      supabase
        .from("leads")
        .select(
          "id, business_id, location_id, visitor_name, email, phone, storage_requirement, move_in_date, lead_status, consent_to_contact, created_at",
        )
        .eq("agency_id", agencyId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("conversations")
        .select("id, business_id, created_at")
        .eq("agency_id", agencyId)
        .gte("created_at", monthStart),
      supabase
        .from("usage_events")
        .select("business_id, event_type, input_tokens, output_tokens")
        .eq("agency_id", agencyId)
        .gte("created_at", monthStart),
      supabase
        .from("agency_memberships")
        .select("id, user_id, role, created_at, profiles(email, full_name)")
        .eq("agency_id", agencyId),
      supabase
        .from("business_memberships")
        .select(
          "id, business_id, user_id, role, created_at, profiles(email, full_name), businesses(name)",
        )
        .eq("agency_id", agencyId),
      isAdmin
        ? supabase
            .from("invitations")
            .select(
              "id, token, business_id, email, role, accepted_at, expires_at, created_at, businesses(name)",
            )
            .eq("agency_id", agencyId)
            .is("accepted_at", null)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    const businesses = businessesRes.data ?? [];
    const locations = locationsRes.data ?? [];
    const widgets = widgetsRes.data ?? [];
    const leads = leadsRes.data ?? [];
    const monthConvs = monthConvsRes.data ?? [];
    const monthUsage = monthUsageRes.data ?? [];

    const usageByBusiness = businesses.map((biz) => {
      const bizId = String(biz.id);
      const convCount = monthConvs.filter((c) => c.business_id === bizId).length;
      const bizEvents = monthUsage.filter((e) => e.business_id === bizId);
      const chatTurns = bizEvents.filter(
        (e) => e.event_type === "chat_turn",
      ).length;
      const inputTokens = bizEvents.reduce(
        (acc, e) => acc + Number(e.input_tokens ?? 0),
        0,
      );
      const outputTokens = bizEvents.reduce(
        (acc, e) => acc + Number(e.output_tokens ?? 0),
        0,
      );
      const limit = Number(biz.monthly_conversation_limit ?? 500);
      return {
        businessId: bizId,
        businessName: String(biz.name),
        conversationsThisMonth: convCount,
        monthlyConversationLimit: limit,
        chatTurnsThisMonth: chatTurns,
        leadsCount: leads.filter((l) => l.business_id === bizId).length,
        inputTokens,
        outputTokens,
      };
    });

    return NextResponse.json({
      agency: agencyRes.data,
      memberships: auth.agencyMemberships,
      permissions: {
        canManageAgency: isAdmin,
      },
      businesses,
      locations,
      widgets,
      leads,
      usageByBusiness,
      agencyMembers: agencyMembersRes.data ?? [],
      businessMembers: businessMembersRes.data ?? [],
      pendingInvitations: invitationsRes.data ?? [],
    });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to load agency workspace." },
      { status: 500 },
    );
  }
}
