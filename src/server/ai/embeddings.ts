import "server-only";
import OpenAI from "openai";
import { getAiRuntimeMode, parseServerEnv } from "@/server/env";

export const EMBEDDING_MODEL = "text-embedding-3-small";
export const EMBEDDING_DIMENSIONS = 1536;

export interface EmbeddingProvider {
  embedTexts(texts: string[]): Promise<Array<number[] | null>>;
}

/**
 * Generates 1536-dimensional embeddings using OpenAI `text-embedding-3-small`
 * when OPENAI_API_KEY is configured. Returns nulls cleanly in Deterministic Demo Mode
 * or on transient provider failures so lexical retrieval remains uninterrupted.
 */
export async function generateEmbeddings(
  texts: string[],
  options?: {
    envOverride?: Record<string, string | undefined>;
    providerOverride?: EmbeddingProvider;
  },
): Promise<Array<number[] | null>> {
  if (texts.length === 0) return [];

  if (options?.providerOverride) {
    try {
      return await options.providerOverride.embedTexts(texts);
    } catch {
      return texts.map(() => null);
    }
  }

  if (getAiRuntimeMode(options?.envOverride) !== "live_openai") {
    return texts.map(() => null);
  }

  try {
    const env = parseServerEnv(options?.envOverride);
    const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
    const response = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: texts,
      dimensions: EMBEDDING_DIMENSIONS,
    });

    return texts.map((_, index) => {
      const item = response.data.find((entry) => entry.index === index);
      return item?.embedding ?? null;
    });
  } catch {
    return texts.map(() => null);
  }
}

export async function generateQueryEmbedding(
  query: string,
  options?: {
    envOverride?: Record<string, string | undefined>;
    providerOverride?: EmbeddingProvider;
  },
): Promise<number[] | null> {
  const results = await generateEmbeddings([query], options);
  return results[0] ?? null;
}
