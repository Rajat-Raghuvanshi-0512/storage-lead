import { describe, expect, it } from "vitest";
import { conversationMessageInputSchema } from "@/domain/conversations/schema";
import { leadSubmissionInputSchema } from "@/domain/leads/schema";
import { tenantScopeSchema, widgetConfigSchema } from "@/domain/tenant/types";

const SAMPLE_UUID_A = "11111111-1111-4111-8111-111111111111";
const SAMPLE_UUID_B = "22222222-2222-4222-8222-222222222222";
const SAMPLE_UUID_C = "33333333-3333-4333-8333-333333333333";

describe("leadSubmissionInputSchema", () => {
  it("accepts a valid enquiry with consent and keeps omitted fields null", () => {
    const parsed = leadSubmissionInputSchema.parse({
      visitorName: "Alex Taylor",
      email: "alex.demo@example.com",
      consentToContact: true,
      storageRequirement: "household_goods",
      moveInDate: "Next Friday",
    });

    expect(parsed.visitorName).toBe("Alex Taylor");
    expect(parsed.email).toBe("alex.demo@example.com");
    expect(parsed.phone).toBeNull();
    expect(parsed.budgetRange).toBeNull();
    expect(parsed.expectedDuration).toBeNull();
    expect(parsed.consentToContact).toBe(true);
  });

  it("rejects submissions without explicit contact consent", () => {
    const result = leadSubmissionInputSchema.safeParse({
      email: "alex.demo@example.com",
      consentToContact: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((issue) =>
          issue.path.includes("consentToContact"),
        ),
      ).toBe(true);
    }
  });

  it("rejects submissions with neither email nor phone", () => {
    const result = leadSubmissionInputSchema.safeParse({
      visitorName: "Alex Taylor",
      consentToContact: true,
    });

    expect(result.success).toBe(false);
  });

  it("rejects malformed email or phone values", () => {
    const badEmail = leadSubmissionInputSchema.safeParse({
      email: "not-an-email",
      consentToContact: true,
    });
    expect(badEmail.success).toBe(false);

    const badPhone = leadSubmissionInputSchema.safeParse({
      phone: "123",
      consentToContact: true,
    });
    expect(badPhone.success).toBe(false);
  });
});

describe("tenantScopeSchema and widgetConfigSchema", () => {
  it("validates UUID tenant boundaries", () => {
    const scope = tenantScopeSchema.parse({
      agencyId: SAMPLE_UUID_A,
      businessId: SAMPLE_UUID_B,
      locationId: SAMPLE_UUID_C,
    });

    expect(scope.businessId).toBe(SAMPLE_UUID_B);
  });

  it("rejects unsafe CSS/HTML strings in widget primaryColor", () => {
    const result = widgetConfigSchema.safeParse({
      id: SAMPLE_UUID_A,
      publicWidgetId: "wid_demo_123456",
      agencyId: SAMPLE_UUID_A,
      businessId: SAMPLE_UUID_B,
      assistantName: "Harbourside Assistant",
      welcomeMessage: "Hello, how can we help with your storage enquiry?",
      primaryColor: "red; background:url(javascript:alert(1))",
    });

    expect(result.success).toBe(false);
  });
});

describe("conversationMessageInputSchema", () => {
  it("rejects blank and over-length visitor messages", () => {
    expect(
      conversationMessageInputSchema.safeParse({ content: "   " }).success,
    ).toBe(false);
    expect(
      conversationMessageInputSchema.safeParse({ content: "a".repeat(2001) })
        .success,
    ).toBe(false);
    expect(
      conversationMessageInputSchema.safeParse({
        content: "What are your opening hours?",
      }).success,
    ).toBe(true);
  });
});
