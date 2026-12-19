import { NextResponse } from "next/server";
import { writeAuditLog } from "@/server/audit";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageBusiness } from "@/server/auth/permissions";
import { getRepository } from "@/server/repository";
import { createAndIndexKnowledgeSource } from "@/server/services/knowledge";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId } = await context.params;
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

    const body = (await request.json().catch(() => null)) as unknown;
    const result = await createAndIndexKnowledgeSource({
      businessId,
      rawInput: body,
      repository: getRepository(),
    });

    await writeAuditLog({
      actorUserId: auth.userId,
      agencyId: String(business.agency_id),
      businessId,
      action: "knowledge.created",
      targetType: "knowledge_source",
      targetId: result.source.id,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to create knowledge source." },
      { status: 500 },
    );
  }
}
