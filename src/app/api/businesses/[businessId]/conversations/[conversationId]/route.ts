import { connection, NextResponse } from "next/server";
import { requireAuthContext } from "@/server/auth/context";
import { assertCanAccessBusiness } from "@/server/auth/permissions";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ businessId: string; conversationId: string }> },
) {
  await connection();
  try {
    const auth = await requireAuthContext();
    const { businessId, conversationId } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { data: business } = await supabase
      .from("businesses")
      .select("id, agency_id")
      .eq("id", businessId)
      .maybeSingle();

    if (!business) {
      return NextResponse.json(
        { error: "Business not found." },
        { status: 404 },
      );
    }

    assertCanAccessBusiness(auth, {
      id: String(business.id),
      agencyId: String(business.agency_id),
    });

    const { data: conversation } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .eq("business_id", businessId)
      .maybeSingle();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 },
      );
    }

    const { data: messages } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .eq("business_id", businessId)
      .order("created_at", { ascending: true });

    return NextResponse.json({
      conversation,
      messages: messages ?? [],
    });
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to load conversation." },
      { status: 500 },
    );
  }
}
