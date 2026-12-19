import { NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getRepository } from "@/server/repository";
import { guardDemoMutationRequest } from "@/server/security/demo-guard";
import { updateBusinessLead } from "@/server/services/business-ops";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ leadId: string }> },
) {
  const blocked = await guardDemoMutationRequest(request, "lead-update");
  if (blocked) return blocked;

  try {
    const { leadId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const repository = getRepository();

    const lead = await updateBusinessLead({
      businessId: DEMO_IDS.harboursideBusinessId,
      leadId,
      rawInput: body,
      repository,
    });

    return NextResponse.json({ lead }, { status: 200 });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to update lead." },
      { status: 500 },
    );
  }
}
