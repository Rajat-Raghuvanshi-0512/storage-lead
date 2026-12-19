import { NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getRepository } from "@/server/repository";
import { guardDemoMutationRequest } from "@/server/security/demo-guard";
import { addBusinessNotificationDestination } from "@/server/services/business-ops";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function POST(request: Request) {
  const blocked = await guardDemoMutationRequest(request, "notifications-add", 10);
  if (blocked) return blocked;

  try {
    const body = (await request.json().catch(() => null)) as unknown;
    const repository = getRepository();

    const destination = await addBusinessNotificationDestination({
      businessId: DEMO_IDS.harboursideBusinessId,
      rawInput: body,
      repository,
    });

    return NextResponse.json({ destination }, { status: 201 });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to add notification destination." },
      { status: 500 },
    );
  }
}
