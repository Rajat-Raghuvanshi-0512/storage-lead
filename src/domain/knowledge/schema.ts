import { z } from "zod";

export const KNOWLEDGE_SOURCE_TYPES = [
  "faq",
  "policy",
  "location_info",
  "website_import",
] as const;

export const KNOWLEDGE_SOURCE_STATUSES = [
  "draft",
  "approved",
  "archived",
] as const;

export type KnowledgeSourceType = (typeof KNOWLEDGE_SOURCE_TYPES)[number];
export type KnowledgeSourceStatus = (typeof KNOWLEDGE_SOURCE_STATUSES)[number];

export const knowledgeSourceSchema = z.object({
  id: z.uuid(),
  agencyId: z.uuid(),
  businessId: z.uuid(),
  locationId: z.uuid().nullable().default(null),
  sourceType: z.enum(KNOWLEDGE_SOURCE_TYPES),
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(20000),
  sourceUrl: z.url().nullable().default(null),
  status: z.enum(KNOWLEDGE_SOURCE_STATUSES).default("draft"),
  isActive: z.boolean().default(true),
  importedAt: z.iso.datetime().nullable().default(null),
  lastIndexedAt: z.iso.datetime().nullable().default(null),
  chunkCount: z.number().int().nonnegative().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type KnowledgeSource = z.infer<typeof knowledgeSourceSchema>;

export const knowledgeSourceCreateInputSchema = z.object({
  sourceType: z.enum(["faq", "policy", "location_info"]).default("faq"),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(200, "Title must be 200 characters or fewer."),
  content: z
    .string()
    .trim()
    .min(10, "Content must be at least 10 characters.")
    .max(20000, "Content must be 20,000 characters or fewer."),
  locationId: z.uuid().nullable().optional().transform((v) => v ?? null),
  status: z.enum(["draft", "approved"]).default("approved"),
  isActive: z.boolean().default(true),
});

export type KnowledgeSourceCreateInput = z.infer<
  typeof knowledgeSourceCreateInputSchema
>;

export const knowledgeSourceUpdateInputSchema = z
  .object({
    sourceType: z.enum(["faq", "policy", "location_info"]).optional(),
    title: z.string().trim().min(3).max(200).optional(),
    content: z.string().trim().min(10).max(20000).optional(),
    locationId: z.uuid().nullable().optional(),
    status: z.enum(KNOWLEDGE_SOURCE_STATUSES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update.",
  });

export type KnowledgeSourceUpdateInput = z.infer<
  typeof knowledgeSourceUpdateInputSchema
>;

export const knowledgeChunkReferenceSchema = z.object({
  chunkId: z.uuid(),
  sourceId: z.uuid(),
  sourceTitle: z.string().min(1).max(200),
  excerpt: z.string().max(400),
});

export type KnowledgeChunkReference = z.infer<
  typeof knowledgeChunkReferenceSchema
>;
