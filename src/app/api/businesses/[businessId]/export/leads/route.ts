import { connection, NextResponse } from "next/server";
import type { LeadRecord } from "@/domain/leads/schema";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanAccessBusiness } from "@/server/auth/permissions";
import { formatLeadsAsCsv } from "@/server/privacy/export";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function GET(
  request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  await connection();
  try {
    const auth = await requireAuthContext();
    const { businessId } = await context.params;
    const format = new URL(request.url).searchParams.get("format") === "json"
      ? "json"
      : "csv";

    const supabase = await createSupabaseServerClient();
    const { data: business } = await supabase
      .from("businesses")
      .select("id, agency_id, name")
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

    const [leadsRes, locsRes] = await Promise.all([
      supabase
        .from("leads")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(5000),
      supabase
        .from("locations")
        .select("id, name")
        .eq("business_id", businessId),
    ]);

    const locationMap = new Map<string, string>();
    for (const loc of locsRes.data ?? []) {
      locationMap.set(String(loc.id), String(loc.name));
    }

    const leads: LeadRecord[] = (leadsRes.data ?? []).map((row) => ({
      id: String(row.id),
      agencyId: String(row.agency_id),
      businessId: String(row.business_id),
      locationId: row.location_id ? String(row.location_id) : null,
      sourceWidgetId: row.source_widget_id ? String(row.source_widget_id) : null,
      conversationId: row.conversation_id ? String(row.conversation_id) : null,
      visitorName: row.visitor_name ? String(row.visitor_name) : null,
      email: row.email ? String(row.email) : null,
      phone: row.phone ? String(row.phone) : null,
      preferredContactMethod: row.preferred_contact_method
        ? (String(
            row.preferred_contact_method,
          ) as LeadRecord["preferredContactMethod"])
        : null,
      consentToContact: Boolean(row.consent_to_contact),
      consentTimestamp: row.consent_timestamp
        ? String(row.consent_timestamp)
        : null,
      storageRequirement: row.storage_requirement
        ? (String(row.storage_requirement) as LeadRecord["storageRequirement"])
        : null,
      propertyOrSpaceSize: row.property_or_space_size
        ? String(row.property_or_space_size)
        : null,
      moveInDate: row.move_in_date ? String(row.move_in_date) : null,
      expectedDuration: row.expected_duration
        ? String(row.expected_duration)
        : null,
      budgetRange: row.budget_range ? String(row.budget_range) : null,
      additionalNotes: row.additional_notes ? String(row.additional_notes) : null,
      internalNotes: row.internal_notes ? String(row.internal_notes) : null,
      leadStatus: String(row.lead_status) as LeadRecord["leadStatus"],
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }));

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(business.agency_id),
      businessId,
      action: "leads.exported",
      targetType: "business",
      targetId: businessId,
      metadata: { format, recordCount: leads.length },
    });

    const safeSlug = String(business.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      return new NextResponse(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            businessId,
            businessName: business.name,
            leadCount: leads.length,
            leads,
          },
          null,
          2,
        ),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="${safeSlug || "storage"}-leads-${stamp}.json"`,
          },
        },
      );
    }

    const csv = formatLeadsAsCsv(leads, locationMap);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeSlug || "storage"}-leads-${stamp}.csv"`,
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
      { error: "Unable to export leads." },
      { status: 500 },
    );
  }
}
