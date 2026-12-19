import { connection, NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getAiRuntimeMode, getEmailRuntimeMode } from "@/server/env";
import { getRepository } from "@/server/repository";

export async function GET() {
  await connection();
  try {
    const repository = getRepository();
    const businessId = DEMO_IDS.harboursideBusinessId;

    const [usage, destinations, locations] = await Promise.all([
      repository.getBusinessUsageSummary(businessId),
      repository.listNotificationDestinationsForBusiness(businessId),
      repository.listLocationsForBusiness(businessId),
    ]);

    return NextResponse.json({
      usage,
      destinations,
      locations,
      runtime: {
        aiMode: getAiRuntimeMode(),
        emailMode: getEmailRuntimeMode(),
        persistenceMode: repository.persistenceMode,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load usage and notification settings." },
      { status: 500 },
    );
  }
}
