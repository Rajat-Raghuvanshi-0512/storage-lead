import type {
  ConversationRecord,
  ConversationStatus,
  MessageRecord,
  MessageRole,
} from "@/domain/conversations/schema";
import type { SeededKnowledgeChunk } from "@/domain/demo/seed-data";
import type {
  KnowledgeChunkReference,
  KnowledgeSource,
  KnowledgeSourceStatus,
  KnowledgeSourceType,
} from "@/domain/knowledge/schema";
import type {
  LeadRecord,
  LeadStatus,
  PreferredContactMethod,
  StorageRequirement,
} from "@/domain/leads/schema";
import type { Business, Location, WidgetConfig } from "@/domain/tenant/types";
import type {
  BusinessUsageSummary,
  NotificationDestination,
} from "@/domain/usage/schema";

export type PersistenceMode = "supabase" | "local_demo";

export interface ResolvedWidgetContext {
  widget: WidgetConfig;
  business: Business;
  locations: Location[];
}

export interface CreateConversationParams {
  agencyId: string;
  businessId: string;
  locationId: string | null;
  widgetId: string;
}

export interface AddMessageParams {
  conversationId: string;
  businessId: string;
  role: MessageRole;
  content: string;
  sourceReferences?: KnowledgeChunkReference[];
}

export interface CreateLeadParams {
  agencyId: string;
  businessId: string;
  locationId: string | null;
  sourceWidgetId: string | null;
  conversationId: string | null;
  visitorName: string | null;
  email: string | null;
  phone: string | null;
  preferredContactMethod: PreferredContactMethod | null;
  consentToContact: boolean;
  consentTimestamp: string | null;
  storageRequirement: StorageRequirement | null;
  propertyOrSpaceSize: string | null;
  moveInDate: string | null;
  expectedDuration: string | null;
  budgetRange: string | null;
  additionalNotes: string | null;
}

export interface UpdateLeadParams {
  leadStatus?: LeadStatus;
  internalNotes?: string | null;
}

export interface CreateKnowledgeSourceParams {
  agencyId: string;
  businessId: string;
  locationId: string | null;
  sourceType: KnowledgeSourceType;
  title: string;
  content: string;
  status: KnowledgeSourceStatus;
  isActive: boolean;
}

export interface UpdateKnowledgeSourceParams {
  sourceType?: KnowledgeSourceType;
  title?: string;
  content?: string;
  locationId?: string | null;
  status?: KnowledgeSourceStatus;
  isActive?: boolean;
  lastIndexedAt?: string | null;
}

export interface IndexedChunkInput {
  chunkIndex: number;
  content: string;
  embedding: number[] | null;
}

export interface VectorSearchParams {
  businessId: string;
  locationId: string | null;
  queryEmbedding: number[];
  limit: number;
}

export interface VectorMatchedChunk extends SeededKnowledgeChunk {
  similarity: number;
}

export interface UsageEventParams {
  agencyId: string;
  businessId: string;
  locationId: string | null;
  conversationId: string | null;
  eventType: "chat_turn" | "lead_captured" | "notification_sent";
  runtimeMode: "live_openai" | "deterministic_demo" | "resend" | "dev_log";
  model?: string | null;
  inputTokens?: number;
  outputTokens?: number;
}

export interface AppRepository {
  readonly persistenceMode: PersistenceMode;

  resolveWidgetByPublicId(
    publicWidgetId: string,
  ): Promise<ResolvedWidgetContext | null>;

  getBusinessById(businessId: string): Promise<Business | null>;

  updateMonthlyConversationLimit(
    businessId: string,
    monthlyConversationLimit: number,
  ): Promise<Business | null>;

  listLocationsForBusiness(businessId: string): Promise<Location[]>;

  // Knowledge sources & chunks
  listKnowledgeSourcesForBusiness(businessId: string): Promise<KnowledgeSource[]>;

  getKnowledgeSourceForBusiness(
    businessId: string,
    sourceId: string,
  ): Promise<KnowledgeSource | null>;

  createKnowledgeSource(
    params: CreateKnowledgeSourceParams,
  ): Promise<KnowledgeSource>;

  updateKnowledgeSource(
    businessId: string,
    sourceId: string,
    patch: UpdateKnowledgeSourceParams,
  ): Promise<KnowledgeSource | null>;

  replaceChunksForSource(params: {
    agencyId: string;
    businessId: string;
    locationId: string | null;
    sourceId: string;
    sourceTitle: string;
    chunks: IndexedChunkInput[];
  }): Promise<number>;

  listApprovedChunksForBusiness(
    businessId: string,
    locationId?: string | null,
  ): Promise<SeededKnowledgeChunk[]>;

  matchApprovedChunksByVector?(
    params: VectorSearchParams,
  ): Promise<VectorMatchedChunk[]>;

  // Conversations & messages
  createConversation(
    params: CreateConversationParams,
  ): Promise<ConversationRecord>;

  getConversationForBusiness(
    conversationId: string,
    businessId: string,
  ): Promise<ConversationRecord | null>;

  updateConversationStatus(
    conversationId: string,
    businessId: string,
    status: ConversationStatus,
  ): Promise<void>;

  addMessage(params: AddMessageParams): Promise<MessageRecord>;

  listMessagesForConversation(
    conversationId: string,
    businessId: string,
  ): Promise<MessageRecord[]>;

  listConversationsForBusiness(
    businessId: string,
  ): Promise<ConversationRecord[]>;

  // Leads
  createLead(params: CreateLeadParams): Promise<LeadRecord>;

  listLeadsForBusiness(businessId: string): Promise<LeadRecord[]>;

  updateLeadForBusiness(
    businessId: string,
    leadId: string,
    patch: UpdateLeadParams,
  ): Promise<LeadRecord | null>;

  // Notification destinations
  listNotificationDestinationsForBusiness(
    businessId: string,
  ): Promise<NotificationDestination[]>;

  createNotificationDestination(params: {
    agencyId: string;
    businessId: string;
    locationId: string | null;
    recipientEmail: string;
  }): Promise<NotificationDestination>;

  toggleNotificationDestination(
    businessId: string,
    destinationId: string,
    isActive: boolean,
  ): Promise<NotificationDestination | null>;

  deleteNotificationDestination(
    businessId: string,
    destinationId: string,
  ): Promise<boolean>;

  listNotificationEmailsForBusiness(
    businessId: string,
    locationId?: string | null,
  ): Promise<string[]>;

  // Usage metering
  recordUsageEvent(params: UsageEventParams): Promise<void>;

  getBusinessUsageSummary(
    businessId: string,
    referenceDate?: Date,
  ): Promise<BusinessUsageSummary>;
}
