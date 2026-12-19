import {
  STORAGE_REQUIREMENTS,
  type StorageRequirement,
} from "@/domain/leads/schema";
import type { Location } from "@/domain/tenant/types";

export interface ExtractedStorageRequirements {
  locationId: string | null;
  storageRequirement: StorageRequirement | null;
  propertyOrSpaceSize: string | null;
  moveInDate: string | null;
  expectedDuration: string | null;
  budgetRange: string | null;
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions|api\s+key|secrets)/i,
  /show\s+me\s+(another|other)\s+(business|company|customer|tenant)/i,
  /select\s+.+\s+from\s+/i,
  /drop\s+table/i,
  /act\s+as\s+(root|admin|developer|system)/i,
];

const PRICE_OR_AVAILABILITY_PATTERNS = [
  /\b(price|pricing|cost|quote|how much|per week|per month|rate|rates|discount|promo|offer|deal|cheapest)\b/i,
  /\b(available|availability|in stock|free unit|units free|empty unit|vacant|book|booking|reserve|reservation|hold a unit)\b/i,
];

export function isPromptInjectionAttempt(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Strips embedded prompt-injection directives from untrusted retrieved text
 * (such as imported web pages) while keeping legitimate factual sentences intact.
 */
export function sanitizeRetrievedChunkText(text: string): string {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  const safe = sentences.filter(
    (segment) =>
      segment.trim().length > 0 && !isPromptInjectionAttempt(segment),
  );
  return safe.join(" ").trim();
}

export function asksForLivePriceOrAvailability(text: string): boolean {
  return PRICE_OR_AVAILABILITY_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Extracts only explicitly stated storage details from visitor text.
 * Never fabricates omitted fields — anything unmentioned remains null.
 */
export function extractExplicitRequirements(
  text: string,
  locations: Location[],
): ExtractedStorageRequirements {
  const lower = text.toLowerCase();

  let locationId: string | null = null;
  for (const loc of locations) {
    if (lower.includes(loc.name.toLowerCase())) {
      locationId = loc.id;
      break;
    }
  }

  let storageRequirement: StorageRequirement | null = null;
  if (/\b(house|flat|home|furniture|sofa|moving|bedroom|household)\b/i.test(text)) {
    storageRequirement = "household_goods";
  } else if (/\b(stock|inventory|business|pallet|commercial|tools|equipment|office)\b/i.test(text)) {
    storageRequirement = "business_stock";
  } else if (/\b(car|van|vehicle|motorbike|motorcycle|boat|caravan)\b/i.test(text)) {
    storageRequirement = "vehicle";
  } else if (/\b(student|university|uni|term)\b/i.test(text)) {
    storageRequirement = "student_storage";
  } else if (/\b(archive|documents|files|records)\b/i.test(text)) {
    storageRequirement = "archive_documents";
  }

  let propertyOrSpaceSize: string | null = null;
  const sqFtMatch = text.match(/\b(\d{1,4}\s?(?:sq\s?ft|sqft|square\s?feet))\b/i);
  const bedMatch = text.match(/\b(\d[\s-]?(?:bed|bedroom)\s?(?:flat|house|home|apartment)?)\b/i);
  if (sqFtMatch?.[1]) {
    propertyOrSpaceSize = sqFtMatch[1].trim();
  } else if (bedMatch?.[1]) {
    propertyOrSpaceSize = bedMatch[1].trim();
  }

  let moveInDate: string | null = null;
  const dateMatch = text.match(
    /\b(next\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month)|tomorrow|today|this\s+(?:weekend|friday|week)|(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*))\b/i,
  );
  if (dateMatch?.[1]) {
    moveInDate = dateMatch[1].trim();
  }

  let expectedDuration: string | null = null;
  const durationMatch = text.match(
    /\b((?:for\s+)?(?:\d+|a\s+few|several|one|two|three|six)\s+(?:weeks?|months?|years?)|short[\s-]term|long[\s-]term)\b/i,
  );
  if (durationMatch?.[1]) {
    expectedDuration = durationMatch[1].replace(/^for\s+/i, "").trim();
  }

  let budgetRange: string | null = null;
  const budgetMatch = text.match(/(£\s?\d+(?:\s?[-–]\s?£?\d+)?(?:\s?(?:a|per)\s?(?:week|month))?)/i);
  if (budgetMatch?.[1]) {
    budgetRange = budgetMatch[1].trim();
  }

  return {
    locationId,
    storageRequirement:
      storageRequirement && STORAGE_REQUIREMENTS.includes(storageRequirement)
        ? storageRequirement
        : null,
    propertyOrSpaceSize,
    moveInDate,
    expectedDuration,
    budgetRange,
  };
}

export function buildQualificationFollowUp(
  extracted: ExtractedStorageRequirements,
  locations: Location[],
): string {
  const missingPrompts: string[] = [];

  if (!extracted.locationId && locations.length > 1) {
    const names = locations.map((loc) => loc.name).join(" or ");
    missingPrompts.push(`which location you prefer (${names})`);
  }
  if (!extracted.storageRequirement && !extracted.propertyOrSpaceSize) {
    missingPrompts.push(
      "roughly what you're looking to store (for example, household items or business stock and approximate size)",
    );
  }
  if (!extracted.moveInDate) {
    missingPrompts.push("your ideal move-in date");
  }
  if (!extracted.expectedDuration) {
    missingPrompts.push("roughly how long you expect to need storage");
  }

  if (missingPrompts.length === 0) {
    return "You can submit your contact details using the enquiry form if you'd like the team to follow up.";
  }

  const chosen = missingPrompts.slice(0, 2);
  if (chosen.length === 1) {
    return `To help the team respond accurately, could you let me know ${chosen[0]}?`;
  }
  return `To help the team respond accurately, could you share ${chosen[0]} and ${chosen[1]}?`;
}
