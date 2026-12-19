import { z } from "zod";

export const notificationDestinationSchema = z.object({
  id: z.uuid(),
  agencyId: z.uuid(),
  businessId: z.uuid(),
  locationId: z.uuid().nullable(),
  channel: z.literal("email"),
  recipientEmail: z.email(),
  isActive: z.boolean(),
  createdAt: z.iso.datetime(),
});

export type NotificationDestination = z.infer<
  typeof notificationDestinationSchema
>;

export const notificationDestinationCreateSchema = z.object({
  recipientEmail: z
    .email("Please enter a valid notification email address.")
    .transform((v) => v.trim().toLowerCase()),
  locationId: z.uuid().nullable().optional().transform((v) => v ?? null),
});

export type NotificationDestinationCreateInput = z.infer<
  typeof notificationDestinationCreateSchema
>;

export const notificationDestinationToggleSchema = z.object({
  isActive: z.boolean(),
});

export const usageLimitUpdateSchema = z.object({
  monthlyConversationLimit: z
    .number()
    .int("Limit must be a whole number.")
    .min(1, "Monthly conversation limit must be at least 1.")
    .max(100000, "Monthly conversation limit cannot exceed 100,000."),
});

export type UsageLimitUpdateInput = z.infer<typeof usageLimitUpdateSchema>;

export interface BusinessUsageSummary {
  monthLabel: string;
  conversationsThisMonth: number;
  monthlyConversationLimit: number;
  remainingConversations: number;
  limitReached: boolean;
  chatTurnsThisMonth: number;
  leadsCapturedThisMonth: number;
  inputTokensThisMonth: number;
  outputTokensThisMonth: number;
  estimatedAiCostUsd: number;
}
