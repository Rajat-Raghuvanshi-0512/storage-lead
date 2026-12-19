import { NextResponse } from "next/server";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageBusiness } from "@/server/auth/permissions";
import { getRepository } from "@/server/repository";
import { reindexBusinessKnowledgeSource } from "@/server/services/knowledge";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ businessId: string; sourceId: string }> },
) {
  try {
    const auth = await requireAuthContext();
    const { businessId, sourceId } = await context.params;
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

    const result = await reindexBusinessKnowledgeSource({
      businessId,
      sourceId,
      repository: getRepository(),
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to re-index knowledge source." },
      { status: 500 },
    );
  }
}
