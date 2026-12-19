import { z } from "zod";

export const USER_ROLES = [
  "platform_admin",
  "agency_owner",
  "agency_admin",
  "agency_member",
  "business_admin",
  "business_staff",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const userRoleSchema = z.enum(USER_ROLES);

/**
 * Explicit tenant scope resolved on the server.
 * Never construct this directly from untrusted browser payloads.
 */
export const tenantScopeSchema = z.object({
  agencyId: z.uuid(),
  businessId: z.uuid(),
  locationId: z.uuid().nullable().optional(),
});

export type TenantScope = z.infer<typeof tenantScopeSchema>;

export const agencySchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(100),
  createdAt: z.iso.datetime(),
});

export type Agency = z.infer<typeof agencySchema>;

export const businessSchema = z.object({
  id: z.uuid(),
  agencyId: z.uuid(),
  name: z.string().min(1).max(160),
  contactEmail: z.email(),
  timezone: z.string().min(1).max(64).default("Europe/London"),
  defaultLocale: z.string().min(2).max(16).default("en-GB"),
  defaultCurrency: z.string().length(3).default("GBP"),
  monthlyConversationLimit: z.number().int().min(1).max(100000).default(500),
  isDemo: z.boolean().default(false),
  archivedAt: z.iso.datetime().nullable().default(null),
  createdAt: z.iso.datetime(),
});

export type Business = z.infer<typeof businessSchema>;

export const locationSchema = z.object({
  id: z.uuid(),
  agencyId: z.uuid(),
  businessId: z.uuid(),
  name: z.string().min(1).max(160),
  addressSummary: z.string().max(240).nullable().default(null),
  timezone: z.string().min(1).max(64).default("Europe/London"),
  isActive: z.boolean().default(true),
  createdAt: z.iso.datetime(),
});

export type Location = z.infer<typeof locationSchema>;

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Colour must be a 6-digit hex code such as #2563EB");

export const widgetConfigSchema = z.object({
  id: z.uuid(),
  publicWidgetId: z.string().min(8).max(64),
  agencyId: z.uuid(),
  businessId: z.uuid(),
  locationId: z.uuid().nullable().default(null),
  assistantName: z.string().min(1).max(80),
  welcomeMessage: z.string().min(1).max(400),
  suggestedQuestions: z.array(z.string().min(1).max(160)).max(6).default([]),
  primaryColor: hexColorSchema.default("#3878EE"),
  logoUrl: z.url().nullable().default(null),
  allowedOrigins: z.array(z.string().min(1).max(255)).default([]),
  isActive: z.boolean().default(true),
});

export type WidgetConfig = z.infer<typeof widgetConfigSchema>;
