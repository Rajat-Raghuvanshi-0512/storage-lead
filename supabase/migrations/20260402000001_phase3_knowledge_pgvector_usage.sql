-- StorageLead AI — Phase 3 Migration
-- Adds pgvector HNSW index + tenant-scoped semantic search RPC,
-- knowledge indexing metadata, lead internal notes, and monthly conversation limits.
-- Non-destructive and idempotent.

alter table public.businesses
  add column if not exists monthly_conversation_limit integer not null default 500
    check (monthly_conversation_limit between 1 and 100000);

alter table public.leads
  add column if not exists internal_notes text null;

alter table public.knowledge_sources
  add column if not exists last_indexed_at timestamptz null;

-- Backfill last_indexed_at for already seeded approved sources
update public.knowledge_sources
set last_indexed_at = coalesce(last_indexed_at, created_at)
where status = 'approved' and last_indexed_at is null;

-- pgvector cosine-distance HNSW index for fast tenant-filtered semantic retrieval
create index if not exists idx_knowledge_chunks_embedding_hnsw
  on public.knowledge_chunks
  using hnsw (embedding vector_cosine_ops);

-- Tenant-scoped semantic similarity RPC.
-- Strictly filters by p_business_id, approved status, active flag, and optional location scope.
create or replace function public.match_approved_knowledge_chunks(
  p_business_id uuid,
  p_location_id uuid,
  p_query_embedding vector(1536),
  p_match_count integer default 5
)
returns table (
  id uuid,
  agency_id uuid,
  business_id uuid,
  location_id uuid,
  knowledge_source_id uuid,
  source_title text,
  content text,
  similarity double precision
)
language sql
stable
as $$
  select
    kc.id,
    kc.agency_id,
    kc.business_id,
    kc.location_id,
    kc.knowledge_source_id,
    ks.title as source_title,
    kc.content,
    1 - (kc.embedding <=> p_query_embedding) as similarity
  from public.knowledge_chunks kc
  inner join public.knowledge_sources ks
    on ks.id = kc.knowledge_source_id
  where kc.business_id = p_business_id
    and ks.business_id = p_business_id
    and ks.status = 'approved'
    and ks.is_active = true
    and kc.embedding is not null
    and (p_location_id is null or kc.location_id is null or kc.location_id = p_location_id)
  order by kc.embedding <=> p_query_embedding asc
  limit greatest(1, least(coalesce(p_match_count, 5), 10));
$$;
