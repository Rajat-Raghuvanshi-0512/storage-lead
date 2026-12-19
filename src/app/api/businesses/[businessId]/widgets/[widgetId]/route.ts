import { NextResponse } from "next/server";
import { widgetUpdateInputSchema } from "@/domain/widget/schema";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageBusiness } from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ businessId: string; widgetId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId, widgetId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = widgetUpdateInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid widget configuration.",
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

    const patch: Record<string, unknown> = {};
    if (parsed.data.assistantName !== undefined) {
      patch.assistant_name = parsed.data.assistantName;
    }
    if (parsed.data.welcomeMessage !== undefined) {
      patch.welcome_message = parsed.data.welcomeMessage;
    }
    if (parsed.data.suggestedQuestions !== undefined) {
      patch.suggested_questions = parsed.data.suggestedQuestions;
    }
    if (parsed.data.primaryColor !== undefined) {
      patch.primary_color = parsed.data.primaryColor;
    }
    if (parsed.data.logoUrl !== undefined) {
      patch.logo_url = parsed.data.logoUrl;
    }
    if (parsed.data.allowedOrigins !== undefined) {
      patch.allowed_origins = parsed.data.allowedOrigins;
    }
    if (parsed.data.isActive !== undefined) {
      patch.is_active = parsed.data.isActive;
    }

    const { data: updated, error } = await supabase
      .from("widgets")
      .update(patch)
      .eq("id", widgetId)
      .eq("business_id", businessId)
      .select("*")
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
      action: "widget.updated",
      targetType: "widget",
      targetId: widgetId,
      metadata: {
        updatedKeys: Object.keys(patch),
      },
    });

    return NextResponse.json({ widget: updated });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to update widget branding." },
      { status: 500 },
    );
  }
}
