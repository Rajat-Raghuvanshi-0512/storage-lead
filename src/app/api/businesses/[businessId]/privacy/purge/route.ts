import { NextResponse } from "next/server";
import { z } from "zod";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import {
  assertCanManageAgency,
  assertCanManageBusiness,
} from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseAdminClient } from "@/server/supabase/admin";
import { createSupabaseServerClient } from "@/server/supabase/server";

const purgeInputSchema = z.object({
  confirmationName: z.string().trim().min(1),
  scope: z.enum(["enquiries_only", "full_business"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = purgeInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide confirmation name and valid deletion scope." },
        { status: 400 },
      );
    }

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

    const ownership = {
      id: String(business.id),
      agencyId: String(business.agency_id),
    };

    assertCanManageBusiness(auth, ownership);

    if (
      parsed.data.confirmationName.toLowerCase() !==
      String(business.name).trim().toLowerCase()
    ) {
      return NextResponse.json(
        {
          error:
            "Confirmation name does not match this business name. No data was deleted.",
        },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();

    if (parsed.data.scope === "full_business") {
      // Permanent business deletion requires agency owner/admin authority
      assertCanManageAgency(auth, ownership.agencyId);

      await admin.from("businesses").delete().eq("id", businessId);

      await writeAuditLog({
        actorUserId: auth.userId,
        agencyId: ownership.agencyId,
        businessId: null,
        action: "business.permanently_deleted",
        targetType: "business",
        targetId: businessId,
      });

      return NextResponse.json({ deleted: true, scope: "full_business" });
    }

    // Purge personal enquiry records (leads, messages, conversations) while retaining approved FAQs/config
    await admin.from("leads").delete().eq("business_id", businessId);
    await admin.from("messages").delete().eq("business_id", businessId);
    await admin.from("conversations").delete().eq("business_id", businessId);

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: ownership.agencyId,
      businessId,
      action: "privacy.enquiries_purged",
      targetType: "business",
      targetId: businessId,
    });

    return NextResponse.json({ deleted: true, scope: "enquiries_only" });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to complete data deletion request." },
      { status: 500 },
    );
  }
}
