import { connection, NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getAiRuntimeMode, getEmailRuntimeMode } from "@/server/env";
import { getRepository } from "@/server/repository";

export async function GET() {
  await connection();
  try {
    const repository = getRepository();
    const businessId = DEMO_IDS.harboursideBusinessId;

    const [business, locations, leads, conversations] = await Promise.all([
      repository.getBusinessById(businessId),
      repository.listLocationsForBusiness(businessId),
      repository.listLeadsForBusiness(businessId),
      repository.listConversationsForBusiness(businessId),
    ]);

    return NextResponse.json({
      business: business
        ? {
            id: business.id,
            name: business.name,
            isDemo: business.isDemo,
          }
        : null,
      locations,
      leads,
      conversations,
      runtime: {
        aiMode: getAiRuntimeMode(),
        emailMode: getEmailRuntimeMode(),
        persistenceMode: repository.persistenceMode,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    console.error(JSON.stringify({ event: "demo_leads_failed", message }));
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
            ? `Unable to load demo leads: ${message}`
            : "Unable to load demo leads.",
      },
      { status: 500 },
    );
  }
}
