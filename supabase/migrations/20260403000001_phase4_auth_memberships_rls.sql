-- StorageLead AI — Phase 4 Migration
-- Adds profiles, agency_memberships, business_memberships, invitations, audit_logs,
-- automatic auth.users -> profiles trigger, and full tenant-scoped PostgreSQL RLS policies.

-- 1. User profiles linked 1:1 to Supabase Auth users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text null,
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles(lower(email));

-- Keep profiles synced on new Supabase Auth user creation
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. Agency memberships (user can belong to one or more agencies)
create table if not exists public.agency_memberships (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('agency_owner', 'agency_admin', 'agency_member')),
  created_at timestamptz not null default now(),
  unique (agency_id, user_id)
);

create index if not exists idx_agency_memberships_user on public.agency_memberships(user_id);
create index if not exists idx_agency_memberships_agency on public.agency_memberships(agency_id);

-- 3. Business / operator memberships (restricted to one specific storage business)
create table if not exists public.business_memberships (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('business_admin', 'business_staff')),
  created_at timestamptz not null default now(),
  unique (business_id, user_id)
);

create index if not exists idx_business_memberships_user on public.business_memberships(user_id);
create index if not exists idx_business_memberships_business on public.business_memberships(business_id);

-- 4. Invitations for agency team & restricted storage-operator users
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (char_length(token) >= 24),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  business_id uuid null references public.businesses(id) on delete cascade,
  email text not null,
  role text not null check (
    role in ('agency_admin', 'agency_member', 'business_admin', 'business_staff')
  ),
  invited_by_user_id uuid null references public.profiles(id) on delete set null,
  accepted_at timestamptz null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_invitations_agency on public.invitations(agency_id);
create index if not exists idx_invitations_email on public.invitations(lower(email));

-- 5. Audit logs for sensitive administrative, membership, and export actions
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid null references public.profiles(id) on delete set null,
  agency_id uuid null references public.agencies(id) on delete set null,
  business_id uuid null references public.businesses(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_agency_created on public.audit_logs(agency_id, created_at desc);
create index if not exists idx_audit_logs_business_created on public.audit_logs(business_id, created_at desc);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Enable RLS on all new tables
alter table public.profiles enable row level security;
alter table public.agency_memberships enable row level security;
alter table public.business_memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.audit_logs enable row level security;

-- Explicit grants (maintain zero anon table exposure)
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ============================================================================
-- PostgreSQL Row Level Security (RLS) Authorization Helper Functions
-- SECURITY DEFINER + fixed search_path avoids recursive RLS policy lookups.
-- ============================================================================

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.is_platform_admin = true
  );
$$;

create or replace function public.is_agency_member(p_agency_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
    or exists (
      select 1 from public.agency_memberships am
      where am.agency_id = p_agency_id
        and am.user_id = auth.uid()
    );
$$;

create or replace function public.is_agency_admin(p_agency_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
    or exists (
      select 1 from public.agency_memberships am
      where am.agency_id = p_agency_id
        and am.user_id = auth.uid()
        and am.role in ('agency_owner', 'agency_admin')
    );
$$;

create or replace function public.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.business_memberships bm
    where bm.business_id = p_business_id
      and bm.user_id = auth.uid()
  );
$$;

create or replace function public.is_business_admin(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.business_memberships bm
    where bm.business_id = p_business_id
      and bm.user_id = auth.uid()
      and bm.role = 'business_admin'
  );
$$;

create or replace function public.can_access_business(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
    or public.is_business_member(p_business_id)
    or exists (
      select 1
      from public.businesses b
      inner join public.agency_memberships am
        on am.agency_id = b.agency_id
      where b.id = p_business_id
        and am.user_id = auth.uid()
    );
$$;

create or replace function public.can_manage_business(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
    or public.is_business_admin(p_business_id)
    or exists (
      select 1
      from public.businesses b
      inner join public.agency_memberships am
        on am.agency_id = b.agency_id
      where b.id = p_business_id
        and am.user_id = auth.uid()
    );
$$;

grant execute on function public.is_platform_admin() to authenticated, service_role;
grant execute on function public.is_agency_member(uuid) to authenticated, service_role;
grant execute on function public.is_agency_admin(uuid) to authenticated, service_role;
grant execute on function public.is_business_member(uuid) to authenticated, service_role;
grant execute on function public.is_business_admin(uuid) to authenticated, service_role;
grant execute on function public.can_access_business(uuid) to authenticated, service_role;
grant execute on function public.can_manage_business(uuid) to authenticated, service_role;

-- ============================================================================
-- RLS Policies (idempotent drop-and-create per tenant table)
-- ============================================================================

-- profiles
drop policy if exists "profiles_select_own_or_coworker" on public.profiles;
create policy "profiles_select_own_or_coworker" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1 from public.agency_memberships my_am
      inner join public.agency_memberships other_am on other_am.agency_id = my_am.agency_id
      where my_am.user_id = auth.uid() and other_am.user_id = profiles.id
    )
    or exists (
      select 1 from public.agency_memberships my_am
      inner join public.business_memberships bm on bm.agency_id = my_am.agency_id
      where my_am.user_id = auth.uid() and bm.user_id = profiles.id
    )
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and is_platform_admin = (select p.is_platform_admin from public.profiles p where p.id = auth.uid()));

-- agencies
drop policy if exists "agencies_select_member" on public.agencies;
create policy "agencies_select_member" on public.agencies
  for select to authenticated
  using (public.is_agency_member(id));

drop policy if exists "agencies_update_admin" on public.agencies;
create policy "agencies_update_admin" on public.agencies
  for update to authenticated
  using (public.is_agency_admin(id))
  with check (public.is_agency_admin(id));

-- agency_memberships
drop policy if exists "agency_memberships_select" on public.agency_memberships;
create policy "agency_memberships_select" on public.agency_memberships
  for select to authenticated
  using (user_id = auth.uid() or public.is_agency_member(agency_id));

drop policy if exists "agency_memberships_manage_admin" on public.agency_memberships;
create policy "agency_memberships_manage_admin" on public.agency_memberships
  for all to authenticated
  using (public.is_agency_admin(agency_id))
  with check (public.is_agency_admin(agency_id));

-- businesses
drop policy if exists "businesses_select_authorized" on public.businesses;
create policy "businesses_select_authorized" on public.businesses
  for select to authenticated
  using (public.can_access_business(id));

drop policy if exists "businesses_insert_agency_member" on public.businesses;
create policy "businesses_insert_agency_member" on public.businesses
  for insert to authenticated
  with check (public.is_agency_member(agency_id));

drop policy if exists "businesses_update_manager" on public.businesses;
create policy "businesses_update_manager" on public.businesses
  for update to authenticated
  using (public.can_manage_business(id))
  with check (public.can_manage_business(id));

-- business_memberships
drop policy if exists "business_memberships_select" on public.business_memberships;
create policy "business_memberships_select" on public.business_memberships
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_agency_member(agency_id)
    or public.is_business_admin(business_id)
  );

drop policy if exists "business_memberships_manage" on public.business_memberships;
create policy "business_memberships_manage" on public.business_memberships
  for all to authenticated
  using (public.is_agency_admin(agency_id) or public.is_business_admin(business_id))
  with check (public.is_agency_admin(agency_id) or public.is_business_admin(business_id));

-- locations
drop policy if exists "locations_select_authorized" on public.locations;
create policy "locations_select_authorized" on public.locations
  for select to authenticated
  using (public.can_access_business(business_id));

drop policy if exists "locations_manage_authorized" on public.locations;
create policy "locations_manage_authorized" on public.locations
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

-- widgets
drop policy if exists "widgets_select_authorized" on public.widgets;
create policy "widgets_select_authorized" on public.widgets
  for select to authenticated
  using (public.can_access_business(business_id));

drop policy if exists "widgets_manage_authorized" on public.widgets;
create policy "widgets_manage_authorized" on public.widgets
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

-- knowledge_sources
drop policy if exists "knowledge_sources_select_authorized" on public.knowledge_sources;
create policy "knowledge_sources_select_authorized" on public.knowledge_sources
  for select to authenticated
  using (public.can_access_business(business_id));

drop policy if exists "knowledge_sources_manage_authorized" on public.knowledge_sources;
create policy "knowledge_sources_manage_authorized" on public.knowledge_sources
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

-- knowledge_chunks
drop policy if exists "knowledge_chunks_select_authorized" on public.knowledge_chunks;
create policy "knowledge_chunks_select_authorized" on public.knowledge_chunks
  for select to authenticated
  using (public.can_access_business(business_id));

drop policy if exists "knowledge_chunks_manage_authorized" on public.knowledge_chunks;
create policy "knowledge_chunks_manage_authorized" on public.knowledge_chunks
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

-- conversations
drop policy if exists "conversations_select_authorized" on public.conversations;
create policy "conversations_select_authorized" on public.conversations
  for select to authenticated
  using (public.can_access_business(business_id));

-- messages
drop policy if exists "messages_select_authorized" on public.messages;
create policy "messages_select_authorized" on public.messages
  for select to authenticated
  using (public.can_access_business(business_id));

-- leads (operator staff may view and update lead status/notes for their own business)
drop policy if exists "leads_select_authorized" on public.leads;
create policy "leads_select_authorized" on public.leads
  for select to authenticated
  using (public.can_access_business(business_id));

drop policy if exists "leads_update_authorized" on public.leads;
create policy "leads_update_authorized" on public.leads
  for update to authenticated
  using (public.can_access_business(business_id))
  with check (public.can_access_business(business_id));

-- notification_destinations
drop policy if exists "notification_destinations_select_authorized" on public.notification_destinations;
create policy "notification_destinations_select_authorized" on public.notification_destinations
  for select to authenticated
  using (public.can_access_business(business_id));

drop policy if exists "notification_destinations_manage_authorized" on public.notification_destinations;
create policy "notification_destinations_manage_authorized" on public.notification_destinations
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

-- usage_events (agency & business admins view usage; inserts remain server-controlled)
drop policy if exists "usage_events_select_authorized" on public.usage_events;
create policy "usage_events_select_authorized" on public.usage_events
  for select to authenticated
  using (public.can_access_business(business_id));

-- invitations
drop policy if exists "invitations_select_authorized" on public.invitations;
create policy "invitations_select_authorized" on public.invitations
  for select to authenticated
  using (
    public.is_agency_admin(agency_id)
    or (business_id is not null and public.is_business_admin(business_id))
  );

drop policy if exists "invitations_manage_authorized" on public.invitations;
create policy "invitations_manage_authorized" on public.invitations
  for all to authenticated
  using (
    public.is_agency_admin(agency_id)
    or (business_id is not null and public.is_business_admin(business_id))
  )
  with check (
    public.is_agency_admin(agency_id)
    or (business_id is not null and public.is_business_admin(business_id))
  );

-- audit_logs
drop policy if exists "audit_logs_select_authorized" on public.audit_logs;
create policy "audit_logs_select_authorized" on public.audit_logs
  for select to authenticated
  using (
    public.is_platform_admin()
    or (agency_id is not null and public.is_agency_admin(agency_id))
    or (business_id is not null and public.is_business_admin(business_id))
  );

notify pgrst, 'reload schema';
