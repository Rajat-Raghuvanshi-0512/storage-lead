-- StorageLead AI — Phase 2 Initial Multi-Tenant Core Schema
-- Safe to run on a fresh Supabase PostgreSQL project.
-- RLS is enabled on every tenant-owned table so anon browser keys cannot read/write directly.
-- User-scoped RLS policies for authenticated agencies & operators are added in Phase 4.

create extension if not exists pgcrypto;
create extension if not exists vector;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Agencies
create table if not exists public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  slug text not null unique check (char_length(slug) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Storage-operator businesses (owned by an agency)
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  contact_email text not null,
  timezone text not null default 'Europe/London',
  default_locale text not null default 'en-GB',
  default_currency text not null default 'GBP' check (char_length(default_currency) = 3),
  is_demo boolean not null default false,
  archived_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_businesses_agency_id on public.businesses(agency_id);

-- 3. Storage locations (owned by a business)
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  address_summary text null,
  timezone text not null default 'Europe/London',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_locations_business_id on public.locations(business_id);
create index if not exists idx_locations_agency_id on public.locations(agency_id);

-- 4. Public website widgets
create table if not exists public.widgets (
  id uuid primary key default gen_random_uuid(),
  public_widget_id text not null unique check (char_length(public_widget_id) between 8 and 64),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid null references public.locations(id) on delete set null,
  assistant_name text not null check (char_length(assistant_name) between 1 and 80),
  welcome_message text not null check (char_length(welcome_message) between 1 and 400),
  suggested_questions jsonb not null default '[]'::jsonb,
  primary_color text not null default '#3878EE' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  logo_url text null,
  allowed_origins text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_widgets_business_id on public.widgets(business_id);
create index if not exists idx_widgets_public_id on public.widgets(public_widget_id);

-- 5. Approved knowledge sources (FAQs, policies, location info)
create table if not exists public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid null references public.locations(id) on delete set null,
  source_type text not null check (source_type in ('faq', 'policy', 'location_info', 'website_import')),
  title text not null check (char_length(title) between 1 and 200),
  content text not null check (char_length(content) between 1 and 20000),
  source_url text null,
  status text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  is_active boolean not null default true,
  imported_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_knowledge_sources_business_active
  on public.knowledge_sources(business_id, status, is_active);

-- 6. Knowledge chunks (with pgvector column ready for Phase 3 semantic retrieval)
create table if not exists public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid null references public.locations(id) on delete set null,
  knowledge_source_id uuid not null references public.knowledge_sources(id) on delete cascade,
  chunk_index integer not null default 0 check (chunk_index >= 0),
  content text not null,
  embedding vector(1536) null,
  created_at timestamptz not null default now()
);

create index if not exists idx_knowledge_chunks_business_id on public.knowledge_chunks(business_id);
create index if not exists idx_knowledge_chunks_source_id on public.knowledge_chunks(knowledge_source_id);

-- 7. Conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid null references public.locations(id) on delete set null,
  widget_id uuid not null references public.widgets(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'lead_captured', 'handoff_requested', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_business_id on public.conversations(business_id, created_at desc);

-- 8. Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  role text not null check (role in ('visitor', 'assistant', 'system')),
  content text not null,
  source_references jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_id on public.messages(conversation_id, created_at asc);
create index if not exists idx_messages_business_id on public.messages(business_id);

-- 9. Storage-specific Leads
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid null references public.locations(id) on delete set null,
  source_widget_id uuid null references public.widgets(id) on delete set null,
  conversation_id uuid null references public.conversations(id) on delete set null,
  visitor_name text null,
  email text null,
  phone text null,
  preferred_contact_method text null check (preferred_contact_method in ('email', 'phone', 'either')),
  consent_to_contact boolean not null default false,
  consent_timestamp timestamptz null,
  storage_requirement text null check (
    storage_requirement in (
      'household_goods',
      'business_stock',
      'vehicle',
      'student_storage',
      'archive_documents',
      'other'
    )
  ),
  property_or_space_size text null,
  move_in_date text null,
  expected_duration text null,
  budget_range text null,
  additional_notes text null,
  lead_status text not null default 'new' check (
    lead_status in ('new', 'contacted', 'qualified', 'closed', 'not_a_fit')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_business_created on public.leads(business_id, created_at desc);
create index if not exists idx_leads_agency_id on public.leads(agency_id);

-- 10. Notification destinations
create table if not exists public.notification_destinations (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid null references public.locations(id) on delete set null,
  channel text not null default 'email' check (channel in ('email')),
  recipient_email text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_notification_destinations_business
  on public.notification_destinations(business_id, is_active);

-- 11. Usage events (cost & volume metering from Day 1)
create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid null references public.locations(id) on delete set null,
  conversation_id uuid null references public.conversations(id) on delete set null,
  event_type text not null check (event_type in ('chat_turn', 'lead_captured', 'notification_sent')),
  runtime_mode text not null check (runtime_mode in ('live_openai', 'deterministic_demo', 'resend', 'dev_log')),
  model text null,
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_usage_events_business_created on public.usage_events(business_id, created_at desc);

-- Updated-at triggers
drop trigger if exists trg_agencies_updated_at on public.agencies;
create trigger trg_agencies_updated_at before update on public.agencies
  for each row execute function public.set_updated_at();

drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_locations_updated_at on public.locations;
create trigger trg_locations_updated_at before update on public.locations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_widgets_updated_at on public.widgets;
create trigger trg_widgets_updated_at before update on public.widgets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_knowledge_sources_updated_at on public.knowledge_sources;
create trigger trg_knowledge_sources_updated_at before update on public.knowledge_sources
  for each row execute function public.set_updated_at();

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

-- Enable PostgreSQL Row Level Security (RLS) on all tenant-owned tables.
-- With no permissive anon policies, direct browser/anon PostgREST access is denied by default.
alter table public.agencies enable row level security;
alter table public.businesses enable row level security;
alter table public.locations enable row level security;
alter table public.widgets enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.leads enable row level security;
alter table public.notification_destinations enable row level security;
alter table public.usage_events enable row level security;
