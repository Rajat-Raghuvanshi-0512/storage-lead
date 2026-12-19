import { connection, NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getAiRuntimeMode } from "@/server/env";
import { getRepository } from "@/server/repository";
import { guardDemoMutationRequest } from "@/server/security/demo-guard";
import { createAndIndexKnowledgeSource } from "@/server/services/knowledge";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function GET() {
  await connection();
  try {
    const repository = getRepository();
    const businessId = DEMO_IDS.harboursideBusinessId;
    const [sources, locations] = await Promise.all([
      repository.listKnowledgeSourcesForBusiness(businessId),
      repository.listLocationsForBusiness(businessId),
    ]);

    return NextResponse.json({
      sources,
      locations,
      embeddingsEnabled: getAiRuntimeMode() === "live_openai",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load knowledge sources." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const blocked = await guardDemoMutationRequest(request, "knowledge-create", 10);
  if (blocked) return blocked;

  try {
    const body = (await request.json().catch(() => null)) as unknown;
    const repository = getRepository();

    const result = await createAndIndexKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      rawInput: body,
      repository,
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
