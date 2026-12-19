import { NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getRepository } from "@/server/repository";
import { guardDemoMutationRequest } from "@/server/security/demo-guard";
import { setBusinessUsageLimit } from "@/server/services/business-ops";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function PATCH(request: Request) {
  const blocked = await guardDemoMutationRequest(request, "usage-limit", 10);
  if (blocked) return blocked;

  try {
    const body = (await request.json().catch(() => null)) as unknown;
    const repository = getRepository();

    const result = await setBusinessUsageLimit({
      businessId: DEMO_IDS.harboursideBusinessId,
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
      { error: "Unable to update monthly conversation limit." },
      { status: 500 },
    );
  }
}
