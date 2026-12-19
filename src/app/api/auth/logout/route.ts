import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/server/env";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function POST() {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign out." },
      { status: 500 },
    );
  }
}
