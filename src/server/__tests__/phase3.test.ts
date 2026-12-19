import { describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/domain/demo/seed-data";
import type { EmbeddingProvider } from "@/server/ai/embeddings";
import { chunkKnowledgeContent } from "@/server/knowledge/chunking";
import { retrieveApprovedKnowledge } from "@/server/knowledge/retrieve";
import { createLocalDemoRepository } from "@/server/repository/local-repository";
import {
  addBusinessNotificationDestination,
  removeBusinessNotificationDestination,
  setBusinessUsageLimit,
  toggleBusinessNotificationDestination,
  updateBusinessLead,
} from "@/server/services/business-ops";
import {
  createAndIndexKnowledgeSource,
  reindexBusinessKnowledgeSource,
  updateAndOptionallyReindexKnowledgeSource,
} from "@/server/services/knowledge";
import {
  handleWidgetLeadSubmission,
  handleWidgetMessage,
} from "@/server/services/widget-chat";

const DEMO_ENV: Record<string, string | undefined> = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  OPENAI_API_KEY: undefined,
  RESEND_API_KEY: undefined,
};

describe("Phase 3 knowledge chunking, approval lifecycle, and hybrid retrieval", () => {
  it("splits long policies into overlapping chunks with the title header", () => {
    const longParagraph = "Harbourside loading bays are open daily. ".repeat(35);
    const chunks = chunkKnowledgeContent("Loading Bay Guide", longParagraph, {
      maxChunkChars: 400,
      overlapChars: 60,
    });

    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.startsWith("Loading Bay Guide\n")).toBe(true);
    }
  });

  it("enforces draft -> approved -> disabled lifecycle without deleting past conversation references", async () => {
    const repo = createLocalDemoRepository();

    // 1. Create a DRAFT source (must NOT be retrieved by visitors yet)
    const { source } = await createAndIndexKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      rawInput: {
        sourceType: "faq",
        title: "Pallet Trolley & Forklift Policy",
        content:
          "Free heavy-duty pallet trucks and sack barrows are available at Bristol Harbour loading bay during staffed hours.",
        locationId: DEMO_IDS.bristolLocationId,
        status: "draft",
      },
      repository: repo,
      envOverride: DEMO_ENV,
    });

    const beforeApproval = await retrieveApprovedKnowledge({
      repository: repo,
      businessId: DEMO_IDS.harboursideBusinessId,
      query: "Do you provide pallet trucks or sack barrows?",
      envOverride: DEMO_ENV,
    });
    expect(
      beforeApproval.chunks.some((c) => c.sourceId === source.id),
    ).toBe(false);

    // 2. Approve the source -> now retrieved and cited in chat
    await updateAndOptionallyReindexKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      sourceId: source.id,
      rawInput: { status: "approved" },
      repository: repo,
      envOverride: DEMO_ENV,
    });

    const turn = await handleWidgetMessage({
      publicWidgetId: DEMO_IDS.harboursidePublicWidgetId,
      rawInput: {
        content:
          "Do you provide pallet trucks or sack barrows at Bristol Harbour?",
      },
      repository: repo,
      envOverride: DEMO_ENV,
    });
    expect(turn.grounded).toBe(true);
    expect(
      turn.assistantMessage.sourceReferences.some(
        (ref) => ref.sourceId === source.id,
      ),
    ).toBe(true);

    // 3. Disable the source -> excluded from future retrieval, historical message reference preserved
    await updateAndOptionallyReindexKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      sourceId: source.id,
      rawInput: { isActive: false },
      repository: repo,
      envOverride: DEMO_ENV,
    });

    const afterDisable = await retrieveApprovedKnowledge({
      repository: repo,
      businessId: DEMO_IDS.harboursideBusinessId,
      query: "pallet trucks sack barrows",
      envOverride: DEMO_ENV,
    });
    expect(afterDisable.chunks.some((c) => c.sourceId === source.id)).toBe(
      false,
    );

    const historicMessages = await repo.listMessagesForConversation(
      turn.conversationId!,
      DEMO_IDS.harboursideBusinessId,
    );
    expect(
      historicMessages[1]?.sourceReferences.some(
        (ref) => ref.sourceId === source.id,
      ),
    ).toBe(true);
  });

  it("retrieves semantically similar chunks via pgvector embeddings strictly scoped by business", async () => {
    const repo = createLocalDemoRepository();

    const mockEmbedder: EmbeddingProvider = {
      embedTexts: async (texts) =>
        texts.map((text) => {
          if (/climate|humidity|temperature|archive/i.test(text)) {
            return [1, 0, 0, 0];
          }
          return [0, 1, 0, 0];
        }),
    };

    const created = await createAndIndexKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      rawInput: {
        sourceType: "policy",
        title: "Humidity & Temperature Guidance",
        content:
          "Indoor corridors are dry and ventilated for standard paper archives and household items.",
        status: "approved",
      },
      repository: repo,
      embeddingProviderOverride: mockEmbedder,
    });
    expect(created.embeddedCount).toBe(1);

    // Re-index also works cleanly
    const reindexed = await reindexBusinessKnowledgeSource({
      businessId: DEMO_IDS.harboursideBusinessId,
      sourceId: created.source.id,
      repository: repo,
      embeddingProviderOverride: mockEmbedder,
    });
    expect(reindexed.embeddedCount).toBe(1);

    // Query with semantic match ("climate") rather than literal title words
    const retrieved = await retrieveApprovedKnowledge({
      repository: repo,
      businessId: DEMO_IDS.harboursideBusinessId,
      query: "climate conditions",
      embeddingProviderOverride: mockEmbedder,
    });

    expect(retrieved.strategy).toBe("hybrid_pgvector");
    expect(retrieved.chunks[0]?.sourceId).toBe(created.source.id);
    expect(
      retrieved.chunks.every(
        (c) => c.businessId === DEMO_IDS.harboursideBusinessId,
      ),
    ).toBe(true);
  });

  it("rejects cross-business knowledge source updates or foreign locationId", async () => {
    const repo = createLocalDemoRepository();

    await expect(
      createAndIndexKnowledgeSource({
        businessId: DEMO_IDS.harboursideBusinessId,
        rawInput: {
          sourceType: "faq",
          title: "Invalid Location Scope",
          content: "Attempting to attach Northgate Leeds location ID.",
          locationId: DEMO_IDS.leedsLocationId,
        },
        repository: repo,
        envOverride: DEMO_ENV,
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    // Northgate's seeded source ID must return 404 under Harbourside scope
    await expect(
      reindexBusinessKnowledgeSource({
        businessId: DEMO_IDS.harboursideBusinessId,
        sourceId: "50000000-0000-4000-8000-000000000008",
        repository: repo,
        envOverride: DEMO_ENV,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe("Phase 3 lead workflow, notification destinations, and monthly conversation limits", () => {
  it("updates lead status and internal notes while enforcing business scope", async () => {
    const repo = createLocalDemoRepository();

    const submitted = await handleWidgetLeadSubmission({
      publicWidgetId: DEMO_IDS.harboursidePublicWidgetId,
      rawInput: {
        visitorName: "Sam Patel",
        email: "sam.demo@example.com",
        consentToContact: true,
      },
      repository: repo,
      envOverride: DEMO_ENV,
    });

    const updated = await updateBusinessLead({
      businessId: DEMO_IDS.harboursideBusinessId,
      leadId: submitted.lead.id,
      rawInput: {
        leadStatus: "qualified",
        internalNotes: "Spoke by phone — quoted 75 sq ft unit at Bath Road.",
      },
      repository: repo,
    });

    expect(updated.leadStatus).toBe("qualified");
    expect(updated.internalNotes).toContain("75 sq ft");

    // Cross-business update attempt from Northgate must fail with 404
    await expect(
      updateBusinessLead({
        businessId: DEMO_IDS.northgateBusinessId,
        leadId: submitted.lead.id,
        rawInput: { leadStatus: "closed" },
        repository: repo,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("manages notification destinations per business and location", async () => {
    const repo = createLocalDemoRepository();

    const created = await addBusinessNotificationDestination({
      businessId: DEMO_IDS.harboursideBusinessId,
      rawInput: {
        recipientEmail: "bathroad-team@harbourside-storage.example",
        locationId: DEMO_IDS.bathRoadLocationId,
      },
      repository: repo,
    });
    expect(created.isActive).toBe(true);

    const bathEmails = await repo.listNotificationEmailsForBusiness(
      DEMO_IDS.harboursideBusinessId,
      DEMO_IDS.bathRoadLocationId,
    );
    expect(bathEmails).toContain("bathroad-team@harbourside-storage.example");

    const paused = await toggleBusinessNotificationDestination({
      businessId: DEMO_IDS.harboursideBusinessId,
      destinationId: created.id,
      rawInput: { isActive: false },
      repository: repo,
    });
    expect(paused.isActive).toBe(false);

    const deleted = await removeBusinessNotificationDestination({
      businessId: DEMO_IDS.harboursideBusinessId,
      destinationId: created.id,
      repository: repo,
    });
    expect(deleted.deleted).toBe(true);
  });

  it("enforces monthly conversation limits gracefully while keeping lead capture open", async () => {
    const repo = createLocalDemoRepository();

    const { usage: initialUsage } = await setBusinessUsageLimit({
      businessId: DEMO_IDS.harboursideBusinessId,
      rawInput: { monthlyConversationLimit: 1 },
      repository: repo,
    });
    expect(initialUsage.monthlyConversationLimit).toBe(1);
    expect(initialUsage.limitReached).toBe(false);

    // Conversation #1 succeeds
    const firstTurn = await handleWidgetMessage({
      publicWidgetId: DEMO_IDS.harboursidePublicWidgetId,
      rawInput: { content: "What are your access hours?" },
      repository: repo,
      envOverride: DEMO_ENV,
    });
    expect(firstTurn.limitReached).toBe(false);
    expect(firstTurn.conversationId).toBeTruthy();

    const usageEventsAfterFirst = repo.getRecordedUsageEvents().length;

    // Conversation #2 (new conversation) hits the monthly cap without calling AI
    const cappedTurn = await handleWidgetMessage({
      publicWidgetId: DEMO_IDS.harboursidePublicWidgetId,
      rawInput: { content: "Do you have CCTV?" },
      repository: repo,
      envOverride: DEMO_ENV,
    });
    expect(cappedTurn.limitReached).toBe(true);
    expect(cappedTurn.conversationId).toBeNull();
    expect(cappedTurn.suggestStaffFollowUp).toBe(true);
    expect(cappedTurn.assistantMessage.content).toMatch(
      /monthly conversation allowance/i,
    );
    // No extra AI chat_turn usage event was incurred
    expect(repo.getRecordedUsageEvents().length).toBe(usageEventsAfterFirst);

    // Visitor can STILL submit a lead directly for human follow-up
    const directLead = await handleWidgetLeadSubmission({
      publicWidgetId: DEMO_IDS.harboursidePublicWidgetId,
      rawInput: {
        visitorName: "Morgan Lee",
        email: "morgan.demo@example.com",
        consentToContact: true,
        additionalNotes: "Need storage next month",
      },
      repository: repo,
      envOverride: DEMO_ENV,
    });
    expect(directLead.lead.id).toBeTruthy();
  });
});
