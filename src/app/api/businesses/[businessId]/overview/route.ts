import { connection, NextResponse } from "next/server";
import { requireAuthContext } from "@/server/auth/context";
import {
  assertCanAccessBusiness,
  canAccessAgency,
  canManageBusiness,
} from "@/server/auth/permissions";
import { getAiRuntimeMode } from "@/server/env";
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

    // RLS ensures an operator cannot even discover another business's row
    const { data: business } = await supabase
      .from("businesses")
      .select(
        "id, agency_id, name, contact_email, timezone, default_locale, default_currency, monthly_conversation_limit, data_retention_days, is_demo, archived_at, created_at",
      )
      .eq("id", businessId)
      .maybeSingle();

    if (!business) {
      return NextResponse.json(
        { error: "Storage business not found." },
        { status: 404 },
      );
    }

    const ownership = {
      id: String(business.id),
      agencyId: String(business.agency_id),
    };
    assertCanAccessBusiness(auth, ownership);

    const canManage = canManageBusiness(auth, ownership);
    const isAgencyUser = canAccessAgency(auth, ownership.agencyId);

    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    ).toISOString();

    const [
      locationsRes,
      widgetsRes,
      leadsRes,
      conversationsRes,
      knowledgeRes,
      notificationsRes,
      monthConvsCountRes,
    ] = await Promise.all([
      supabase
        .from("locations")
        .select("*")
        .eq("business_id", businessId)
        .order("name", { ascending: true }),
      supabase
        .from("widgets")
        .select(
          "id, public_widget_id, assistant_name, welcome_message, suggested_questions, primary_color, logo_url, allowed_origins, is_active",
        )
        .eq("business_id", businessId),
      supabase
        .from("leads")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("conversations")
        .select("*")
        .eq("business_id", businessId)
        .order("updated_at", { ascending: false })
        .limit(100),
      supabase
        .from("knowledge_sources")
        .select("*")
        .eq("business_id", businessId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("notification_destinations")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: true }),
      supabase
        .from("conversations")
        .select("id", { count: "exact", head: true })
        .eq("business_id", businessId)
        .gte("created_at", monthStart),
    ]);

    return NextResponse.json({
      // Never expose agency wholesale settings or sibling businesses
      business: {
        id: String(business.id),
        name: String(business.name),
        contactEmail: String(business.contact_email),
        timezone: String(business.timezone),
        defaultLocale: String(business.default_locale),
        defaultCurrency: String(business.default_currency),
        monthlyConversationLimit: Number(
          business.monthly_conversation_limit ?? 500,
        ),
        dataRetentionDays: Number(business.data_retention_days ?? 365),
        isDemo: Boolean(business.is_demo),
      },
      permissions: {
        canManage,
        isAgencyUser,
      },
      locations: locationsRes.data ?? [],
      widgets: widgetsRes.data ?? [],
      leads: leadsRes.data ?? [],
      conversations: conversationsRes.data ?? [],
      knowledgeSources: knowledgeRes.data ?? [],
      notificationDestinations: notificationsRes.data ?? [],
      usage: {
        conversationsThisMonth: monthConvsCountRes.count ?? 0,
        monthlyConversationLimit: Number(
          business.monthly_conversation_limit ?? 500,
        ),
      },
      embeddingsEnabled: getAiRuntimeMode() === "live_openai",
    });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to load business portal." },
      { status: 500 },
    );
  }
}
