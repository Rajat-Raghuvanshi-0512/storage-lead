import "server-only";
import {
  knowledgeSourceCreateInputSchema,
  knowledgeSourceUpdateInputSchema,
  type KnowledgeSource,
} from "@/domain/knowledge/schema";
import {
  generateEmbeddings,
  type EmbeddingProvider,
} from "@/server/ai/embeddings";
import { chunkKnowledgeContent } from "@/server/knowledge/chunking";
import type { AppRepository } from "@/server/repository/types";
import { ServiceHttpError } from "@/server/services/widget-chat";

async function indexSourceChunks(params: {
  source: KnowledgeSource;
  repository: AppRepository;
  envOverride?: Record<string, string | undefined>;
  embeddingProviderOverride?: EmbeddingProvider;
}): Promise<{ chunkCount: number; embeddedCount: number }> {
  const { source, repository, envOverride, embeddingProviderOverride } = params;

  const chunkTexts = chunkKnowledgeContent(source.title, source.content);
  const embeddings = await generateEmbeddings(chunkTexts, {
    envOverride,
    providerOverride: embeddingProviderOverride,
  });

  const indexedChunks = chunkTexts.map((content, chunkIndex) => ({
    chunkIndex,
    content,
    embedding: embeddings[chunkIndex] ?? null,
  }));

  const chunkCount = await repository.replaceChunksForSource({
    agencyId: source.agencyId,
    businessId: source.businessId,
    locationId: source.locationId,
    sourceId: source.id,
    sourceTitle: source.title,
    chunks: indexedChunks,
  });

  const embeddedCount = indexedChunks.filter((c) => c.embedding !== null).length;
  return { chunkCount, embeddedCount };
}

export async function createAndIndexKnowledgeSource(params: {
  businessId: string;
  rawInput: unknown;
  repository: AppRepository;
  envOverride?: Record<string, string | undefined>;
  embeddingProviderOverride?: EmbeddingProvider;
}) {
  const {
    businessId,
    rawInput,
    repository,
    envOverride,
    embeddingProviderOverride,
  } = params;

  const parsed = knowledgeSourceCreateInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ServiceHttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid knowledge source input.",
    );
  }

  const business = await repository.getBusinessById(businessId);
  if (!business) {
    throw new ServiceHttpError(404, "Business not found.");
  }

  if (parsed.data.locationId) {
    const locations = await repository.listLocationsForBusiness(businessId);
    const validLoc = locations.some((loc) => loc.id === parsed.data.locationId);
    if (!validLoc) {
      throw new ServiceHttpError(
        403,
        "Selected location does not belong to this business.",
      );
    }
  }

  const created = await repository.createKnowledgeSource({
    agencyId: business.agencyId,
    businessId: business.id,
    locationId: parsed.data.locationId,
    sourceType: parsed.data.sourceType,
    title: parsed.data.title,
    content: parsed.data.content,
    status: parsed.data.status,
    isActive: parsed.data.isActive,
  });

  const { chunkCount, embeddedCount } = await indexSourceChunks({
    source: created,
    repository,
    envOverride,
    embeddingProviderOverride,
  });

  const refreshed = await repository.getKnowledgeSourceForBusiness(
    businessId,
    created.id,
  );

  return {
    source: refreshed ?? { ...created, chunkCount },
    chunkCount,
    embeddedCount,
  };
}

export async function updateAndOptionallyReindexKnowledgeSource(params: {
  businessId: string;
  sourceId: string;
  rawInput: unknown;
  repository: AppRepository;
  envOverride?: Record<string, string | undefined>;
  embeddingProviderOverride?: EmbeddingProvider;
}) {
  const {
    businessId,
    sourceId,
    rawInput,
    repository,
    envOverride,
    embeddingProviderOverride,
  } = params;

  const parsed = knowledgeSourceUpdateInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ServiceHttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid knowledge source update.",
    );
  }

  const existing = await repository.getKnowledgeSourceForBusiness(
    businessId,
    sourceId,
  );
  if (!existing) {
    throw new ServiceHttpError(
      404,
      "Knowledge source not found for this business.",
    );
  }

  if (parsed.data.locationId) {
    const locations = await repository.listLocationsForBusiness(businessId);
    const validLoc = locations.some((loc) => loc.id === parsed.data.locationId);
    if (!validLoc) {
      throw new ServiceHttpError(
        403,
        "Selected location does not belong to this business.",
      );
    }
  }

  const updated = await repository.updateKnowledgeSource(
    businessId,
    sourceId,
    parsed.data,
  );
  if (!updated) {
    throw new ServiceHttpError(404, "Knowledge source not found.");
  }

  const contentChanged =
    parsed.data.title !== undefined ||
    parsed.data.content !== undefined ||
    parsed.data.locationId !== undefined;

  let reindexed = false;
  let embeddedCount = 0;

  if (contentChanged) {
    const indexResult = await indexSourceChunks({
      source: updated,
      repository,
      envOverride,
      embeddingProviderOverride,
    });
    reindexed = true;
    embeddedCount = indexResult.embeddedCount;
  }

  const refreshed = await repository.getKnowledgeSourceForBusiness(
    businessId,
    sourceId,
  );

  return {
    source: refreshed ?? updated,
    reindexed,
    embeddedCount,
  };
}

export async function reindexBusinessKnowledgeSource(params: {
  businessId: string;
  sourceId: string;
  repository: AppRepository;
  envOverride?: Record<string, string | undefined>;
  embeddingProviderOverride?: EmbeddingProvider;
}) {
  const {
    businessId,
    sourceId,
    repository,
    envOverride,
    embeddingProviderOverride,
  } = params;

  const source = await repository.getKnowledgeSourceForBusiness(
    businessId,
    sourceId,
  );
  if (!source) {
    throw new ServiceHttpError(
      404,
      "Knowledge source not found for this business.",
    );
  }

  const { chunkCount, embeddedCount } = await indexSourceChunks({
    source,
    repository,
    envOverride,
    embeddingProviderOverride,
  });

  const refreshed = await repository.getKnowledgeSourceForBusiness(
    businessId,
    sourceId,
  );

  return {
    source: refreshed ?? { ...source, chunkCount },
    chunkCount,
    embeddedCount,
  };
}
