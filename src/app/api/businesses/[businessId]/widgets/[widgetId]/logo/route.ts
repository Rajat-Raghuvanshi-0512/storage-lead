import { NextResponse } from "next/server";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageBusiness } from "@/server/auth/permissions";
import { validateLogoBinary } from "@/server/security/logo-upload";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ businessId: string; widgetId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId, widgetId } = await context.params;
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

    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a PNG, JPEG, or WebP logo file." },
        { status: 400 },
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const validated = validateLogoBinary({
      mimeType: file.type,
      bytes,
    });

    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const { data: updated, error } = await supabase
      .from("widgets")
      .update({ logo_url: validated.dataUrl })
      .eq("id", widgetId)
      .eq("business_id", businessId)
      .select("id, logo_url")
      .maybeSingle();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Widget not found for this business." },
        { status: 404 },
      );
    }

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(business.agency_id),
      businessId,
      action: "widget.logo_updated",
      targetType: "widget",
      targetId: widgetId,
      metadata: { mimeType: validated.mimeType, byteLength: bytes.byteLength },
    });

    return NextResponse.json({ logoUrl: updated.logo_url });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to upload logo." },
      { status: 500 },
    );
  }
}
