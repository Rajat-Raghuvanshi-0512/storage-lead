import { NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getRepository } from "@/server/repository";
import { guardDemoMutationRequest } from "@/server/security/demo-guard";
import { reindexBusinessKnowledgeSource } from "@/server/services/knowledge";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function POST(
  request: Request,
  context: { params: Promise<{ sourceId: string }> },
) {
  const blocked = await guardDemoMutationRequest(request, "knowledge-reindex", 10);
  if (blocked) return blocked;

  try {
    const { sourceId } = await context.params;
    const repository = getRepository();

    const result = await reindexBusinessKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      sourceId,
      repository,
    });

    return NextResponse.json(result, { status: 200 });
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
