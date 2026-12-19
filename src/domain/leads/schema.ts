import { z } from "zod";

export const PREFERRED_CONTACT_METHODS = [
  "email",
  "phone",
  "either",
] as const;

export const STORAGE_REQUIREMENTS = [
  "household_goods",
  "business_stock",
  "vehicle",
  "student_storage",
  "archive_documents",
  "other",
] as const;

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "closed",
  "not_a_fit",
] as const;

export type PreferredContactMethod = (typeof PREFERRED_CONTACT_METHODS)[number];
export type StorageRequirement = (typeof STORAGE_REQUIREMENTS)[number];
export type LeadStatus = (typeof LEAD_STATUSES)[number];

const optionalTrimmedString = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => (value.length === 0 ? null : value))
    .nullable()
    .optional()
    .transform((value) => value ?? null);

/**
 * Storage-specific structured enquiry payload submitted by a website visitor.
 * Unknown values remain null rather than being fabricated.
 */
export const leadSubmissionInputSchema = z
  .object({
    visitorName: optionalTrimmedString(120),
    email: z
      .union([z.email("Please enter a valid email address"), z.literal("")])
      .nullable()
      .optional()
      .transform((value) => (value && value.length > 0 ? value.trim() : null)),
    phone: z
      .union([
        z
          .string()
          .trim()
          .regex(
            /^[+()0-9\s-]{7,24}$/,
            "Please enter a valid phone number (7–24 characters)",
          ),
        z.literal(""),
      ])
      .nullable()
      .optional()
      .transform((value) => (value && value.length > 0 ? value.trim() : null)),
    preferredContactMethod: z
      .enum(PREFERRED_CONTACT_METHODS)
      .nullable()
      .optional()
      .transform((value) => value ?? null),
    consentToContact: z.boolean(),
    locationId: z.uuid().nullable().optional().transform((value) => value ?? null),
    storageRequirement: z
      .enum(STORAGE_REQUIREMENTS)
      .nullable()
      .optional()
      .transform((value) => value ?? null),
    propertyOrSpaceSize: optionalTrimmedString(120),
    moveInDate: optionalTrimmedString(64),
    expectedDuration: optionalTrimmedString(64),
    budgetRange: optionalTrimmedString(64),
    additionalNotes: optionalTrimmedString(1500),
    conversationId: z.uuid().nullable().optional().transform((value) => value ?? null),
  })
  .superRefine((data, ctx) => {
    const hasContactDetail = Boolean(data.email || data.phone);
    if (!hasContactDetail) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "Please provide either an email address or a phone number so the team can reply.",
      });
    }
    if (!data.consentToContact) {
      ctx.addIssue({
        code: "custom",
        path: ["consentToContact"],
        message: "Please confirm you are happy for the storage team to contact you about this enquiry.",
      });
    }
  });

export type LeadSubmissionInput = z.infer<typeof leadSubmissionInputSchema>;

/**
 * Persisted lead record scoped strictly to server-resolved agency/business/location.
 */
export const leadRecordSchema = z.object({
  id: z.uuid(),
  agencyId: z.uuid(),
  businessId: z.uuid(),
  locationId: z.uuid().nullable(),
  sourceWidgetId: z.uuid().nullable(),
  conversationId: z.uuid().nullable(),
  visitorName: z.string().nullable(),
  email: z.email().nullable(),
  phone: z.string().nullable(),
  preferredContactMethod: z.enum(PREFERRED_CONTACT_METHODS).nullable(),
  consentToContact: z.boolean(),
  consentTimestamp: z.iso.datetime().nullable(),
  storageRequirement: z.enum(STORAGE_REQUIREMENTS).nullable(),
  propertyOrSpaceSize: z.string().nullable(),
  moveInDate: z.string().nullable(),
  expectedDuration: z.string().nullable(),
  budgetRange: z.string().nullable(),
  additionalNotes: z.string().nullable(),
  internalNotes: z.string().nullable().default(null),
  leadStatus: z.enum(LEAD_STATUSES),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type LeadRecord = z.infer<typeof leadRecordSchema>;

export const leadUpdateInputSchema = z
  .object({
    leadStatus: z.enum(LEAD_STATUSES).optional(),
    internalNotes: z
      .string()
      .trim()
      .max(2000, "Internal notes must be 2,000 characters or fewer.")
      .transform((value) => (value.length === 0 ? null : value))
      .nullable()
      .optional(),
  })
  .refine(
    (data) =>
      data.leadStatus !== undefined || data.internalNotes !== undefined,
    { message: "Provide a lead status or internal note to update." },
  );

export type LeadUpdateInput = z.infer<typeof leadUpdateInputSchema>;
