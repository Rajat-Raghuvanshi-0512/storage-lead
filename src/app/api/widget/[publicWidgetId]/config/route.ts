import { connection, NextResponse } from "next/server";
import { getAiRuntimeMode } from "@/server/env";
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

/**
 * Public widget configuration endpoint.
 * Never exposes agencyId, internal contact emails, prompts, or secrets.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ publicWidgetId: string }> },
) {
  await connection();
  try {
    const { publicWidgetId } = await context.params;
    const guard = await guardPublicWidgetRequest({
      request,
      publicWidgetId,
      bucket: "config",
      maxRequests: 60,
      windowMs: 60_000,
    });

    if (!guard.ok) return guard.response;

    const { widget, business, locations } = guard.resolved;
    const repository = getRepository();
    const usage = await repository.getBusinessUsageSummary(business.id);

    return NextResponse.json(
      {
        widget: {
          publicWidgetId: widget.publicWidgetId,
          assistantName: widget.assistantName,
          welcomeMessage: widget.welcomeMessage,
          suggestedQuestions: widget.suggestedQuestions,
          primaryColor: widget.primaryColor,
          logoUrl: widget.logoUrl,
        },
        business: {
          name: business.name,
          isDemo: business.isDemo,
        },
        locations: locations.map((loc) => ({
          id: loc.id,
          name: loc.name,
          addressSummary: loc.addressSummary,
        })),
        limitReached: usage.limitReached,
        aiMode: getAiRuntimeMode(),
      },
      { status: 200, headers: guard.headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load widget configuration." },
      { status: 500 },
    );
  }
}
