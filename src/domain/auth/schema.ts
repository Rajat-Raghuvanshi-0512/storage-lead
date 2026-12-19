import { z } from "zod";

export const AGENCY_ROLES = [
  "agency_owner",
  "agency_admin",
  "agency_member",
] as const;

export const BUSINESS_ROLES = ["business_admin", "business_staff"] as const;

export const INVITABLE_ROLES = [
  "agency_admin",
  "agency_member",
  "business_admin",
  "business_staff",
] as const;

export type AgencyRole = (typeof AGENCY_ROLES)[number];
export type BusinessRole = (typeof BUSINESS_ROLES)[number];
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

export const signUpInputSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(120),
  email: z
    .email("Please enter a valid work email address.")
    .transform((v) => v.trim().toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  agencyName: z
    .string()
    .trim()
    .min(2, "Agency name must be at least 2 characters.")
    .max(160)
    .optional(),
  inviteToken: z.string().trim().min(24).max(128).optional(),
});

export type SignUpInput = z.infer<typeof signUpInputSchema>;

export const signInInputSchema = z.object({
  email: z
    .email("Please enter a valid email address.")
    .transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1, "Please enter your password.").max(128),
});

export type SignInInput = z.infer<typeof signInInputSchema>;

export const createBusinessInputSchema = z.object({
  agencyId: z.uuid(),
  name: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters.")
    .max(160),
  contactEmail: z
    .email("Please enter a valid business contact email.")
    .transform((v) => v.trim().toLowerCase()),
  timezone: z.string().trim().min(2).max(64).default("Europe/London"),
  defaultLocale: z.string().trim().min(2).max(16).default("en-GB"),
  defaultCurrency: z.string().trim().length(3).default("GBP"),
  firstLocationName: z
    .string()
    .trim()
    .min(2, "Primary location name must be at least 2 characters.")
    .max(160)
    .default("Main Site"),
  firstLocationAddress: z
    .string()
    .trim()
    .max(240)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type CreateBusinessInput = z.infer<typeof createBusinessInputSchema>;

export const updateBusinessInputSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    contactEmail: z
      .email()
      .transform((v) => v.trim().toLowerCase())
      .optional(),
    timezone: z.string().trim().min(2).max(64).optional(),
    monthlyConversationLimit: z.number().int().min(1).max(100000).optional(),
    archived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one business field to update.",
  });

export const createLocationInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Location name must be at least 2 characters.")
    .max(160),
  addressSummary: z
    .string()
    .trim()
    .max(240)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  timezone: z.string().trim().min(2).max(64).default("Europe/London"),
});

export const createInvitationInputSchema = z
  .object({
    agencyId: z.uuid(),
    businessId: z.uuid().nullable().optional().transform((v) => v ?? null),
    email: z
      .email("Please enter a valid recipient email.")
      .transform((v) => v.trim().toLowerCase()),
    role: z.enum(INVITABLE_ROLES),
  })
  .superRefine((data, ctx) => {
    const isBusinessRole =
      data.role === "business_admin" || data.role === "business_staff";
    if (isBusinessRole && !data.businessId) {
      ctx.addIssue({
        code: "custom",
        path: ["businessId"],
        message: "Select a storage business for operator invitations.",
      });
    }
    if (!isBusinessRole && data.businessId) {
      ctx.addIssue({
        code: "custom",
        path: ["businessId"],
        message: "Agency team invitations must not be bound to a single business.",
      });
    }
  });

export type CreateInvitationInput = z.infer<typeof createInvitationInputSchema>;
