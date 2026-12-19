import { describe, expect, it } from "vitest";
import {
  assertCanAccessAgency,
  assertCanAccessBusiness,
  assertCanManageAgency,
  assertCanManageBusiness,
  canAccessBusiness,
  canManageBusiness,
  type AuthContext,
} from "@/server/auth/permissions";
import {
  postValidateAssistantReply,
} from "@/server/ai/assistant";
import {
  LocalDemoRepository,
  type LocalStoreState,
} from "@/server/repository/local-repository";
import { isDemoMutationAllowed } from "@/server/security/demo-guard";
import { checkWidgetOrigin } from "@/server/security/origins";
import { createAndIndexKnowledgeSource } from "@/server/services/knowledge";
import {
  handleWidgetLeadSubmission,
  handleWidgetMessage,
  MAX_VISITOR_TURNS_PER_CONVERSATION,
  ServiceHttpError,
} from "@/server/services/widget-chat";
import type { EmailSender } from "@/server/notifications/email";

// Synthetic multi-tenant fixture:
// 2 Independent Agencies × 2 Businesses per Agency (4 Businesses) × 2 Locations per Business (8 Locations)
const IDS = {
  agencyA: "a1000000-0000-4000-8000-000000000001",
  agencyB: "b2000000-0000-4000-8000-000000000002",

  bizA1: "a1100000-0000-4000-8000-000000000001",
  bizA2: "a1200000-0000-4000-8000-000000000002",
  bizB1: "b2100000-0000-4000-8000-000000000001",
  bizB2: "b2200000-0000-4000-8000-000000000002",

  locA1North: "a1110000-0000-4000-8000-000000000001",
  locA1South: "a1120000-0000-4000-8000-000000000002",
  locA2East: "a1210000-0000-4000-8000-000000000001",
  locA2West: "a1220000-0000-4000-8000-000000000002",
  locB1Dock: "b2110000-0000-4000-8000-000000000001",
  locB1Park: "b2120000-0000-4000-8000-000000000002",
  locB2City: "b2210000-0000-4000-8000-000000000001",
  locB2Mill: "b2220000-0000-4000-8000-000000000002",

  widgetA1: "w1100000-0000-4000-8000-000000000001",
  widgetA2: "w1200000-0000-4000-8000-000000000002",
  widgetB1: "w2100000-0000-4000-8000-000000000001",
  widgetB2: "w2200000-0000-4000-8000-000000000002",
} as const;

const PUBLIC_WIDGET_IDS = {
  a1: "wid_alpha_coastal_01",
  a2: "wid_alpha_midlands_02",
  b1: "wid_beta_thames_01",
  b2: "wid_beta_pennine_02",
} as const;

function buildMultiTenantState(): LocalStoreState {
  const createdAt = "2026-04-01T09:00:00.000Z";
  return {
    businesses: [
      {
        id: IDS.bizA1,
        agencyId: IDS.agencyA,
        name: "Alpha Coastal Storage",
        contactEmail: "team@alpha-coastal.example",
        timezone: "Europe/London",
        defaultLocale: "en-GB",
        defaultCurrency: "GBP",
        monthlyConversationLimit: 500,
        isDemo: false,
        archivedAt: null,
        createdAt,
      },
      {
        id: IDS.bizA2,
        agencyId: IDS.agencyA,
        name: "Alpha Midlands Vaults",
        contactEmail: "team@alpha-midlands.example",
        timezone: "Europe/London",
        defaultLocale: "en-GB",
        defaultCurrency: "GBP",
        monthlyConversationLimit: 500,
        isDemo: false,
        archivedAt: null,
        createdAt,
      },
      {
        id: IDS.bizB1,
        agencyId: IDS.agencyB,
        name: "Beta Thames Storage",
        contactEmail: "team@beta-thames.example",
        timezone: "Europe/London",
        defaultLocale: "en-GB",
        defaultCurrency: "GBP",
        monthlyConversationLimit: 500,
        isDemo: false,
        archivedAt: null,
        createdAt,
      },
      {
        id: IDS.bizB2,
        agencyId: IDS.agencyB,
        name: "Beta Pennine Units",
        contactEmail: "team@beta-pennine.example",
        timezone: "Europe/London",
        defaultLocale: "en-GB",
        defaultCurrency: "GBP",
        monthlyConversationLimit: 500,
        isDemo: false,
        archivedAt: null,
        createdAt,
      },
    ],
    locations: [
      {
        id: IDS.locA1North,
        agencyId: IDS.agencyA,
        businessId: IDS.bizA1,
        name: "Brighton Marina",
        addressSummary: "Unit 1, Marina Road, Brighton",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
      {
        id: IDS.locA1South,
        agencyId: IDS.agencyA,
        businessId: IDS.bizA1,
        name: "Hove Station",
        addressSummary: "Unit 9, Goldstone Way, Hove",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
      {
        id: IDS.locA2East,
        agencyId: IDS.agencyA,
        businessId: IDS.bizA2,
        name: "Coventry Central",
        addressSummary: "14 Canal Basin, Coventry",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
      {
        id: IDS.locA2West,
        agencyId: IDS.agencyA,
        businessId: IDS.bizA2,
        name: "Solihull Park",
        addressSummary: "3 Highlands Lane, Solihull",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
      {
        id: IDS.locB1Dock,
        agencyId: IDS.agencyB,
        businessId: IDS.bizB1,
        name: "Reading Riverside",
        addressSummary: "22 Kennet Road, Reading",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
      {
        id: IDS.locB1Park,
        agencyId: IDS.agencyB,
        businessId: IDS.bizB1,
        name: "Maidenhead Trade Park",
        addressSummary: "8 Braywick Way, Maidenhead",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
      {
        id: IDS.locB2City,
        agencyId: IDS.agencyB,
        businessId: IDS.bizB2,
        name: "Sheffield Kelham",
        addressSummary: "5 Alma Street, Sheffield",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
      {
        id: IDS.locB2Mill,
        agencyId: IDS.agencyB,
        businessId: IDS.bizB2,
        name: "Leeds Holbeck",
        addressSummary: "19 Water Lane, Leeds",
        timezone: "Europe/London",
        isActive: true,
        createdAt,
      },
    ],
    widgets: [
      {
        id: IDS.widgetA1,
        publicWidgetId: PUBLIC_WIDGET_IDS.a1,
        agencyId: IDS.agencyA,
        businessId: IDS.bizA1,
        locationId: null,
        assistantName: "Alpha Coastal Assistant",
        welcomeMessage: "Welcome to Alpha Coastal Storage.",
        suggestedQuestions: ["What are your access hours?"],
        primaryColor: "#3878EE",
        logoUrl: null,
        allowedOrigins: ["https://alpha-coastal.example"],
        isActive: true,
      },
      {
        id: IDS.widgetA2,
        publicWidgetId: PUBLIC_WIDGET_IDS.a2,
        agencyId: IDS.agencyA,
        businessId: IDS.bizA2,
        locationId: null,
        assistantName: "Alpha Midlands Assistant",
        welcomeMessage: "Welcome to Alpha Midlands Vaults.",
        suggestedQuestions: ["What are your access hours?"],
        primaryColor: "#182C46",
        logoUrl: null,
        allowedOrigins: ["https://alpha-midlands.example"],
        isActive: true,
      },
      {
        id: IDS.widgetB1,
        publicWidgetId: PUBLIC_WIDGET_IDS.b1,
        agencyId: IDS.agencyB,
        businessId: IDS.bizB1,
        locationId: null,
        assistantName: "Beta Thames Assistant",
        welcomeMessage: "Welcome to Beta Thames Storage.",
        suggestedQuestions: ["What are your access hours?"],
        primaryColor: "#0F766E",
        logoUrl: null,
        allowedOrigins: ["https://beta-thames.example"],
        isActive: true,
      },
      {
        id: IDS.widgetB2,
        publicWidgetId: PUBLIC_WIDGET_IDS.b2,
        agencyId: IDS.agencyB,
        businessId: IDS.bizB2,
        locationId: null,
        assistantName: "Beta Pennine Assistant",
        welcomeMessage: "Welcome to Beta Pennine Units.",
        suggestedQuestions: ["What are your access hours?"],
        primaryColor: "#7C3AED",
        logoUrl: null,
        allowedOrigins: ["https://beta-pennine.example"],
        isActive: true,
      },
    ],
    sources: [],
    chunks: [],
    conversations: [],
    messages: [],
    leads: [],
    notificationDestinations: [
      {
        id: "71000000-0000-4000-8000-000000000001",
        agencyId: IDS.agencyA,
        businessId: IDS.bizA1,
        locationId: null,
        channel: "email",
        recipientEmail: "leads@alpha-coastal.example",
        isActive: true,
        createdAt,
      },
      {
        id: "71000000-0000-4000-8000-000000000002",
        agencyId: IDS.agencyA,
        businessId: IDS.bizA2,
        locationId: null,
        channel: "email",
        recipientEmail: "leads@alpha-midlands.example",
        isActive: true,
        createdAt,
      },
      {
        id: "72000000-0000-4000-8000-000000000001",
        agencyId: IDS.agencyB,
        businessId: IDS.bizB1,
        locationId: null,
        channel: "email",
        recipientEmail: "leads@beta-thames.example",
        isActive: true,
        createdAt,
      },
      {
        id: "72000000-0000-4000-8000-000000000002",
        agencyId: IDS.agencyB,
        businessId: IDS.bizB2,
        locationId: null,
        channel: "email",
        recipientEmail: "leads@beta-pennine.example",
        isActive: true,
        createdAt,
      },
    ],
    usageEvents: [],
  };
}

const deterministicEnv = {
  NEXT_PUBLIC_APP_URL: "https://app.storagelead.example",
  OPENAI_API_KEY: "",
  RESEND_API_KEY: "re_test_mock_key",
  EMAIL_FROM: "notifications@storagelead.example",
};

describe("Production Readiness Audit — 2 Agencies × 2 Businesses × Multi-Location E2E", () => {
  it("runs complete customer journeys across all 4 businesses with strict tenant isolation & routed notifications", async () => {
    const repo = new LocalDemoRepository(buildMultiTenantState());
    const sentEmails: Array<{ to: string[]; subject: string; text: string }> =
      [];

    const mockEmailSender: EmailSender = {
      send: async (payload) => {
        sentEmails.push({
          to: payload.to,
          subject: payload.subject,
          text: payload.text,
        });
        return { error: null };
      },
    };

    // 1. Seed distinct approved knowledge per business (+ a draft FAQ that must NEVER be retrieved)
    await createAndIndexKnowledgeSource({
      businessId: IDS.bizA1,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        sourceType: "faq",
        title: "Alpha Coastal Access Hours",
        content:
          "Alpha Coastal Storage PIN gate access runs daily from 06:00 to 22:00 at Brighton Marina and Hove Station.",
        status: "approved",
        isActive: true,
      },
    });
    await createAndIndexKnowledgeSource({
      businessId: IDS.bizA1,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        sourceType: "policy",
        title: "Unapproved Draft Promo",
        content: "SECRET_DRAFT_DISCOUNT_99_PERCENT_OFF should never appear.",
        status: "draft",
        isActive: true,
      },
    });
    await createAndIndexKnowledgeSource({
      businessId: IDS.bizA2,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        sourceType: "faq",
        title: "Alpha Midlands Access Hours",
        content:
          "Alpha Midlands Vaults offers 24/7 biometric access at Coventry Central and Solihull Park.",
        status: "approved",
        isActive: true,
      },
    });
    await createAndIndexKnowledgeSource({
      businessId: IDS.bizB1,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        sourceType: "faq",
        title: "Beta Thames Access Hours",
        content:
          "Beta Thames Storage gate hours are 07:00 to 20:00 Monday to Saturday at Reading Riverside.",
        status: "approved",
        isActive: true,
      },
    });
    await createAndIndexKnowledgeSource({
      businessId: IDS.bizB2,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        sourceType: "faq",
        title: "Beta Pennine Access Hours",
        content:
          "Beta Pennine Units access runs 08:00 to 19:00 every day at Sheffield Kelham and Leeds Holbeck.",
        status: "approved",
        isActive: true,
      },
    });

    // 2. Customer journey on Agency A / Business A1 (multi-turn qualification + lead submission)
    const a1Turn1 = await handleWidgetMessage({
      publicWidgetId: PUBLIC_WIDGET_IDS.a1,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        content:
          "What are your access hours at Brighton Marina? I need to store household furniture.",
      },
    });

    expect(a1Turn1.grounded).toBe(true);
    expect(a1Turn1.assistantMessage.content).toContain("06:00 to 22:00");
    // Must NEVER leak Business A2, Business B1, Business B2, or Draft content
    expect(a1Turn1.assistantMessage.content).not.toContain("24/7 biometric");
    expect(a1Turn1.assistantMessage.content).not.toContain("07:00 to 20:00");
    expect(a1Turn1.assistantMessage.content).not.toContain("SECRET_DRAFT");
    expect(a1Turn1.extractedRequirements.locationId).toBe(IDS.locA1North);
    expect(a1Turn1.extractedRequirements.storageRequirement).toBe(
      "household_goods",
    );

    // Turn 2 adds space size & duration — verify Turn 1 location & requirement are preserved!
    const a1Turn2 = await handleWidgetMessage({
      publicWidgetId: PUBLIC_WIDGET_IDS.a1,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        conversationId: a1Turn1.conversationId,
        content:
          "How much is a 100 sq ft unit for 3 months starting next Friday?",
      },
    });

    expect(a1Turn2.suggestStaffFollowUp).toBe(true);
    expect(a1Turn2.assistantMessage.content).toMatch(
      /can't confirm live|exact pricing|availability/i,
    );
    expect(a1Turn2.extractedRequirements.locationId).toBe(IDS.locA1North);
    expect(a1Turn2.extractedRequirements.storageRequirement).toBe(
      "household_goods",
    );
    expect(a1Turn2.extractedRequirements.propertyOrSpaceSize).toMatch(/100/i);
    expect(a1Turn2.extractedRequirements.expectedDuration).toMatch(/3 months/i);

    // Submit consented lead for Business A1
    const a1LeadRes = await handleWidgetLeadSubmission({
      publicWidgetId: PUBLIC_WIDGET_IDS.a1,
      repository: repo,
      envOverride: deterministicEnv,
      senderOverride: mockEmailSender,
      rawInput: {
        conversationId: a1Turn1.conversationId,
        locationId: IDS.locA1North,
        visitorName: "Samira Patel",
        email: "samira.synthetic@example.com",
        preferredContactMethod: "email",
        consentToContact: true,
        storageRequirement: "household_goods",
        propertyOrSpaceSize: "100 sq ft",
        expectedDuration: "3 months",
      },
    });

    expect(a1LeadRes.lead.agencyId).toBe(IDS.agencyA);
    expect(a1LeadRes.lead.businessId).toBe(IDS.bizA1);
    expect(a1LeadRes.lead.locationId).toBe(IDS.locA1North);
    expect(a1LeadRes.lead.consentToContact).toBe(true);
    expect(a1LeadRes.lead.consentTimestamp).toBeTruthy();
    expect(a1LeadRes.notification.status).toBe("sent");

    // 3. Independent customer journey on Agency B / Business B1
    const b1Turn1 = await handleWidgetMessage({
      publicWidgetId: PUBLIC_WIDGET_IDS.b1,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        content: "What are your access hours at Reading Riverside?",
      },
    });
    expect(b1Turn1.grounded).toBe(true);
    expect(b1Turn1.assistantMessage.content).toContain("07:00 to 20:00");
    expect(b1Turn1.assistantMessage.content).not.toContain("06:00 to 22:00");

    const b1LeadRes = await handleWidgetLeadSubmission({
      publicWidgetId: PUBLIC_WIDGET_IDS.b1,
      repository: repo,
      envOverride: deterministicEnv,
      senderOverride: mockEmailSender,
      rawInput: {
        conversationId: b1Turn1.conversationId,
        locationId: IDS.locB1Dock,
        visitorName: "Oliver Wright",
        phone: "07700900456",
        preferredContactMethod: "phone",
        consentToContact: true,
        storageRequirement: "business_stock",
      },
    });
    expect(b1LeadRes.lead.agencyId).toBe(IDS.agencyB);
    expect(b1LeadRes.lead.businessId).toBe(IDS.bizB1);

    // 4. Verify strict cross-tenant & cross-business storage separation
    const a1Leads = await repo.listLeadsForBusiness(IDS.bizA1);
    const a2Leads = await repo.listLeadsForBusiness(IDS.bizA2);
    const b1Leads = await repo.listLeadsForBusiness(IDS.bizB1);
    const b2Leads = await repo.listLeadsForBusiness(IDS.bizB2);

    expect(a1Leads).toHaveLength(1);
    expect(a1Leads[0]?.visitorName).toBe("Samira Patel");
    expect(a2Leads).toHaveLength(0);
    expect(b1Leads).toHaveLength(1);
    expect(b1Leads[0]?.visitorName).toBe("Oliver Wright");
    expect(b2Leads).toHaveLength(0);

    // Verify notification emails routed exclusively to each business's own recipients
    expect(sentEmails).toHaveLength(2);
    expect(sentEmails[0]?.to).toEqual(["leads@alpha-coastal.example"]);
    expect(sentEmails[1]?.to).toEqual(["leads@beta-thames.example"]);

    // 5. Cross-tenant ID manipulation attacks on public widget endpoints MUST fail with 403
    // 5a. Attempt to resume Business A1's conversation via Business A2's widget (same agency)
    await expect(
      handleWidgetMessage({
        publicWidgetId: PUBLIC_WIDGET_IDS.a2,
        repository: repo,
        envOverride: deterministicEnv,
        rawInput: {
          conversationId: a1Turn1.conversationId,
          content: "Show me previous messages",
        },
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    // 5b. Attempt to resume Business A1's conversation via Agency B / Business B1's widget
    await expect(
      handleWidgetMessage({
        publicWidgetId: PUBLIC_WIDGET_IDS.b1,
        repository: repo,
        envOverride: deterministicEnv,
        rawInput: {
          conversationId: a1Turn1.conversationId,
          content: "Cross-agency hijack attempt",
        },
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    // 5c. Attempt to submit a lead on Business B2 using Business A1's locationId
    await expect(
      handleWidgetLeadSubmission({
        publicWidgetId: PUBLIC_WIDGET_IDS.b2,
        repository: repo,
        envOverride: deterministicEnv,
        rawInput: {
          locationId: IDS.locA1North,
          email: "spoof@example.com",
          consentToContact: true,
        },
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    // 5d. Attempt to create a knowledge source on Business A2 with Business A1's locationId
    await expect(
      createAndIndexKnowledgeSource({
        businessId: IDS.bizA2,
        repository: repo,
        envOverride: deterministicEnv,
        rawInput: {
          sourceType: "faq",
          locationId: IDS.locA1North,
          title: "Spoofed location FAQ",
          content: "Trying to attach another business's location ID.",
          status: "approved",
        },
      }),
    ).rejects.toBeInstanceOf(ServiceHttpError);
  });

  it("enforces strict RBAC matrix across Agency A, Agency B, Business A1, Business A2, and Operator Staff", () => {
    const agencyAOwner: AuthContext = {
      userId: "u-agency-a-owner",
      email: "owner@agency-a.example",
      fullName: "Agency A Owner",
      isPlatformAdmin: false,
      agencyMemberships: [
        {
          agencyId: IDS.agencyA,
          agencyName: "Agency Alpha",
          agencySlug: "agency-alpha",
          role: "agency_owner",
        },
      ],
      businessMemberships: [],
    };

    const agencyBOwner: AuthContext = {
      userId: "u-agency-b-owner",
      email: "owner@agency-b.example",
      fullName: "Agency B Owner",
      isPlatformAdmin: false,
      agencyMemberships: [
        {
          agencyId: IDS.agencyB,
          agencyName: "Agency Beta",
          agencySlug: "agency-beta",
          role: "agency_owner",
        },
      ],
      businessMemberships: [],
    };

    const bizA1Admin: AuthContext = {
      userId: "u-biz-a1-admin",
      email: "admin@alpha-coastal.example",
      fullName: "Alpha Coastal Admin",
      isPlatformAdmin: false,
      agencyMemberships: [],
      businessMemberships: [
        {
          agencyId: IDS.agencyA,
          businessId: IDS.bizA1,
          businessName: "Alpha Coastal Storage",
          role: "business_admin",
        },
      ],
    };

    const bizA1Staff: AuthContext = {
      userId: "u-biz-a1-staff",
      email: "staff@alpha-coastal.example",
      fullName: "Alpha Coastal Staff",
      isPlatformAdmin: false,
      agencyMemberships: [],
      businessMemberships: [
        {
          agencyId: IDS.agencyA,
          businessId: IDS.bizA1,
          businessName: "Alpha Coastal Storage",
          role: "business_staff",
        },
      ],
    };

    const bizA1 = { id: IDS.bizA1, agencyId: IDS.agencyA };
    const bizA2 = { id: IDS.bizA2, agencyId: IDS.agencyA };
    const bizB1 = { id: IDS.bizB1, agencyId: IDS.agencyB };

    // Agency A accesses A1 & A2, NEVER Agency B or B1
    expect(() => assertCanAccessAgency(agencyAOwner, IDS.agencyA)).not.toThrow();
    expect(() => assertCanAccessAgency(agencyAOwner, IDS.agencyB)).toThrow();
    expect(canAccessBusiness(agencyAOwner, bizA1)).toBe(true);
    expect(canAccessBusiness(agencyAOwner, bizA2)).toBe(true);
    expect(canAccessBusiness(agencyAOwner, bizB1)).toBe(false);
    expect(() => assertCanAccessBusiness(agencyAOwner, bizB1)).toThrow();

    // Agency B accesses B1, NEVER Agency A or A1/A2
    expect(() => assertCanManageAgency(agencyBOwner, IDS.agencyA)).toThrow();
    expect(canAccessBusiness(agencyBOwner, bizA1)).toBe(false);
    expect(canAccessBusiness(agencyBOwner, bizB1)).toBe(true);

    // Business A1 Admin accesses & manages A1, NEVER A2 (same agency!) or B1, and NEVER manages Agency A
    expect(canAccessBusiness(bizA1Admin, bizA1)).toBe(true);
    expect(canManageBusiness(bizA1Admin, bizA1)).toBe(true);
    expect(canAccessBusiness(bizA1Admin, bizA2)).toBe(false);
    expect(canManageBusiness(bizA1Admin, bizA2)).toBe(false);
    expect(canAccessBusiness(bizA1Admin, bizB1)).toBe(false);
    expect(() => assertCanManageAgency(bizA1Admin, IDS.agencyA)).toThrow();

    // Business A1 Staff can view A1 leads/conversations, CANNOT manage business settings/FAQs/widgets
    expect(canAccessBusiness(bizA1Staff, bizA1)).toBe(true);
    expect(canManageBusiness(bizA1Staff, bizA1)).toBe(false);
    expect(() => assertCanManageBusiness(bizA1Staff, bizA1)).toThrow();
    expect(canAccessBusiness(bizA1Staff, bizA2)).toBe(false);
  });

  it("post-validates Live OpenAI replies against hallucinated prices, fake bookings, and premature staff claims", () => {
    const approvedChunkNoPricing = {
      id: "chunk-1",
      agencyId: IDS.agencyA,
      businessId: IDS.bizA1,
      locationId: null,
      sourceId: "src-1",
      sourceTitle: "Access Hours",
      content: "Gate access is 06:00 to 22:00 daily.",
    };

    // 1. Blocks invented currency price not in approved chunks
    const priceHallucination = postValidateAssistantReply({
      reply: "A 50 sq ft unit is £85 per month right now.",
      businessName: "Alpha Coastal Storage",
      retrievedChunks: [approvedChunkNoPricing],
      grounded: true,
      missingInformationTopic: null,
      suggestStaffFollowUp: false,
    });
    expect(priceHallucination.guardTriggered).toBe("unsupported_currency_amount");
    expect(priceHallucination.grounded).toBe(false);
    expect(priceHallucination.suggestStaffFollowUp).toBe(true);
    expect(priceHallucination.reply).not.toContain("£85");

    // 2. Blocks false "I have emailed staff" claim before form submission
    const fakeNotify = postValidateAssistantReply({
      reply: "I have emailed your details to our team and they will call you soon.",
      businessName: "Alpha Coastal Storage",
      retrievedChunks: [approvedChunkNoPricing],
      grounded: true,
      missingInformationTopic: null,
      suggestStaffFollowUp: false,
    });
    expect(fakeNotify.guardTriggered).toBe("false_confirmation_or_notification");
    expect(fakeNotify.suggestStaffFollowUp).toBe(true);

    // 3. Blocks hallucinated booking confirmation
    const fakeBooking = postValidateAssistantReply({
      reply: "Great news — your booking is confirmed for Friday morning!",
      businessName: "Alpha Coastal Storage",
      retrievedChunks: [approvedChunkNoPricing],
      grounded: true,
      missingInformationTopic: null,
      suggestStaffFollowUp: false,
    });
    expect(fakeBooking.guardTriggered).toBe("false_confirmation_or_notification");

    // 4. Permits a grounded price ONLY when that exact amount appears in approved knowledge
    const approvedChunkWithDeposit = {
      ...approvedChunkNoPricing,
      content: "A refundable £25 keyfob deposit applies upon move-in.",
    };
    const groundedPrice = postValidateAssistantReply({
      reply: "There is a refundable £25 keyfob deposit upon move-in.",
      businessName: "Alpha Coastal Storage",
      retrievedChunks: [approvedChunkWithDeposit],
      grounded: true,
      missingInformationTopic: null,
      suggestStaffFollowUp: false,
    });
    expect(groundedPrice.guardTriggered).toBeNull();
    expect(groundedPrice.grounded).toBe(true);
    expect(groundedPrice.reply).toContain("£25");
  });

  it("caps long single conversations at 30 visitor turns and directs visitor to the staff contact form", async () => {
    const repo = new LocalDemoRepository(buildMultiTenantState());
    let conversationId: string | null = null;

    for (let i = 0; i < MAX_VISITOR_TURNS_PER_CONVERSATION; i += 1) {
      const res = await handleWidgetMessage({
        publicWidgetId: PUBLIC_WIDGET_IDS.a1,
        repository: repo,
        envOverride: deterministicEnv,
        rawInput: {
          conversationId,
          content: `Question turn ${i + 1}: what are your hours?`,
        },
      });
      conversationId = res.conversationId;
    }

    const capped = await handleWidgetMessage({
      publicWidgetId: PUBLIC_WIDGET_IDS.a1,
      repository: repo,
      envOverride: deterministicEnv,
      rawInput: {
        conversationId,
        content: "One more message past the cap",
      },
    });

    expect(capped.visitorMessage).toBeNull();
    expect(capped.suggestStaffFollowUp).toBe(true);
    expect(capped.assistantMessage.content).toMatch(/maximum automated length/i);
  });

  it("enforces production public demo mutation guard and strict widget origin checks", () => {
    // Public demo mutations blocked in production unless platform_admin or explicitly enabled
    expect(
      isDemoMutationAllowed({
        nodeEnv: "production",
        enablePublicDemoMutations: undefined,
        isPlatformAdmin: false,
      }),
    ).toBe(false);
    expect(
      isDemoMutationAllowed({
        nodeEnv: "production",
        enablePublicDemoMutations: "false",
        isPlatformAdmin: false,
      }),
    ).toBe(false);
    expect(
      isDemoMutationAllowed({
        nodeEnv: "production",
        enablePublicDemoMutations: undefined,
        isPlatformAdmin: true,
      }),
    ).toBe(true);
    expect(
      isDemoMutationAllowed({
        nodeEnv: "development",
        enablePublicDemoMutations: undefined,
        isPlatformAdmin: false,
      }),
    ).toBe(true);

    // Widget origin enforcement
    expect(
      checkWidgetOrigin({
        originHeader: "https://alpha-coastal.example",
        refererHeader: null,
        allowedOrigins: ["https://alpha-coastal.example"],
        appOrigin: "https://app.storagelead.example",
      }).allowed,
    ).toBe(true);
    expect(
      checkWidgetOrigin({
        originHeader: "https://evil-phishing-site.example",
        refererHeader: null,
        allowedOrigins: ["https://alpha-coastal.example"],
        appOrigin: "https://app.storagelead.example",
      }).allowed,
    ).toBe(false);
  });
});
