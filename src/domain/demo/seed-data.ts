import type { KnowledgeSource } from "@/domain/knowledge/schema";
import type {
  Agency,
  Business,
  Location,
  WidgetConfig,
} from "@/domain/tenant/types";

/**
 * Deterministic synthetic identifiers shared between `supabase/seed.sql` and
 * local/test repositories. 100% fictional self-storage businesses — no real customer data.
 */
export const DEMO_IDS = {
  agencyId: "10000000-0000-4000-8000-000000000001",
  harboursideBusinessId: "20000000-0000-4000-8000-000000000001",
  northgateBusinessId: "20000000-0000-4000-8000-000000000002",
  bristolLocationId: "30000000-0000-4000-8000-000000000001",
  bathRoadLocationId: "30000000-0000-4000-8000-000000000002",
  leedsLocationId: "30000000-0000-4000-8000-000000000003",
  harboursideWidgetId: "40000000-0000-4000-8000-000000000001",
  northgateWidgetId: "40000000-0000-4000-8000-000000000002",
  harboursidePublicWidgetId: "wid_demo_harbourside_01",
  northgatePublicWidgetId: "wid_demo_northgate_01",
} as const;

const SEED_TIMESTAMP = "2026-04-01T09:00:00.000Z";

export const SEED_AGENCIES: Agency[] = [
  {
    id: DEMO_IDS.agencyId,
    name: "Meridian Storage Digital (Demo Agency)",
    slug: "meridian-storage-demo",
    createdAt: SEED_TIMESTAMP,
  },
];

export const SEED_BUSINESSES: Business[] = [
  {
    id: DEMO_IDS.harboursideBusinessId,
    agencyId: DEMO_IDS.agencyId,
    name: "Harbourside Self Storage (Demo)",
    contactEmail: "demo-enquiries@harbourside-storage.example",
    timezone: "Europe/London",
    defaultLocale: "en-GB",
    defaultCurrency: "GBP",
    monthlyConversationLimit: 500,
    isDemo: true,
    archivedAt: null,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: DEMO_IDS.northgateBusinessId,
    agencyId: DEMO_IDS.agencyId,
    name: "Northgate Storage (Demo)",
    contactEmail: "demo-enquiries@northgate-storage.example",
    timezone: "Europe/London",
    defaultLocale: "en-GB",
    defaultCurrency: "GBP",
    monthlyConversationLimit: 500,
    isDemo: true,
    archivedAt: null,
    createdAt: SEED_TIMESTAMP,
  },
];

export const SEED_LOCATIONS: Location[] = [
  {
    id: DEMO_IDS.bristolLocationId,
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    name: "Bristol Harbour",
    addressSummary:
      "Unit 4, Old Quay Trading Estate, Bristol BS1 (Synthetic Demo Address)",
    timezone: "Europe/London",
    isActive: true,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: DEMO_IDS.bathRoadLocationId,
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    name: "Bath Road",
    addressSummary:
      "18 Avon Park Industrial Way, Bristol BS4 (Synthetic Demo Address)",
    timezone: "Europe/London",
    isActive: true,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: DEMO_IDS.leedsLocationId,
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.northgateBusinessId,
    name: "Leeds Ring Road",
    addressSummary:
      "90 Millstone Park, Leeds LS12 (Synthetic Demo Address)",
    timezone: "Europe/London",
    isActive: true,
    createdAt: SEED_TIMESTAMP,
  },
];

export const SEED_WIDGETS: WidgetConfig[] = [
  {
    id: DEMO_IDS.harboursideWidgetId,
    publicWidgetId: DEMO_IDS.harboursidePublicWidgetId,
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: null,
    assistantName: "Harbourside Enquiry Assistant",
    welcomeMessage:
      "Hello! I can answer questions from Harbourside Self Storage's approved site information and pass your storage enquiry to our team. Which site are you interested in — Bristol Harbour or Bath Road?",
    suggestedQuestions: [
      "What are your access and reception hours?",
      "What size unit fits a 2-bedroom flat?",
      "Do I need insurance for stored items?",
      "Do you have a 50 sq ft unit available next Friday and what is the price?",
    ],
    primaryColor: "#3878EE",
    logoUrl: null,
    allowedOrigins: ["http://localhost:3000"],
    isActive: true,
  },
  {
    id: DEMO_IDS.northgateWidgetId,
    publicWidgetId: DEMO_IDS.northgatePublicWidgetId,
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.northgateBusinessId,
    locationId: DEMO_IDS.leedsLocationId,
    assistantName: "Northgate Storage Assistant",
    welcomeMessage:
      "Hello from Northgate Storage (Demo). Ask a question about our Leeds facility.",
    suggestedQuestions: ["What are Northgate access hours?"],
    primaryColor: "#182C46",
    logoUrl: null,
    allowedOrigins: ["http://localhost:3000"],
    isActive: true,
  },
];

export interface SeededKnowledgeChunk {
  id: string;
  agencyId: string;
  businessId: string;
  locationId: string | null;
  sourceId: string;
  sourceTitle: string;
  content: string;
}

export const SEED_KNOWLEDGE_SOURCES: KnowledgeSource[] = [
  {
    id: "50000000-0000-4000-8000-000000000001",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: DEMO_IDS.bristolLocationId,
    sourceType: "policy",
    title: "Access & Reception Hours — Bristol Harbour",
    content:
      "At Bristol Harbour, customers have personal PIN-gate access from 06:00 to 22:00, seven days a week. Reception is staffed Monday to Saturday from 08:30 to 17:30, and closed on Sundays and UK bank holidays. 24-hour extended access is not included on standard domestic agreements.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "50000000-0000-4000-8000-000000000002",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: DEMO_IDS.bathRoadLocationId,
    sourceType: "policy",
    title: "Access & Loading — Bath Road",
    content:
      "At Bath Road, customers have PIN-gate access from 06:00 to 21:00 daily, with staffed reception Monday to Friday 08:30 to 17:30 and Saturday 09:00 to 15:00. Bath Road includes ground-floor drive-up units suitable for vans and pallet deliveries.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "50000000-0000-4000-8000-000000000003",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: null,
    sourceType: "faq",
    title: "Unit Size Guide",
    content:
      "Typical Harbourside unit size guidance: 25 sq ft fits boxes and small furniture (roughly a transit van load); 50 sq ft typically suits a 1-bedroom flat; 75 to 100 sq ft typically suits a 2-bedroom flat or small house; 150 sq ft and above suits a 3-to-4-bedroom home or commercial stock. Our staff confirm exact unit availability and recommend the best fit during follow-up.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "50000000-0000-4000-8000-000000000004",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: null,
    sourceType: "policy",
    title: "Security & CCTV",
    content:
      "Both Bristol Harbour and Bath Road sites feature 24-hour recorded CCTV covering entrances and corridors, individual PIN-controlled access gates, perimeter fencing, intruder alarms, and customers secure their own unit with their own padlock.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "50000000-0000-4000-8000-000000000005",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: null,
    sourceType: "policy",
    title: "Insurance & Contents Cover",
    content:
      "All stored goods must be covered by insurance while on site. Customers can provide proof of their own suitable policy or discuss Harbourside's optional store protection cover with our staff during move-in. Exact protection pricing depends on declared replacement value and is confirmed by staff.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "50000000-0000-4000-8000-000000000006",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: null,
    sourceType: "policy",
    title: "Prohibited Items",
    content:
      "For safety and insurance compliance, Harbourside does not allow flammable liquids, gas canisters, fireworks, perishable food, live plants or animals, illegal goods, or unemptied fuel tanks inside storage units.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "50000000-0000-4000-8000-000000000007",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.harboursideBusinessId,
    locationId: null,
    sourceType: "faq",
    title: "Move-In ID, Notice Period & Packing Supplies",
    content:
      "To move in, customers need photo ID (passport or UK driving licence) and proof of current address. Minimum stay is 14 days, with 14 days' written notice required before vacating. Cardboard boxes, tape, bubble wrap, and padlocks are available at reception during staffed hours.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  // Business B (Northgate Storage) exclusive source for cross-business isolation tests
  {
    id: "50000000-0000-4000-8000-000000000008",
    agencyId: DEMO_IDS.agencyId,
    businessId: DEMO_IDS.northgateBusinessId,
    locationId: DEMO_IDS.leedsLocationId,
    sourceType: "policy",
    title: "Northgate Exclusive Biometric Warehouse Policy (Leeds)",
    content:
      "NORTHGATE-ISOLATION-MARKER: Northgate Storage Leeds Ring Road provides 24/7 biometric thumbprint access and climate-controlled wine vaults.",
    sourceUrl: null,
    status: "approved",
    isActive: true,
    importedAt: null,
    lastIndexedAt: SEED_TIMESTAMP,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

export const SEED_KNOWLEDGE_CHUNKS: SeededKnowledgeChunk[] =
  SEED_KNOWLEDGE_SOURCES.map((source, idx) => ({
    id: `60000000-0000-4000-8000-00000000000${idx + 1}`,
    agencyId: source.agencyId,
    businessId: source.businessId,
    locationId: source.locationId,
    sourceId: source.id,
    sourceTitle: source.title,
    content: `${source.title}\n${source.content}`,
  }));

export const SEED_NOTIFICATION_EMAILS: Record<string, string[]> = {
  [DEMO_IDS.harboursideBusinessId]: [
    "demo-enquiries@harbourside-storage.example",
  ],
  [DEMO_IDS.northgateBusinessId]: ["demo-enquiries@northgate-storage.example"],
};
