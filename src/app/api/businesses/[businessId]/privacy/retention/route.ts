import { NextResponse } from "next/server";
import { z } from "zod";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageBusiness } from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

const retentionInputSchema = z.object({
  dataRetentionDays: z
    .number()
    .int("Retention period must be a whole number of days.")
    .min(30, "Retention period must be at least 30 days.")
    .max(2555, "Retention period cannot exceed 2,555 days (7 years)."),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = retentionInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid retention duration.",
        },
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

    const { data: updated, error } = await supabase
      .from("businesses")
      .update({ data_retention_days: parsed.data.dataRetentionDays })
      .eq("id", businessId)
      .select("id, data_retention_days")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Unable to update retention policy." },
        { status: 500 },
      );
    }

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(business.agency_id),
      businessId,
      action: "privacy.retention_updated",
      targetType: "business",
      targetId: businessId,
      metadata: { dataRetentionDays: parsed.data.dataRetentionDays },
    });

    return NextResponse.json({
      dataRetentionDays: Number(updated.data_retention_days),
    });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to update retention policy." },
      { status: 500 },
    );
  }
}
