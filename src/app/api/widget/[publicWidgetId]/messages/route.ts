import { NextResponse } from "next/server";
import { getRepository } from "@/server/repository";
import { readBoundedJsonBody } from "@/server/security/rate-limit";
import {
  guardPublicWidgetRequest,
  handleWidgetOptions,
} from "@/server/security/widget-guard";
import {
  handleWidgetMessage,
  ServiceHttpError,
} from "@/server/services/widget-chat";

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
  let corsHeaders: Record<string, string> = {};
  try {
    const { publicWidgetId } = await context.params;
    const guard = await guardPublicWidgetRequest({
      request,
      publicWidgetId,
      bucket: "messages",
      maxRequests: 25,
      windowMs: 60_000,
    });
    if (!guard.ok) return guard.response;
    corsHeaders = guard.headers;

    const bodyResult = await readBoundedJsonBody(request);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.error },
        { status: bodyResult.status, headers: corsHeaders },
      );
    }

    const repository = getRepository();
    const result = await handleWidgetMessage({
      publicWidgetId,
      rawInput: bodyResult.data,
      repository,
    });

    return NextResponse.json(result, { status: 200, headers: corsHeaders });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message, fieldErrors: error.fieldErrors },
        { status: error.statusCode, headers: corsHeaders },
      );
    }
    return NextResponse.json(
      { error: "Unable to process message right now." },
      { status: 500, headers: corsHeaders },
    );
  }
}
