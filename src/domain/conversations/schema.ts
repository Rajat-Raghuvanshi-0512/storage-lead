import { z } from "zod";
import { knowledgeChunkReferenceSchema } from "@/domain/knowledge/schema";

export const MESSAGE_ROLES = ["visitor", "assistant", "system"] as const;
export type MessageRole = (typeof MESSAGE_ROLES)[number];

export const CONVERSATION_STATUSES = [
  "active",
  "lead_captured",
  "handoff_requested",
  "closed",
] as const;
export type ConversationStatus = (typeof CONVERSATION_STATUSES)[number];

export const conversationMessageInputSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Please enter a message.")
    .max(2000, "Messages must be 2,000 characters or fewer."),
  conversationId: z.uuid().nullable().optional(),
});

export type ConversationMessageInput = z.infer<
  typeof conversationMessageInputSchema
>;

export const messageRecordSchema = z.object({
  id: z.uuid(),
  conversationId: z.uuid(),
  businessId: z.uuid(),
  role: z.enum(MESSAGE_ROLES),
  content: z.string(),
  sourceReferences: z.array(knowledgeChunkReferenceSchema).default([]),
  createdAt: z.iso.datetime(),
});

export type MessageRecord = z.infer<typeof messageRecordSchema>;

export const conversationRecordSchema = z.object({
  id: z.uuid(),
  agencyId: z.uuid(),
  businessId: z.uuid(),
  locationId: z.uuid().nullable(),
  widgetId: z.uuid(),
  status: z.enum(CONVERSATION_STATUSES),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type ConversationRecord = z.infer<typeof conversationRecordSchema>;
