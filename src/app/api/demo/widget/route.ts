import { connection, NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getServerEnv } from "@/server/env";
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
        { error: "Demo widget not found." },
        { status: 404 },
      );
    }

    const env = getServerEnv();
    return NextResponse.json({
      widget: resolved.widget,
      widgetBaseUrl: env.WIDGET_BASE_URL ?? env.NEXT_PUBLIC_APP_URL,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load demo widget." },
      { status: 500 },
    );
  }
}
