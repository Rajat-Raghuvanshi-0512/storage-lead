import "server-only";
import { randomUUID } from "node:crypto";
import type {
  ConversationRecord,
  ConversationStatus,
  MessageRecord,
} from "@/domain/conversations/schema";
import {
  DEMO_IDS,
  SEED_BUSINESSES,
  SEED_KNOWLEDGE_CHUNKS,
  SEED_KNOWLEDGE_SOURCES,
  SEED_LOCATIONS,
  SEED_NOTIFICATION_EMAILS,
  SEED_WIDGETS,
  type SeededKnowledgeChunk,
} from "@/domain/demo/seed-data";
import type { KnowledgeSource } from "@/domain/knowledge/schema";
import type { LeadRecord } from "@/domain/leads/schema";
import type { Business, Location, WidgetConfig } from "@/domain/tenant/types";
import type {
  BusinessUsageSummary,
  NotificationDestination,
} from "@/domain/usage/schema";
import type {
  AddMessageParams,
  AppRepository,
  CreateConversationParams,
  CreateKnowledgeSourceParams,
  CreateLeadParams,
  IndexedChunkInput,
  ResolvedWidgetContext,
  UpdateKnowledgeSourceParams,
  UpdateLeadParams,
  UsageEventParams,
  VectorMatchedChunk,
  VectorSearchParams,
} from "@/server/repository/types";

interface StoredChunk extends SeededKnowledgeChunk {
  embedding: number[] | null;
}

export interface LocalStoreState {
  businesses: Business[];
  locations: Location[];
  widgets: WidgetConfig[];
  sources: KnowledgeSource[];
  chunks: StoredChunk[];
  conversations: ConversationRecord[];
  messages: MessageRecord[];
  leads: LeadRecord[];
  notificationDestinations: NotificationDestination[];
  usageEvents: Array<UsageEventParams & { id: string; createdAt: string }>;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function createInitialState(): LocalStoreState {
  const seedNotifications: NotificationDestination[] = [
    {
      id: "70000000-0000-4000-8000-000000000001",
      agencyId: DEMO_IDS.agencyId,
      businessId: DEMO_IDS.harboursideBusinessId,
      locationId: null,
      channel: "email",
      recipientEmail:
        SEED_NOTIFICATION_EMAILS[DEMO_IDS.harboursideBusinessId]?.[0] ??
        "demo-enquiries@harbourside-storage.example",
      isActive: true,
      createdAt: "2026-04-01T09:00:00.000Z",
    },
    {
      id: "70000000-0000-4000-8000-000000000002",
      agencyId: DEMO_IDS.agencyId,
      businessId: DEMO_IDS.northgateBusinessId,
      locationId: null,
      channel: "email",
      recipientEmail:
        SEED_NOTIFICATION_EMAILS[DEMO_IDS.northgateBusinessId]?.[0] ??
        "demo-enquiries@northgate-storage.example",
      isActive: true,
      createdAt: "2026-04-01T09:00:00.000Z",
    },
  ];

  return {
    businesses: structuredClone(SEED_BUSINESSES),
    locations: structuredClone(SEED_LOCATIONS),
    widgets: structuredClone(SEED_WIDGETS),
    sources: structuredClone(SEED_KNOWLEDGE_SOURCES),
    chunks: SEED_KNOWLEDGE_CHUNKS.map((chunk) => ({
      ...structuredClone(chunk),
      embedding: null,
    })),
    conversations: [],
    messages: [],
    leads: [],
    notificationDestinations: seedNotifications,
    usageEvents: [],
  };
}

function estimateAiCostUsd(inputTokens: number, outputTokens: number): number {
  // Reference estimate based on gpt-4.1-mini list pricing ($0.40/1M input, $1.60/1M output)
  const raw = (inputTokens * 0.4 + outputTokens * 1.6) / 1_000_000;
  return Number(raw.toFixed(6));
}

export class LocalDemoRepository implements AppRepository {
  public readonly persistenceMode = "local_demo" as const;
  private readonly state: LocalStoreState;

  constructor(initialState?: LocalStoreState) {
    this.state = initialState ?? createInitialState();
  }

  async resolveWidgetByPublicId(
    publicWidgetId: string,
  ): Promise<ResolvedWidgetContext | null> {
    const widget = this.state.widgets.find(
      (item) => item.publicWidgetId === publicWidgetId && item.isActive,
    );
    if (!widget) return null;

    const business = this.state.businesses.find(
      (item) => item.id === widget.businessId && item.archivedAt === null,
    );
    if (!business) return null;

    const locations = this.state.locations.filter(
      (item) => item.businessId === business.id && item.isActive,
    );

    return {
      widget: structuredClone(widget),
      business: structuredClone(business),
      locations: structuredClone(locations),
    };
  }

  async getBusinessById(businessId: string): Promise<Business | null> {
    const business = this.state.businesses.find(
      (item) => item.id === businessId,
    );
    return business ? structuredClone(business) : null;
  }

  async updateMonthlyConversationLimit(
    businessId: string,
    monthlyConversationLimit: number,
  ): Promise<Business | null> {
    const business = this.state.businesses.find(
      (item) => item.id === businessId,
    );
    if (!business) return null;
    business.monthlyConversationLimit = monthlyConversationLimit;
    return structuredClone(business);
  }

  async listLocationsForBusiness(businessId: string): Promise<Location[]> {
    return structuredClone(
      this.state.locations.filter(
        (item) => item.businessId === businessId && item.isActive,
      ),
    );
  }

  async listKnowledgeSourcesForBusiness(
    businessId: string,
  ): Promise<KnowledgeSource[]> {
    const chunkCounts = new Map<string, number>();
    for (const chunk of this.state.chunks) {
      if (chunk.businessId === businessId) {
        chunkCounts.set(
          chunk.sourceId,
          (chunkCounts.get(chunk.sourceId) ?? 0) + 1,
        );
      }
    }

    return structuredClone(
      this.state.sources
        .filter((source) => source.businessId === businessId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((source) => ({
          ...source,
          chunkCount: chunkCounts.get(source.id) ?? 0,
        })),
    );
  }

  async getKnowledgeSourceForBusiness(
    businessId: string,
    sourceId: string,
  ): Promise<KnowledgeSource | null> {
    const found = this.state.sources.find(
      (source) => source.id === sourceId && source.businessId === businessId,
    );
    if (!found) return null;
    const chunkCount = this.state.chunks.filter(
      (c) => c.sourceId === sourceId && c.businessId === businessId,
    ).length;
    return structuredClone({ ...found, chunkCount });
  }

  async createKnowledgeSource(
    params: CreateKnowledgeSourceParams,
  ): Promise<KnowledgeSource> {
    const now = new Date().toISOString();
    const record: KnowledgeSource = {
      id: randomUUID(),
      agencyId: params.agencyId,
      businessId: params.businessId,
      locationId: params.locationId,
      sourceType: params.sourceType,
      title: params.title,
      content: params.content,
      sourceUrl: null,
      status: params.status,
      isActive: params.isActive,
      importedAt: null,
      lastIndexedAt: null,
      chunkCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.state.sources.unshift(record);
    return structuredClone(record);
  }

  async updateKnowledgeSource(
    businessId: string,
    sourceId: string,
    patch: UpdateKnowledgeSourceParams,
  ): Promise<KnowledgeSource | null> {
    const found = this.state.sources.find(
      (source) => source.id === sourceId && source.businessId === businessId,
    );
    if (!found) return null;

    if (patch.sourceType !== undefined) found.sourceType = patch.sourceType;
    if (patch.title !== undefined) found.title = patch.title;
    if (patch.content !== undefined) found.content = patch.content;
    if (patch.locationId !== undefined) found.locationId = patch.locationId;
    if (patch.status !== undefined) found.status = patch.status;
    if (patch.isActive !== undefined) found.isActive = patch.isActive;
    if (patch.lastIndexedAt !== undefined) {
      found.lastIndexedAt = patch.lastIndexedAt;
    }
    found.updatedAt = new Date().toISOString();

    const chunkCount = this.state.chunks.filter(
      (c) => c.sourceId === sourceId && c.businessId === businessId,
    ).length;
    return structuredClone({ ...found, chunkCount });
  }

  async replaceChunksForSource(params: {
    agencyId: string;
    businessId: string;
    locationId: string | null;
    sourceId: string;
    sourceTitle: string;
    chunks: IndexedChunkInput[];
  }): Promise<number> {
    this.state.chunks = this.state.chunks.filter(
      (chunk) =>
        !(
          chunk.sourceId === params.sourceId &&
          chunk.businessId === params.businessId
        ),
    );

    for (const item of params.chunks) {
      this.state.chunks.push({
        id: randomUUID(),
        agencyId: params.agencyId,
        businessId: params.businessId,
        locationId: params.locationId,
        sourceId: params.sourceId,
        sourceTitle: params.sourceTitle,
        content: item.content,
        embedding: item.embedding,
      });
    }

    const source = this.state.sources.find(
      (s) => s.id === params.sourceId && s.businessId === params.businessId,
    );
    if (source) {
      source.lastIndexedAt = new Date().toISOString();
      source.updatedAt = source.lastIndexedAt;
    }

    return params.chunks.length;
  }

  async listApprovedChunksForBusiness(
    businessId: string,
    locationId?: string | null,
  ): Promise<SeededKnowledgeChunk[]> {
    const activeApprovedSourceIds = new Set(
      this.state.sources
        .filter(
          (source) =>
            source.businessId === businessId &&
            source.status === "approved" &&
            source.isActive,
        )
        .map((source) => source.id),
    );

    return structuredClone(
      this.state.chunks
        .filter((chunk) => {
          if (chunk.businessId !== businessId) return false;
          if (!activeApprovedSourceIds.has(chunk.sourceId)) return false;
          if (locationId && chunk.locationId !== null) {
            return chunk.locationId === locationId;
          }
          return true;
        })
        .map(({ embedding: _embedding, ...rest }) => {
          void _embedding;
          return rest;
        }),
    );
  }

  async matchApprovedChunksByVector(
    params: VectorSearchParams,
  ): Promise<VectorMatchedChunk[]> {
    const activeApprovedSourceIds = new Set(
      this.state.sources
        .filter(
          (source) =>
            source.businessId === params.businessId &&
            source.status === "approved" &&
            source.isActive,
        )
        .map((source) => source.id),
    );

    return this.state.chunks
      .filter((chunk) => {
        if (chunk.businessId !== params.businessId) return false;
        if (!activeApprovedSourceIds.has(chunk.sourceId)) return false;
        if (!chunk.embedding) return false;
        if (params.locationId && chunk.locationId !== null) {
          return chunk.locationId === params.locationId;
        }
        return true;
      })
      .map((chunk) => {
        const similarity = cosineSimilarity(
          chunk.embedding!,
          params.queryEmbedding,
        );
        return {
          id: chunk.id,
          agencyId: chunk.agencyId,
          businessId: chunk.businessId,
          locationId: chunk.locationId,
          sourceId: chunk.sourceId,
          sourceTitle: chunk.sourceTitle,
          content: chunk.content,
          similarity,
        };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, params.limit);
  }

  async createConversation(
    params: CreateConversationParams,
  ): Promise<ConversationRecord> {
    const now = new Date().toISOString();
    const record: ConversationRecord = {
      id: randomUUID(),
      agencyId: params.agencyId,
      businessId: params.businessId,
      locationId: params.locationId,
      widgetId: params.widgetId,
      status: "active",
      createdAt: now,
      updatedAt: now,
    };
    this.state.conversations.unshift(record);
    return structuredClone(record);
  }

  async getConversationForBusiness(
    conversationId: string,
    businessId: string,
  ): Promise<ConversationRecord | null> {
    const found = this.state.conversations.find(
      (item) => item.id === conversationId && item.businessId === businessId,
    );
    return found ? structuredClone(found) : null;
  }

  async updateConversationStatus(
    conversationId: string,
    businessId: string,
    status: ConversationStatus,
  ): Promise<void> {
    const found = this.state.conversations.find(
      (item) => item.id === conversationId && item.businessId === businessId,
    );
    if (!found) return;
    found.status = status;
    found.updatedAt = new Date().toISOString();
  }

  async addMessage(params: AddMessageParams): Promise<MessageRecord> {
    const conversation = this.state.conversations.find(
      (item) =>
        item.id === params.conversationId &&
        item.businessId === params.businessId,
    );
    if (!conversation) {
      throw new Error("Conversation not found for resolved business scope.");
    }

    const now = new Date().toISOString();
    const record: MessageRecord = {
      id: randomUUID(),
      conversationId: params.conversationId,
      businessId: params.businessId,
      role: params.role,
      content: params.content,
      sourceReferences: params.sourceReferences ?? [],
      createdAt: now,
    };
    this.state.messages.push(record);
    conversation.updatedAt = now;
    return structuredClone(record);
  }

  async listMessagesForConversation(
    conversationId: string,
    businessId: string,
  ): Promise<MessageRecord[]> {
    return structuredClone(
      this.state.messages
        .filter(
          (item) =>
            item.conversationId === conversationId &&
            item.businessId === businessId,
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    );
  }

  async listConversationsForBusiness(
    businessId: string,
  ): Promise<ConversationRecord[]> {
    return structuredClone(
      this.state.conversations
        .filter((item) => item.businessId === businessId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  }

  async createLead(params: CreateLeadParams): Promise<LeadRecord> {
    const now = new Date().toISOString();
    const record: LeadRecord = {
      id: randomUUID(),
      agencyId: params.agencyId,
      businessId: params.businessId,
      locationId: params.locationId,
      sourceWidgetId: params.sourceWidgetId,
      conversationId: params.conversationId,
      visitorName: params.visitorName,
      email: params.email,
      phone: params.phone,
      preferredContactMethod: params.preferredContactMethod,
      consentToContact: params.consentToContact,
      consentTimestamp: params.consentTimestamp,
      storageRequirement: params.storageRequirement,
      propertyOrSpaceSize: params.propertyOrSpaceSize,
      moveInDate: params.moveInDate,
      expectedDuration: params.expectedDuration,
      budgetRange: params.budgetRange,
      additionalNotes: params.additionalNotes,
      internalNotes: null,
      leadStatus: "new",
      createdAt: now,
      updatedAt: now,
    };
    this.state.leads.unshift(record);
    return structuredClone(record);
  }

  async listLeadsForBusiness(businessId: string): Promise<LeadRecord[]> {
    return structuredClone(
      this.state.leads
        .filter((item) => item.businessId === businessId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  async updateLeadForBusiness(
    businessId: string,
    leadId: string,
    patch: UpdateLeadParams,
  ): Promise<LeadRecord | null> {
    const found = this.state.leads.find(
      (lead) => lead.id === leadId && lead.businessId === businessId,
    );
    if (!found) return null;

    if (patch.leadStatus !== undefined) found.leadStatus = patch.leadStatus;
    if (patch.internalNotes !== undefined) {
      found.internalNotes = patch.internalNotes;
    }
    found.updatedAt = new Date().toISOString();
    return structuredClone(found);
  }

  async listNotificationDestinationsForBusiness(
    businessId: string,
  ): Promise<NotificationDestination[]> {
    return structuredClone(
      this.state.notificationDestinations
        .filter((dest) => dest.businessId === businessId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    );
  }

  async createNotificationDestination(params: {
    agencyId: string;
    businessId: string;
    locationId: string | null;
    recipientEmail: string;
  }): Promise<NotificationDestination> {
    const record: NotificationDestination = {
      id: randomUUID(),
      agencyId: params.agencyId,
      businessId: params.businessId,
      locationId: params.locationId,
      channel: "email",
      recipientEmail: params.recipientEmail,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    this.state.notificationDestinations.push(record);
    return structuredClone(record);
  }

  async toggleNotificationDestination(
    businessId: string,
    destinationId: string,
    isActive: boolean,
  ): Promise<NotificationDestination | null> {
    const found = this.state.notificationDestinations.find(
      (dest) => dest.id === destinationId && dest.businessId === businessId,
    );
    if (!found) return null;
    found.isActive = isActive;
    return structuredClone(found);
  }

  async deleteNotificationDestination(
    businessId: string,
    destinationId: string,
  ): Promise<boolean> {
    const before = this.state.notificationDestinations.length;
    this.state.notificationDestinations =
      this.state.notificationDestinations.filter(
        (dest) => !(dest.id === destinationId && dest.businessId === businessId),
      );
    return this.state.notificationDestinations.length < before;
  }

  async listNotificationEmailsForBusiness(
    businessId: string,
    locationId?: string | null,
  ): Promise<string[]> {
    return this.state.notificationDestinations
      .filter(
        (dest) =>
          dest.businessId === businessId &&
          dest.isActive &&
          (dest.locationId === null || dest.locationId === locationId),
      )
      .map((dest) => dest.recipientEmail);
  }

  async recordUsageEvent(params: UsageEventParams): Promise<void> {
    this.state.usageEvents.push({
      ...params,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    });
  }

  async getBusinessUsageSummary(
    businessId: string,
    referenceDate: Date = new Date(),
  ): Promise<BusinessUsageSummary> {
    const business = this.state.businesses.find((b) => b.id === businessId);
    const limit = business?.monthlyConversationLimit ?? 500;

    const year = referenceDate.getUTCFullYear();
    const month = referenceDate.getUTCMonth();
    const monthStart = new Date(Date.UTC(year, month, 1)).toISOString();
    const monthLabel = new Intl.DateTimeFormat("en-GB", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(referenceDate);

    const conversationsThisMonth = this.state.conversations.filter(
      (c) => c.businessId === businessId && c.createdAt >= monthStart,
    ).length;

    const leadsCapturedThisMonth = this.state.leads.filter(
      (l) => l.businessId === businessId && l.createdAt >= monthStart,
    ).length;

    const monthEvents = this.state.usageEvents.filter(
      (e) => e.businessId === businessId && e.createdAt >= monthStart,
    );

    const chatTurnsThisMonth = monthEvents.filter(
      (e) => e.eventType === "chat_turn",
    ).length;
    const inputTokensThisMonth = monthEvents.reduce(
      (acc, e) => acc + (e.inputTokens ?? 0),
      0,
    );
    const outputTokensThisMonth = monthEvents.reduce(
      (acc, e) => acc + (e.outputTokens ?? 0),
      0,
    );

    const remainingConversations = Math.max(0, limit - conversationsThisMonth);

    return {
      monthLabel,
      conversationsThisMonth,
      monthlyConversationLimit: limit,
      remainingConversations,
      limitReached: conversationsThisMonth >= limit,
      chatTurnsThisMonth,
      leadsCapturedThisMonth,
      inputTokensThisMonth,
      outputTokensThisMonth,
      estimatedAiCostUsd: estimateAiCostUsd(
        inputTokensThisMonth,
        outputTokensThisMonth,
      ),
    };
  }

  /** Helper for tests to inspect recorded usage events */
  getRecordedUsageEvents() {
    return structuredClone(this.state.usageEvents);
  }
}

export function createLocalDemoRepository(): LocalDemoRepository {
  return new LocalDemoRepository();
}
