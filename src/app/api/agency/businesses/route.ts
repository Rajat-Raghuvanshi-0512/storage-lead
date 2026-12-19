import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createBusinessInputSchema } from "@/domain/auth/schema";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanAccessAgency } from "@/server/auth/permissions";
import { logSafeEvent } from "@/server/observability/logger";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(request: Request) {
  try {
    const auth = await requireAuthContext();
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = createBusinessInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid business input." },
        { status: 400 },
      );
    }

    assertCanAccessAgency(auth, parsed.data.agencyId);

    const supabase = await createSupabaseServerClient();

    // 1. Create client business (RLS verifies agency membership)
    const { data: business, error: bizErr } = await supabase
      .from("businesses")
      .insert({
        agency_id: parsed.data.agencyId,
        name: parsed.data.name,
        contact_email: parsed.data.contactEmail,
        timezone: parsed.data.timezone,
        default_locale: parsed.data.defaultLocale,
        default_currency: parsed.data.defaultCurrency,
        is_demo: false,
      })
      .select("*")
      .single();

    if (bizErr || !business) {
      logSafeEvent("error", "agency_business_create_failed", {
        agencyId: parsed.data.agencyId,
        pgCode: bizErr?.code ?? "unknown",
      });
      return NextResponse.json(
        { error: "Unable to create storage business." },
        { status: 500 },
      );
    }

    // 2. Provision initial location, public widget, and default notification email
    const publicWidgetId = `wid_${randomBytes(8).toString("hex")}`;

    const [locationRes, widgetRes, notifRes] = await Promise.all([
      supabase
        .from("locations")
        .insert({
          agency_id: parsed.data.agencyId,
          business_id: business.id,
          name: parsed.data.firstLocationName,
          address_summary: parsed.data.firstLocationAddress,
          timezone: parsed.data.timezone,
          is_active: true,
        })
        .select("*")
        .single(),
      supabase
        .from("widgets")
        .insert({
          public_widget_id: publicWidgetId,
          agency_id: parsed.data.agencyId,
          business_id: business.id,
          assistant_name: `${parsed.data.name} Assistant`,
          welcome_message: `Hello! Ask a question about ${parsed.data.name} or share your storage requirements so our team can help.`,
          suggested_questions: [
            "What are your access and opening hours?",
            "What storage unit sizes do you offer?",
            "Do I need insurance for stored items?",
          ],
          primary_color: "#3878EE",
          allowed_origins: ["http://localhost:3000"],
          is_active: true,
        })
        .select("*")
        .single(),
      supabase.from("notification_destinations").insert({
        agency_id: parsed.data.agencyId,
        business_id: business.id,
        channel: "email",
        recipient_email: parsed.data.contactEmail,
        is_active: true,
      }),
    ]);

    if (locationRes.error || widgetRes.error || notifRes.error) {
      logSafeEvent("warn", "agency_business_initial_provisioning_partial", {
        agencyId: parsed.data.agencyId,
        businessId: String(business.id),
        locationCode: locationRes.error?.code ?? null,
        widgetCode: widgetRes.error?.code ?? null,
        notificationCode: notifRes.error?.code ?? null,
      });
    }

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: parsed.data.agencyId,
      businessId: String(business.id),
      action: "business.created",
      targetType: "business",
      targetId: String(business.id),
    });

    return NextResponse.json(
      {
        business,
        location: locationRes.data ?? null,
        widget: widgetRes.data ?? null,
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
      { error: "Unable to create business." },
      { status: 500 },
    );
  }
}
