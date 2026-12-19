import "server-only";
import {
  conversationMessageInputSchema,
  type MessageRecord,
} from "@/domain/conversations/schema";
import {
  leadSubmissionInputSchema,
  type LeadRecord,
} from "@/domain/leads/schema";
import {
  accumulateVisitorRequirements,
  generateAssistantTurn,
} from "@/server/ai/assistant";
import type { EmbeddingProvider } from "@/server/ai/embeddings";
import {
  extractExplicitRequirements,
  type ExtractedStorageRequirements,
} from "@/server/ai/extract";
import { getAiRuntimeMode, type AiRuntimeMode } from "@/server/env";
import { retrieveApprovedKnowledge } from "@/server/knowledge/retrieve";
import {
  sendLeadNotification,
  type EmailSender,
  type NotificationResult,
} from "@/server/notifications/email";
import type { AppRepository } from "@/server/repository/types";

export class ServiceHttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ServiceHttpError";
  }
}

export interface WidgetMessageTurnResponse {
  conversationId: string | null;
  visitorMessage: MessageRecord | null;
  assistantMessage: MessageRecord;
  grounded: boolean;
  suggestStaffFollowUp: boolean;
  limitReached: boolean;
  extractedRequirements: ExtractedStorageRequirements;
  runtimeMode: AiRuntimeMode;
}

export const MAX_VISITOR_TURNS_PER_CONVERSATION = 30;

export async function handleWidgetMessage(params: {
  publicWidgetId: string;
  rawInput: unknown;
  repository: AppRepository;
  envOverride?: Record<string, string | undefined>;
  embeddingProviderOverride?: EmbeddingProvider;
}): Promise<WidgetMessageTurnResponse> {
  const {
    publicWidgetId,
    rawInput,
    repository,
    envOverride,
    embeddingProviderOverride,
  } = params;

  const parsed = conversationMessageInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ServiceHttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid message payload.",
    );
  }

  const resolved = await repository.resolveWidgetByPublicId(publicWidgetId);
  if (!resolved) {
    throw new ServiceHttpError(404, "Widget configuration not found.");
  }

  const { widget, business, locations } = resolved;

  let conversationId = parsed.data.conversationId ?? null;
  let history: MessageRecord[] = [];

  if (conversationId) {
    const existing = await repository.getConversationForBusiness(
      conversationId,
      business.id,
    );
    if (!existing) {
      throw new ServiceHttpError(
        403,
        "Conversation does not belong to this business widget.",
      );
    }
    history = await repository.listMessagesForConversation(
      conversationId,
      business.id,
    );

    const visitorTurnCount = history.filter(
      (msg) => msg.role === "visitor",
    ).length;
    if (visitorTurnCount >= MAX_VISITOR_TURNS_PER_CONVERSATION) {
      const accumulated = accumulateVisitorRequirements(
        history,
        parsed.data.content,
        locations,
      );
      return {
        conversationId,
        visitorMessage: null,
        assistantMessage: {
          id: "conversation-turn-limit-reached",
          conversationId,
          businessId: business.id,
          role: "assistant",
          content: `This chat session has reached its maximum automated length. To continue your enquiry, please submit your details using the contact form and the ${business.name} team will respond directly.`,
          sourceReferences: [],
          createdAt: new Date().toISOString(),
        },
        grounded: false,
        suggestStaffFollowUp: true,
        limitReached: false,
        extractedRequirements: accumulated,
        runtimeMode: getAiRuntimeMode(envOverride),
      };
    }
  } else {
    // Enforce monthly conversation cap before starting a new AI conversation
    const usage = await repository.getBusinessUsageSummary(business.id);
    if (usage.limitReached) {
      const quickExtract = extractExplicitRequirements(
        parsed.data.content,
        locations,
      );
      return {
        conversationId: null,
        visitorMessage: null,
        assistantMessage: {
          id: "monthly-limit-reached",
          conversationId: "00000000-0000-4000-8000-000000000000",
          businessId: business.id,
          role: "assistant",
          content: `Our automated assistant for ${business.name} has reached its monthly conversation allowance. You can still submit your enquiry using the contact form and our team will respond directly.`,
          sourceReferences: [],
          createdAt: new Date().toISOString(),
        },
        grounded: false,
        suggestStaffFollowUp: true,
        limitReached: true,
        extractedRequirements: quickExtract,
        runtimeMode: getAiRuntimeMode(envOverride),
      };
    }

    const created = await repository.createConversation({
      agencyId: business.agencyId,
      businessId: business.id,
      locationId: widget.locationId,
      widgetId: widget.id,
    });
    conversationId = created.id;
  }

  const visitorMessage = await repository.addMessage({
    conversationId,
    businessId: business.id,
    role: "visitor",
    content: parsed.data.content,
    sourceReferences: [],
  });

  // Infer explicit location scope across prior turns + current message if widget is business-wide
  const quickExtract = accumulateVisitorRequirements(
    history,
    parsed.data.content,
    locations,
  );
  const retrievalLocationId =
    widget.locationId ?? quickExtract.locationId ?? null;

  const retrieved = await retrieveApprovedKnowledge({
    repository,
    businessId: business.id,
    locationId: retrievalLocationId,
    query: parsed.data.content,
    envOverride,
    embeddingProviderOverride,
  });

  const aiTurn = await generateAssistantTurn({
    business,
    widget,
    locations,
    visitorMessage: parsed.data.content,
    history,
    retrievedChunks: retrieved.chunks,
    retrievedReferences: retrieved.references,
    envOverride,
  });

  const assistantMessage = await repository.addMessage({
    conversationId,
    businessId: business.id,
    role: "assistant",
    content: aiTurn.reply,
    sourceReferences: aiTurn.sourceReferences,
  });

  if (aiTurn.suggestStaffFollowUp) {
    await repository.updateConversationStatus(
      conversationId,
      business.id,
      "handoff_requested",
    );
  }

  await repository.recordUsageEvent({
    agencyId: business.agencyId,
    businessId: business.id,
    locationId: retrievalLocationId,
    conversationId,
    eventType: "chat_turn",
    runtimeMode: aiTurn.runtimeMode,
    model: aiTurn.model,
    inputTokens: aiTurn.inputTokens,
    outputTokens: aiTurn.outputTokens,
  });

  return {
    conversationId,
    visitorMessage,
    assistantMessage,
    grounded: aiTurn.grounded,
    suggestStaffFollowUp: aiTurn.suggestStaffFollowUp,
    limitReached: false,
    extractedRequirements: aiTurn.extractedRequirements,
    runtimeMode: aiTurn.runtimeMode,
  };
}

export interface WidgetLeadSubmissionResponse {
  lead: LeadRecord;
  notification: NotificationResult;
}

export async function handleWidgetLeadSubmission(params: {
  publicWidgetId: string;
  rawInput: unknown;
  repository: AppRepository;
  envOverride?: Record<string, string | undefined>;
  senderOverride?: EmailSender;
}): Promise<WidgetLeadSubmissionResponse> {
  const { publicWidgetId, rawInput, repository, envOverride, senderOverride } =
    params;

  const parsed = leadSubmissionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    throw new ServiceHttpError(
      400,
      parsed.error.issues[0]?.message ?? "Please check the enquiry form fields.",
      fieldErrors,
    );
  }

  const resolved = await repository.resolveWidgetByPublicId(publicWidgetId);
  if (!resolved) {
    throw new ServiceHttpError(404, "Widget configuration not found.");
  }

  const { widget, business, locations } = resolved;

  // Verify locationId belongs to this exact business
  const resolvedLocationId = parsed.data.locationId ?? widget.locationId ?? null;
  let resolvedLocationName: string | null = null;
  if (resolvedLocationId) {
    const matchedLocation = locations.find(
      (loc) => loc.id === resolvedLocationId && loc.businessId === business.id,
    );
    if (!matchedLocation) {
      throw new ServiceHttpError(
        403,
        "Selected storage location does not belong to this business.",
      );
    }
    resolvedLocationName = matchedLocation.name;
  }

  // Verify conversationId (if supplied) belongs to this exact business
  if (parsed.data.conversationId) {
    const existing = await repository.getConversationForBusiness(
      parsed.data.conversationId,
      business.id,
    );
    if (!existing) {
      throw new ServiceHttpError(
        403,
        "Conversation does not belong to this business.",
      );
    }
  }

  const consentTimestamp = new Date().toISOString();

  const lead = await repository.createLead({
    agencyId: business.agencyId,
    businessId: business.id,
    locationId: resolvedLocationId,
    sourceWidgetId: widget.id,
    conversationId: parsed.data.conversationId,
    visitorName: parsed.data.visitorName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    preferredContactMethod: parsed.data.preferredContactMethod,
    consentToContact: true,
    consentTimestamp,
    storageRequirement: parsed.data.storageRequirement,
    propertyOrSpaceSize: parsed.data.propertyOrSpaceSize,
    moveInDate: parsed.data.moveInDate,
    expectedDuration: parsed.data.expectedDuration,
    budgetRange: parsed.data.budgetRange,
    additionalNotes: parsed.data.additionalNotes,
  });

  if (parsed.data.conversationId) {
    await repository.updateConversationStatus(
      parsed.data.conversationId,
      business.id,
      "lead_captured",
    );
  }

  const recipients = await repository.listNotificationEmailsForBusiness(
    business.id,
    resolvedLocationId,
  );

  const notification = await sendLeadNotification({
    business,
    locationName: resolvedLocationName,
    lead,
    recipients,
    brandColor: widget.primaryColor,
    envOverride,
    senderOverride,
  });

  await repository.recordUsageEvent({
    agencyId: business.agencyId,
    businessId: business.id,
    locationId: resolvedLocationId,
    conversationId: lead.conversationId,
    eventType: "lead_captured",
    runtimeMode: notification.runtimeMode,
  });

  return { lead, notification };
}
