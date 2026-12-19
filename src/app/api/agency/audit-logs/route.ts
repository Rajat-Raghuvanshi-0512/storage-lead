import { connection, NextResponse } from "next/server";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanManageAgency } from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function GET(request: Request) {
  await connection();
  try {
    const auth = await requireAuthContext();
    const { searchParams } = new URL(request.url);
    const agencyId =
      searchParams.get("agencyId") ??
      auth.agencyMemberships[0]?.agencyId ??
      null;

    if (!agencyId) {
      return NextResponse.json(
        { error: "No agency workspace assigned." },
        { status: 403 },
      );
    }

    assertCanManageAgency(auth, agencyId);

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("audit_logs")
      .select("id, actor_user_id, business_id, action, target_type, target_id, metadata, created_at")
      .eq("agency_id", agencyId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json(
        { error: "Unable to load audit logs." },
        { status: 500 },
      );
    }

    return NextResponse.json({ logs: data ?? [] });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to load audit logs." },
      { status: 500 },
    );
  }
}
