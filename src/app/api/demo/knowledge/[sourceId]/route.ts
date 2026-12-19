import { NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getRepository } from "@/server/repository";
import { guardDemoMutationRequest } from "@/server/security/demo-guard";
import { updateAndOptionallyReindexKnowledgeSource } from "@/server/services/knowledge";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sourceId: string }> },
) {
  const blocked = await guardDemoMutationRequest(request, "knowledge-update");
  if (blocked) return blocked;

  try {
    const { sourceId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const repository = getRepository();

    const result = await updateAndOptionallyReindexKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      sourceId,
      rawInput: body,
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
      { error: "Unable to update knowledge source." },
      { status: 500 },
    );
  }
}
