import "server-only";
import type { SeededKnowledgeChunk } from "@/domain/demo/seed-data";
import type { KnowledgeChunkReference } from "@/domain/knowledge/schema";
import {
  generateQueryEmbedding,
  type EmbeddingProvider,
} from "@/server/ai/embeddings";
import type { AppRepository } from "@/server/repository/types";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "at",
  "be",
  "can",
  "do",
  "for",
  "from",
  "have",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "our",
  "please",
  "the",
  "there",
  "this",
  "to",
  "we",
  "what",
  "when",
  "where",
  "which",
  "with",
  "you",
  "your",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

export interface RetrievedKnowledgeResult {
  chunks: SeededKnowledgeChunk[];
  references: KnowledgeChunkReference[];
  strategy: "hybrid_pgvector" | "lexical";
}

/**
 * Retrieves approved, active knowledge strictly scoped to the server-resolved
 * businessId (and optional locationId). Uses pgvector cosine similarity when
 * embeddings are available and merges cleanly with deterministic lexical scoring.
 */
export async function retrieveApprovedKnowledge(params: {
  repository: AppRepository;
  businessId: string;
  locationId?: string | null;
  query: string;
  limit?: number;
  envOverride?: Record<string, string | undefined>;
  embeddingProviderOverride?: EmbeddingProvider;
}): Promise<RetrievedKnowledgeResult> {
  const {
    repository,
    businessId,
    locationId,
    query,
    limit = 3,
    envOverride,
    embeddingProviderOverride,
  } = params;

  let vectorChunks: Array<SeededKnowledgeChunk & { similarity: number }> = [];
  let strategy: "hybrid_pgvector" | "lexical" = "lexical";

  const queryEmbedding = await generateQueryEmbedding(query, {
    envOverride,
    providerOverride: embeddingProviderOverride,
  });

  if (queryEmbedding && repository.matchApprovedChunksByVector) {
    try {
      const rawVectorMatches = await repository.matchApprovedChunksByVector({
        businessId,
        locationId: locationId ?? null,
        queryEmbedding,
        limit,
      });

      // Defense-in-depth tenant assertion + minimum semantic relevance threshold
      vectorChunks = rawVectorMatches.filter(
        (chunk) =>
          chunk.businessId === businessId && chunk.similarity >= 0.45,
      );
      if (vectorChunks.length > 0) {
        strategy = "hybrid_pgvector";
      }
    } catch {
      vectorChunks = [];
    }
  }

  const candidateChunks = await repository.listApprovedChunksForBusiness(
    businessId,
    locationId,
  );

  // Defense-in-depth tenant assertion: never allow cross-business chunks through
  const tenantScopedChunks = candidateChunks.filter(
    (chunk) => chunk.businessId === businessId,
  );

  const queryTokens = tokenize(query);
  const normalizedQuery = query.toLowerCase();

  const lexicalScored =
    queryTokens.length === 0
      ? []
      : tenantScopedChunks
          .map((chunk) => {
            const normalizedContent = chunk.content.toLowerCase();
            const normalizedTitle = chunk.sourceTitle.toLowerCase();
            const contentTokens = new Set(tokenize(chunk.content));

            let score = 0;
            for (const token of queryTokens) {
              if (normalizedTitle.includes(token)) {
                score += 3;
              }
              if (contentTokens.has(token)) {
                score += 2;
              } else if (token.length >= 4 && normalizedContent.includes(token)) {
                score += 1;
              }
            }

            if (
              normalizedQuery.includes("bristol harbour") &&
              normalizedTitle.includes("bristol harbour")
            ) {
              score += 5;
            }
            if (
              normalizedQuery.includes("bath road") &&
              normalizedTitle.includes("bath road")
            ) {
              score += 5;
            }

            return { chunk, score };
          })
          .filter((entry) => entry.score >= 3)
          .sort((a, b) => b.score - a.score);

  // Merge vector matches first (when present), then top lexical matches without duplicates
  const merged: SeededKnowledgeChunk[] = [];
  const seenIds = new Set<string>();

  for (const match of vectorChunks) {
    if (!seenIds.has(match.id)) {
      seenIds.add(match.id);
      merged.push(match);
    }
  }

  for (const entry of lexicalScored) {
    if (merged.length >= limit) break;
    if (!seenIds.has(entry.chunk.id)) {
      seenIds.add(entry.chunk.id);
      merged.push(entry.chunk);
    }
  }

  const finalChunks = merged.slice(0, limit);
  const references: KnowledgeChunkReference[] = finalChunks.map((chunk) => ({
    chunkId: chunk.id,
    sourceId: chunk.sourceId,
    sourceTitle: chunk.sourceTitle,
    excerpt: chunk.content.replace(`${chunk.sourceTitle}\n`, "").slice(0, 220),
  }));

  return { chunks: finalChunks, references, strategy };
}
