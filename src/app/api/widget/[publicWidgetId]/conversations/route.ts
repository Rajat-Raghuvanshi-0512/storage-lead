import { NextResponse } from "next/server";
import { getRepository } from "@/server/repository";
import {
  guardPublicWidgetRequest,
  handleWidgetOptions,
} from "@/server/security/widget-guard";

export async function OPTIONS(
  request: Request,
  context: { params: Promise<{ publicWidgetId: string }> },
) {
  const { publicWidgetId } = await context.params;
  return handleWidgetOptions(request, publicWidgetId);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ publicWidgetId: string }> },
) {
  try {
    const { publicWidgetId } = await context.params;
    const guard = await guardPublicWidgetRequest({
      request,
      publicWidgetId,
      bucket: "conversations",
      maxRequests: 15,
      windowMs: 60_000,
    });

    if (!guard.ok) return guard.response;

    const { widget, business } = guard.resolved;
    const repository = getRepository();
    const usage = await repository.getBusinessUsageSummary(business.id);

    if (usage.limitReached) {
      return NextResponse.json(
        {
          conversationId: null,
          limitReached: true,
        },
        { status: 200, headers: guard.headers },
      );
    }

    const conversation = await repository.createConversation({
      agencyId: business.agencyId,
      businessId: business.id,
      locationId: widget.locationId,
      widgetId: widget.id,
    });

    return NextResponse.json(
      {
        conversationId: conversation.id,
        limitReached: false,
      },
      { status: 201, headers: guard.headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to start conversation." },
      { status: 500 },
    );
  }
}
