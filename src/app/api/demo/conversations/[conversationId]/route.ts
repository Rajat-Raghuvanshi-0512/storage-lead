import { NextResponse } from "next/server";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import { getRepository } from "@/server/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  try {
    const { conversationId } = await context.params;
    const repository = getRepository();

    // Scoped strictly to Harbourside Demo business — cannot read Northgate or other businesses
    const conversation = await repository.getConversationForBusiness(
      conversationId,
      DEMO_IDS.harboursideBusinessId,
    );

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 },
      );
    }

    const messages = await repository.listMessagesForConversation(
      conversation.id,
      DEMO_IDS.harboursideBusinessId,
    );

    return NextResponse.json({ conversation, messages });
  } catch {
    return NextResponse.json(
      { error: "Unable to load conversation history." },
      { status: 500 },
    );
  }
}
