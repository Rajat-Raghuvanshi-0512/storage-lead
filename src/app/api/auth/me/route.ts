import { connection, NextResponse } from "next/server";
import { getAuthContext } from "@/server/auth/context";
import { getDefaultHomeRoute } from "@/server/auth/permissions";

export async function GET() {
  await connection();
  try {
    const user = await getAuthContext();
    return NextResponse.json({
      user,
      defaultRoute: user ? getDefaultHomeRoute(user) : "/login",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to resolve session." },
      { status: 500 },
    );
  }
}
