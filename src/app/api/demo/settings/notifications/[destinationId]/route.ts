import { NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getRepository } from "@/server/repository";
import { guardDemoMutationRequest } from "@/server/security/demo-guard";
import {
  removeBusinessNotificationDestination,
  toggleBusinessNotificationDestination,
} from "@/server/services/business-ops";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ destinationId: string }> },
) {
  const blocked = await guardDemoMutationRequest(request, "notifications-toggle", 15);
  if (blocked) return blocked;

  try {
    const { destinationId } = await context.params;
    const body = (await request.json().catch(() => null)) as unknown;
    const repository = getRepository();

    const destination = await toggleBusinessNotificationDestination({
      businessId: DEMO_IDS.harboursideBusinessId,
      destinationId,
      rawInput: body,
      repository,
    });

    return NextResponse.json({ destination }, { status: 200 });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to update notification destination." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ destinationId: string }> },
) {
  const blocked = await guardDemoMutationRequest(request, "notifications-delete", 15);
  if (blocked) return blocked;

  try {
    const { destinationId } = await context.params;
    const repository = getRepository();

    const result = await removeBusinessNotificationDestination({
      businessId: DEMO_IDS.harboursideBusinessId,
      destinationId,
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
      { error: "Unable to delete notification destination." },
      { status: 500 },
    );
  }
}
