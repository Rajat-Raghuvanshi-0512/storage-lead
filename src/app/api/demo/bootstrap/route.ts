import { connection, NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getAiRuntimeMode, getEmailRuntimeMode } from "@/server/env";
import { getRepository } from "@/server/repository";

export async function GET() {
  await connection();
  try {
    const repository = getRepository();
    const resolved = await repository.resolveWidgetByPublicId(
      DEMO_IDS.harboursidePublicWidgetId,
    );

    if (!resolved) {
      return NextResponse.json(
        {
          error:
            "Demo widget configuration not found. If Supabase is configured, run supabase/migrations and supabase/seed.sql first.",
        },
        { status: 404 },
      );
    }

    const usage = await repository.getBusinessUsageSummary(
      resolved.business.id,
    );

    return NextResponse.json({
      widget: {
        publicWidgetId: resolved.widget.publicWidgetId,
        assistantName: resolved.widget.assistantName,
        welcomeMessage: resolved.widget.welcomeMessage,
        suggestedQuestions: resolved.widget.suggestedQuestions,
        primaryColor: resolved.widget.primaryColor,
      },
      business: {
        name: resolved.business.name,
        isDemo: resolved.business.isDemo,
        timezone: resolved.business.timezone,
      },
      locations: resolved.locations.map((loc) => ({
        id: loc.id,
        name: loc.name,
        addressSummary: loc.addressSummary,
      })),
      usage: {
        conversationsThisMonth: usage.conversationsThisMonth,
        monthlyConversationLimit: usage.monthlyConversationLimit,
        limitReached: usage.limitReached,
      },
      runtime: {
        aiMode: getAiRuntimeMode(),
        emailMode: getEmailRuntimeMode(),
        persistenceMode: repository.persistenceMode,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    console.error(
      JSON.stringify({ event: "demo_bootstrap_failed", message }),
    );
    if (message.startsWith("SUPABASE_SCHEMA_MISSING:")) {
      return NextResponse.json(
        { error: message.replace("SUPABASE_SCHEMA_MISSING: ", "") },
        { status: 503 },
      );
    }
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "development"
            ? `Unable to load demo configuration: ${message}`
            : "Unable to load demo configuration.",
      },
      { status: 500 },
    );
  }
}
