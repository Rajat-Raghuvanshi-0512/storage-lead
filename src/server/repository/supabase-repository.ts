import "server-only";
import type {
  ConversationRecord,
  ConversationStatus,
  MessageRecord,
} from "@/domain/conversations/schema";
import type { SeededKnowledgeChunk } from "@/domain/demo/seed-data";
import type {
  KnowledgeChunkReference,
  KnowledgeSource,
  KnowledgeSourceStatus,
  KnowledgeSourceType,
} from "@/domain/knowledge/schema";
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
import { createSupabaseAdminClient } from "@/server/supabase/admin";

function mapBusiness(row: Record<string, unknown>): Business {
  return {
    id: String(row.id),
    agencyId: String(row.agency_id),
    name: String(row.name),
    contactEmail: String(row.contact_email),
    timezone: String(row.timezone ?? "Europe/London"),
    defaultLocale: String(row.default_locale ?? "en-GB"),
    defaultCurrency: String(row.default_currency ?? "GBP"),
    monthlyConversationLimit: Number(row.monthly_conversation_limit ?? 500),
    isDemo: Boolean(row.is_demo),
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    createdAt: String(row.created_at),
  };
}

function mapLocation(row: Record<string, unknown>): Location {
  return {
    id: String(row.id),
    agencyId: String(row.agency_id),
    businessId: String(row.business_id),
    name: String(row.name),
    addressSummary: row.address_summary ? String(row.address_summary) : null,
    timezone: String(row.timezone ?? "Europe/London"),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  };
}

function mapWidget(row: Record<string, unknown>): WidgetConfig {
  return {
    id: String(row.id),
    publicWidgetId: String(row.public_widget_id),
    agencyId: String(row.agency_id),
    businessId: String(row.business_id),
    locationId: row.location_id ? String(row.location_id) : null,
    assistantName: String(row.assistant_name),
    welcomeMessage: String(row.welcome_message),
    suggestedQuestions: Array.isArray(row.suggested_questions)
      ? row.suggested_questions.map(String)
      : [],
    primaryColor: String(row.primary_color ?? "#3878EE"),
    logoUrl: row.logo_url ? String(row.logo_url) : null,
    allowedOrigins: Array.isArray(row.allowed_origins)
      ? row.allowed_origins.map(String)
      : [],
    isActive: Boolean(row.is_active),
  };
}

function mapKnowledgeSource(
  row: Record<string, unknown>,
  chunkCount?: number,
): KnowledgeSource {
  return {
    id: String(row.id),
    agencyId: String(row.agency_id),
    businessId: String(row.business_id),
    locationId: row.location_id ? String(row.location_id) : null,
    sourceType: String(row.source_type) as KnowledgeSourceType,
    title: String(row.title),
    content: String(row.content),
    sourceUrl: row.source_url ? String(row.source_url) : null,
    status: String(row.status) as KnowledgeSourceStatus,
    isActive: Boolean(row.is_active),
    importedAt: row.imported_at ? String(row.imported_at) : null,
    lastIndexedAt: row.last_indexed_at ? String(row.last_indexed_at) : null,
    chunkCount,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapConversation(row: Record<string, unknown>): ConversationRecord {
  return {
    id: String(row.id),
    agencyId: String(row.agency_id),
    businessId: String(row.business_id),
    locationId: row.location_id ? String(row.location_id) : null,
    widgetId: String(row.widget_id),
    status: String(row.status) as ConversationStatus,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMessage(row: Record<string, unknown>): MessageRecord {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    businessId: String(row.business_id),
    role: String(row.role) as MessageRecord["role"],
    content: String(row.content),
    sourceReferences: Array.isArray(row.source_references)
      ? (row.source_references as KnowledgeChunkReference[])
      : [],
    createdAt: String(row.created_at),
  };
}

function mapLead(row: Record<string, unknown>): LeadRecord {
  return {
    id: String(row.id),
    agencyId: String(row.agency_id),
    businessId: String(row.business_id),
    locationId: row.location_id ? String(row.location_id) : null,
    sourceWidgetId: row.source_widget_id ? String(row.source_widget_id) : null,
    conversationId: row.conversation_id ? String(row.conversation_id) : null,
    visitorName: row.visitor_name ? String(row.visitor_name) : null,
    email: row.email ? String(row.email) : null,
    phone: row.phone ? String(row.phone) : null,
    preferredContactMethod: row.preferred_contact_method
      ? (String(
          row.preferred_contact_method,
        ) as LeadRecord["preferredContactMethod"])
      : null,
    consentToContact: Boolean(row.consent_to_contact),
    consentTimestamp: row.consent_timestamp
      ? String(row.consent_timestamp)
      : null,
    storageRequirement: row.storage_requirement
      ? (String(row.storage_requirement) as LeadRecord["storageRequirement"])
      : null,
    propertyOrSpaceSize: row.property_or_space_size
      ? String(row.property_or_space_size)
      : null,
    moveInDate: row.move_in_date ? String(row.move_in_date) : null,
    expectedDuration: row.expected_duration
      ? String(row.expected_duration)
      : null,
    budgetRange: row.budget_range ? String(row.budget_range) : null,
    additionalNotes: row.additional_notes ? String(row.additional_notes) : null,
    internalNotes: row.internal_notes ? String(row.internal_notes) : null,
    leadStatus: String(row.lead_status) as LeadRecord["leadStatus"],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapNotificationDestination(
  row: Record<string, unknown>,
): NotificationDestination {
  return {
    id: String(row.id),
    agencyId: String(row.agency_id),
    businessId: String(row.business_id),
    locationId: row.location_id ? String(row.location_id) : null,
    channel: "email",
    recipientEmail: String(row.recipient_email),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  };
}

function estimateAiCostUsd(inputTokens: number, outputTokens: number): number {
  const raw = (inputTokens * 0.4 + outputTokens * 1.6) / 1_000_000;
  return Number(raw.toFixed(6));
}

function formatPgVector(embedding: number[] | null): string | null {
  if (!embedding) return null;
  return `[${embedding.join(",")}]`;
}

function handleSupabaseError(
  operation: string,
  error: { code?: string; message?: string; hint?: string } | null,
): never {
  const code = error?.code ?? "unknown";
  console.error(
    JSON.stringify({
      event: "supabase_query_error",
      operation,
      code,
      message: error?.message ?? "Unknown Supabase error",
    }),
  );

  if (code === "PGRST205" || code === "42P01") {
    throw new Error(
      "SUPABASE_SCHEMA_MISSING: Run supabase/migrations/20260401000001_initial_core_schema.sql, 20260402000001_phase3_knowledge_pgvector_usage.sql, and supabase/seed.sql in your Supabase SQL Editor.",
    );
  }

  throw new Error(`Supabase error during ${operation} (code: ${code}).`);
}

/**
 * Server-side Supabase PostgreSQL repository.
 * Every query explicitly scopes by resolved `business_id` as defense-in-depth alongside RLS.
 */
export class SupabaseRepository implements AppRepository {
  public readonly persistenceMode = "supabase" as const;

  private get client() {
    return createSupabaseAdminClient();
  }

  async resolveWidgetByPublicId(
    publicWidgetId: string,
  ): Promise<ResolvedWidgetContext | null> {
    const { data: widgetRow, error: widgetErr } = await this.client
      .from("widgets")
      .select("*")
      .eq("public_widget_id", publicWidgetId)
      .eq("is_active", true)
      .maybeSingle();

    if (widgetErr) handleSupabaseError("resolveWidgetByPublicId.widgets", widgetErr);
    if (!widgetRow) return null;

    const widget = mapWidget(widgetRow);

    const { data: businessRow, error: bizErr } = await this.client
      .from("businesses")
      .select("*")
      .eq("id", widget.businessId)
      .is("archived_at", null)
      .maybeSingle();

    if (bizErr) handleSupabaseError("resolveWidgetByPublicId.businesses", bizErr);
    if (!businessRow) return null;

    const locations = await this.listLocationsForBusiness(widget.businessId);

    return {
      widget,
      business: mapBusiness(businessRow),
      locations,
    };
  }

  async getBusinessById(businessId: string): Promise<Business | null> {
    const { data, error } = await this.client
      .from("businesses")
      .select("*")
      .eq("id", businessId)
      .maybeSingle();

    if (error) handleSupabaseError("getBusinessById", error);
    return data ? mapBusiness(data) : null;
  }

  async updateMonthlyConversationLimit(
    businessId: string,
    monthlyConversationLimit: number,
  ): Promise<Business | null> {
    const { data, error } = await this.client
      .from("businesses")
      .update({ monthly_conversation_limit: monthlyConversationLimit })
      .eq("id", businessId)
      .select("*")
      .maybeSingle();

    if (error) throw new Error("Failed to update monthly conversation limit.");
    return data ? mapBusiness(data) : null;
  }

  async listLocationsForBusiness(businessId: string): Promise<Location[]> {
    const { data, error } = await this.client
      .from("locations")
      .select("*")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) handleSupabaseError("listLocationsForBusiness", error);
    return (data ?? []).map((row) => mapLocation(row));
  }

  async listKnowledgeSourcesForBusiness(
    businessId: string,
  ): Promise<KnowledgeSource[]> {
    const { data: sourcesData, error } = await this.client
      .from("knowledge_sources")
      .select("*")
      .eq("business_id", businessId)
      .order("updated_at", { ascending: false });

    if (error) throw new Error("Failed to load knowledge sources.");

    const { data: chunkRows } = await this.client
      .from("knowledge_chunks")
      .select("knowledge_source_id")
      .eq("business_id", businessId);

    const chunkCounts = new Map<string, number>();
    for (const row of chunkRows ?? []) {
      const sid = String(row.knowledge_source_id);
      chunkCounts.set(sid, (chunkCounts.get(sid) ?? 0) + 1);
    }

    return (sourcesData ?? []).map((row) =>
      mapKnowledgeSource(row, chunkCounts.get(String(row.id)) ?? 0),
    );
  }

  async getKnowledgeSourceForBusiness(
    businessId: string,
    sourceId: string,
  ): Promise<KnowledgeSource | null> {
    const { data, error } = await this.client
      .from("knowledge_sources")
      .select("*")
      .eq("id", sourceId)
      .eq("business_id", businessId)
      .maybeSingle();

    if (error) throw new Error("Failed to load knowledge source.");
    if (!data) return null;

    const { count } = await this.client
      .from("knowledge_chunks")
      .select("id", { count: "exact", head: true })
      .eq("knowledge_source_id", sourceId)
      .eq("business_id", businessId);

    return mapKnowledgeSource(data, count ?? 0);
  }

  async createKnowledgeSource(
    params: CreateKnowledgeSourceParams,
  ): Promise<KnowledgeSource> {
    const { data, error } = await this.client
      .from("knowledge_sources")
      .insert({
        agency_id: params.agencyId,
        business_id: params.businessId,
        location_id: params.locationId,
        source_type: params.sourceType,
        title: params.title,
        content: params.content,
        status: params.status,
        is_active: params.isActive,
      })
      .select("*")
      .single();

    if (error || !data) throw new Error("Failed to create knowledge source.");
    return mapKnowledgeSource(data, 0);
  }

  async updateKnowledgeSource(
    businessId: string,
    sourceId: string,
    patch: UpdateKnowledgeSourceParams,
  ): Promise<KnowledgeSource | null> {
    const updateBody: Record<string, unknown> = {};
    if (patch.sourceType !== undefined) updateBody.source_type = patch.sourceType;
    if (patch.title !== undefined) updateBody.title = patch.title;
    if (patch.content !== undefined) updateBody.content = patch.content;
    if (patch.locationId !== undefined) updateBody.location_id = patch.locationId;
    if (patch.status !== undefined) updateBody.status = patch.status;
    if (patch.isActive !== undefined) updateBody.is_active = patch.isActive;
    if (patch.lastIndexedAt !== undefined) {
      updateBody.last_indexed_at = patch.lastIndexedAt;
    }

    const { data, error } = await this.client
      .from("knowledge_sources")
      .update(updateBody)
      .eq("id", sourceId)
      .eq("business_id", businessId)
      .select("*")
      .maybeSingle();

    if (error) throw new Error("Failed to update knowledge source.");
    if (!data) return null;

    const { count } = await this.client
      .from("knowledge_chunks")
      .select("id", { count: "exact", head: true })
      .eq("knowledge_source_id", sourceId)
      .eq("business_id", businessId);

    return mapKnowledgeSource(data, count ?? 0);
  }

  async replaceChunksForSource(params: {
    agencyId: string;
    businessId: string;
    locationId: string | null;
    sourceId: string;
    sourceTitle: string;
    chunks: IndexedChunkInput[];
  }): Promise<number> {
    const { error: deleteErr } = await this.client
      .from("knowledge_chunks")
      .delete()
      .eq("knowledge_source_id", params.sourceId)
      .eq("business_id", params.businessId);

    if (deleteErr) throw new Error("Failed to clear existing knowledge chunks.");

    if (params.chunks.length > 0) {
      const { error: insertErr } = await this.client
        .from("knowledge_chunks")
        .insert(
          params.chunks.map((chunk) => ({
            agency_id: params.agencyId,
            business_id: params.businessId,
            location_id: params.locationId,
            knowledge_source_id: params.sourceId,
            chunk_index: chunk.chunkIndex,
            content: chunk.content,
            embedding: formatPgVector(chunk.embedding),
          })),
        );

      if (insertErr) throw new Error("Failed to insert re-indexed chunks.");
    }

    await this.client
      .from("knowledge_sources")
      .update({ last_indexed_at: new Date().toISOString() })
      .eq("id", params.sourceId)
      .eq("business_id", params.businessId);

    return params.chunks.length;
  }

  async listApprovedChunksForBusiness(
    businessId: string,
    locationId?: string | null,
  ): Promise<SeededKnowledgeChunk[]> {
    const { data, error } = await this.client
      .from("knowledge_chunks")
      .select(
        "id, agency_id, business_id, location_id, knowledge_source_id, content, knowledge_sources!inner(title, status, is_active)",
      )
      .eq("business_id", businessId)
      .eq("knowledge_sources.status", "approved")
      .eq("knowledge_sources.is_active", true);

    if (error) throw new Error("Failed to retrieve approved knowledge.");

    const chunks: SeededKnowledgeChunk[] = [];
    for (const row of data ?? []) {
      const chunkLocId = row.location_id ? String(row.location_id) : null;
      if (locationId && chunkLocId !== null && chunkLocId !== locationId) {
        continue;
      }

      const sourceRel = row.knowledge_sources as
        | { title?: string }
        | Array<{ title?: string }>
        | null;
      const sourceTitle = Array.isArray(sourceRel)
        ? String(sourceRel[0]?.title ?? "Approved knowledge")
        : String(sourceRel?.title ?? "Approved knowledge");

      chunks.push({
        id: String(row.id),
        agencyId: String(row.agency_id),
        businessId: String(row.business_id),
        locationId: chunkLocId,
        sourceId: String(row.knowledge_source_id),
        sourceTitle,
        content: String(row.content),
      });
    }

    return chunks;
  }

  async matchApprovedChunksByVector(
    params: VectorSearchParams,
  ): Promise<VectorMatchedChunk[]> {
    const { data, error } = await this.client.rpc(
      "match_approved_knowledge_chunks",
      {
        p_business_id: params.businessId,
        p_location_id: params.locationId,
        p_query_embedding: formatPgVector(params.queryEmbedding),
        p_match_count: params.limit,
      },
    );

    if (error || !Array.isArray(data)) return [];

    return data.map((row: Record<string, unknown>) => ({
      id: String(row.id),
      agencyId: String(row.agency_id),
      businessId: String(row.business_id),
      locationId: row.location_id ? String(row.location_id) : null,
      sourceId: String(row.knowledge_source_id),
      sourceTitle: String(row.source_title ?? "Approved knowledge"),
      content: String(row.content),
      similarity: Number(row.similarity ?? 0),
    }));
  }

  async createConversation(
    params: CreateConversationParams,
  ): Promise<ConversationRecord> {
    const { data, error } = await this.client
      .from("conversations")
      .insert({
        agency_id: params.agencyId,
        business_id: params.businessId,
        location_id: params.locationId,
        widget_id: params.widgetId,
        status: "active",
      })
      .select("*")
      .single();

    if (error || !data) throw new Error("Failed to create conversation.");
    return mapConversation(data);
  }

  async getConversationForBusiness(
    conversationId: string,
    businessId: string,
  ): Promise<ConversationRecord | null> {
    const { data, error } = await this.client
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .eq("business_id", businessId)
      .maybeSingle();

    if (error) throw new Error("Failed to load conversation.");
    return data ? mapConversation(data) : null;
  }

  async updateConversationStatus(
    conversationId: string,
    businessId: string,
    status: ConversationStatus,
  ): Promise<void> {
    const { error } = await this.client
      .from("conversations")
      .update({ status })
      .eq("id", conversationId)
      .eq("business_id", businessId);

    if (error) throw new Error("Failed to update conversation status.");
  }

  async addMessage(params: AddMessageParams): Promise<MessageRecord> {
    const existing = await this.getConversationForBusiness(
      params.conversationId,
      params.businessId,
    );
    if (!existing) {
      throw new Error("Conversation not found for resolved business scope.");
    }

    const { data, error } = await this.client
      .from("messages")
      .insert({
        conversation_id: params.conversationId,
        business_id: params.businessId,
        role: params.role,
        content: params.content,
        source_references: params.sourceReferences ?? [],
      })
      .select("*")
      .single();

    if (error || !data) throw new Error("Failed to persist message.");
    return mapMessage(data);
  }

  async listMessagesForConversation(
    conversationId: string,
    businessId: string,
  ): Promise<MessageRecord[]> {
    const { data, error } = await this.client
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .eq("business_id", businessId)
      .order("created_at", { ascending: true });

    if (error) throw new Error("Failed to load messages.");
    return (data ?? []).map((row) => mapMessage(row));
  }

  async listConversationsForBusiness(
    businessId: string,
  ): Promise<ConversationRecord[]> {
    const { data, error } = await this.client
      .from("conversations")
      .select("*")
      .eq("business_id", businessId)
      .order("updated_at", { ascending: false })
      .limit(100);

    if (error) throw new Error("Failed to load conversations.");
    return (data ?? []).map((row) => mapConversation(row));
  }

  async createLead(params: CreateLeadParams): Promise<LeadRecord> {
    const { data, error } = await this.client
      .from("leads")
      .insert({
        agency_id: params.agencyId,
        business_id: params.businessId,
        location_id: params.locationId,
        source_widget_id: params.sourceWidgetId,
        conversation_id: params.conversationId,
        visitor_name: params.visitorName,
        email: params.email,
        phone: params.phone,
        preferred_contact_method: params.preferredContactMethod,
        consent_to_contact: params.consentToContact,
        consent_timestamp: params.consentTimestamp,
        storage_requirement: params.storageRequirement,
        property_or_space_size: params.propertyOrSpaceSize,
        move_in_date: params.moveInDate,
        expected_duration: params.expectedDuration,
        budget_range: params.budgetRange,
        additional_notes: params.additionalNotes,
        lead_status: "new",
      })
      .select("*")
      .single();

    if (error || !data) throw new Error("Failed to save enquiry lead.");
    return mapLead(data);
  }

  async listLeadsForBusiness(businessId: string): Promise<LeadRecord[]> {
    const { data, error } = await this.client
      .from("leads")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) handleSupabaseError("listLeadsForBusiness", error);
    return (data ?? []).map((row) => mapLead(row));
  }

  async updateLeadForBusiness(
    businessId: string,
    leadId: string,
    patch: UpdateLeadParams,
  ): Promise<LeadRecord | null> {
    const updateBody: Record<string, unknown> = {};
    if (patch.leadStatus !== undefined) updateBody.lead_status = patch.leadStatus;
    if (patch.internalNotes !== undefined) {
      updateBody.internal_notes = patch.internalNotes;
    }

    const { data, error } = await this.client
      .from("leads")
      .update(updateBody)
      .eq("id", leadId)
      .eq("business_id", businessId)
      .select("*")
      .maybeSingle();

    if (error) throw new Error("Failed to update lead.");
    return data ? mapLead(data) : null;
  }

  async listNotificationDestinationsForBusiness(
    businessId: string,
  ): Promise<NotificationDestination[]> {
    const { data, error } = await this.client
      .from("notification_destinations")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: true });

    if (error) throw new Error("Failed to load notification destinations.");
    return (data ?? []).map((row) => mapNotificationDestination(row));
  }

  async createNotificationDestination(params: {
    agencyId: string;
    businessId: string;
    locationId: string | null;
    recipientEmail: string;
  }): Promise<NotificationDestination> {
    const { data, error } = await this.client
      .from("notification_destinations")
      .insert({
        agency_id: params.agencyId,
        business_id: params.businessId,
        location_id: params.locationId,
        channel: "email",
        recipient_email: params.recipientEmail,
        is_active: true,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error("Failed to create notification destination.");
    }
    return mapNotificationDestination(data);
  }

  async toggleNotificationDestination(
    businessId: string,
    destinationId: string,
    isActive: boolean,
  ): Promise<NotificationDestination | null> {
    const { data, error } = await this.client
      .from("notification_destinations")
      .update({ is_active: isActive })
      .eq("id", destinationId)
      .eq("business_id", businessId)
      .select("*")
      .maybeSingle();

    if (error) throw new Error("Failed to update notification destination.");
    return data ? mapNotificationDestination(data) : null;
  }

  async deleteNotificationDestination(
    businessId: string,
    destinationId: string,
  ): Promise<boolean> {
    const { error, count } = await this.client
      .from("notification_destinations")
      .delete({ count: "exact" })
      .eq("id", destinationId)
      .eq("business_id", businessId);

    if (error) throw new Error("Failed to delete notification destination.");
    return (count ?? 0) > 0;
  }

  async listNotificationEmailsForBusiness(
    businessId: string,
    locationId?: string | null,
  ): Promise<string[]> {
    const { data, error } = await this.client
      .from("notification_destinations")
      .select("recipient_email, location_id")
      .eq("business_id", businessId)
      .eq("is_active", true);

    if (error) throw new Error("Failed to load notification destinations.");

    return (data ?? [])
      .filter((row) => {
        const destLoc = row.location_id ? String(row.location_id) : null;
        return destLoc === null || destLoc === locationId;
      })
      .map((row) => String(row.recipient_email));
  }

  async recordUsageEvent(params: UsageEventParams): Promise<void> {
    await this.client.from("usage_events").insert({
      agency_id: params.agencyId,
      business_id: params.businessId,
      location_id: params.locationId,
      conversation_id: params.conversationId,
      event_type: params.eventType,
      runtime_mode: params.runtimeMode,
      model: params.model ?? null,
      input_tokens: params.inputTokens ?? 0,
      output_tokens: params.outputTokens ?? 0,
    });
  }

  async getBusinessUsageSummary(
    businessId: string,
    referenceDate: Date = new Date(),
  ): Promise<BusinessUsageSummary> {
    const business = await this.getBusinessById(businessId);
    const limit = business?.monthlyConversationLimit ?? 500;

    const year = referenceDate.getUTCFullYear();
    const month = referenceDate.getUTCMonth();
    const monthStart = new Date(Date.UTC(year, month, 1)).toISOString();
    const monthLabel = new Intl.DateTimeFormat("en-GB", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(referenceDate);

    const [convCountRes, leadCountRes, usageRowsRes] = await Promise.all([
      this.client
        .from("conversations")
        .select("id", { count: "exact", head: true })
        .eq("business_id", businessId)
        .gte("created_at", monthStart),
      this.client
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("business_id", businessId)
        .gte("created_at", monthStart),
      this.client
        .from("usage_events")
        .select("event_type, input_tokens, output_tokens")
        .eq("business_id", businessId)
        .gte("created_at", monthStart),
    ]);

    const conversationsThisMonth = convCountRes.count ?? 0;
    const leadsCapturedThisMonth = leadCountRes.count ?? 0;
    const events = usageRowsRes.data ?? [];

    const chatTurnsThisMonth = events.filter(
      (e) => e.event_type === "chat_turn",
    ).length;
    const inputTokensThisMonth = events.reduce(
      (acc, e) => acc + Number(e.input_tokens ?? 0),
      0,
    );
    const outputTokensThisMonth = events.reduce(
      (acc, e) => acc + Number(e.output_tokens ?? 0),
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
}
