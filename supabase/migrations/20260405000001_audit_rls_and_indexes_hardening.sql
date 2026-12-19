-- StorageLead AI — Audit Hardening Migration
-- 1. Enforces cross-table agency_id <-> business_id ownership consistency in RLS WITH CHECK policies.
-- 2. Prevents authenticated business_admins from mutating agency-controlled business columns
--    (agency_id, monthly_conversation_limit, archived_at) or creating agency-role invitations.
-- 3. Prevents authenticated clients from mutating immutable lead ownership & consent evidence columns.
-- 4. Adds missing composite indexes for agency-scoped dashboards and analytics queries.

create or replace function public.business_belongs_to_agency(
  p_business_id uuid,
  p_agency_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and b.agency_id = p_agency_id
  );
$$;

grant execute on function public.business_belongs_to_agency(uuid, uuid) to authenticated, service_role;

-- Tighten tenant-consistency WITH CHECK policies so a user cannot pair their business_id with another agency_id

drop policy if exists "business_memberships_manage" on public.business_memberships;
create policy "business_memberships_manage" on public.business_memberships
  for all to authenticated
  using (
    public.business_belongs_to_agency(business_id, agency_id)
    and (public.is_agency_admin(agency_id) or public.is_business_admin(business_id))
  )
  with check (
    public.business_belongs_to_agency(business_id, agency_id)
    and (public.is_agency_admin(agency_id) or public.is_business_admin(business_id))
  );

drop policy if exists "locations_manage_authorized" on public.locations;
create policy "locations_manage_authorized" on public.locations
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (
    public.can_manage_business(business_id)
    and public.business_belongs_to_agency(business_id, agency_id)
  );

drop policy if exists "widgets_manage_authorized" on public.widgets;
create policy "widgets_manage_authorized" on public.widgets
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (
    public.can_manage_business(business_id)
    and public.business_belongs_to_agency(business_id, agency_id)
  );

drop policy if exists "knowledge_sources_manage_authorized" on public.knowledge_sources;
create policy "knowledge_sources_manage_authorized" on public.knowledge_sources
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (
    public.can_manage_business(business_id)
    and public.business_belongs_to_agency(business_id, agency_id)
  );

drop policy if exists "knowledge_chunks_manage_authorized" on public.knowledge_chunks;
create policy "knowledge_chunks_manage_authorized" on public.knowledge_chunks
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (
    public.can_manage_business(business_id)
    and public.business_belongs_to_agency(business_id, agency_id)
  );

drop policy if exists "notification_destinations_manage_authorized" on public.notification_destinations;
create policy "notification_destinations_manage_authorized" on public.notification_destinations
  for all to authenticated
  using (public.can_manage_business(business_id))
  with check (
    public.can_manage_business(business_id)
    and public.business_belongs_to_agency(business_id, agency_id)
  );

-- Restrict invitations so business_admins can ONLY invite business roles for their own business & matching agency
drop policy if exists "invitations_manage_authorized" on public.invitations;
create policy "invitations_manage_authorized" on public.invitations
  for all to authenticated
  using (
    public.is_agency_admin(agency_id)
    or (
      business_id is not null
      and public.business_belongs_to_agency(business_id, agency_id)
      and public.is_business_admin(business_id)
      and role in ('business_admin', 'business_staff')
    )
  )
  with check (
    (
      public.is_agency_admin(agency_id)
      and (
        (business_id is null and role in ('agency_admin', 'agency_member'))
        or (
          business_id is not null
          and public.business_belongs_to_agency(business_id, agency_id)
          and role in ('business_admin', 'business_staff')
        )
      )
    )
    or (
      business_id is not null
      and public.business_belongs_to_agency(business_id, agency_id)
      and public.is_business_admin(business_id)
      and role in ('business_admin', 'business_staff')
    )
  );

-- Protect agency-controlled columns on public.businesses from mutation by non-agency-admin authenticated clients
create or replace function public.guard_businesses_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service-role and DB migrations run without an authenticated end-user JWT (`auth.uid() is null`)
  if auth.uid() is null or public.is_platform_admin() then
    return new;
  end if;

  if new.agency_id is distinct from old.agency_id then
    raise exception 'agency_id cannot be reassigned' using errcode = '42501';
  end if;

  if not public.is_agency_admin(old.agency_id) then
    if new.monthly_conversation_limit is distinct from old.monthly_conversation_limit
       or new.archived_at is distinct from old.archived_at
       or new.is_demo is distinct from old.is_demo then
      raise exception 'Only agency administrators may update monthly limits or archival status'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_businesses_update on public.businesses;
create trigger trg_guard_businesses_update
  before update on public.businesses
  for each row execute function public.guard_businesses_update();

-- Protect immutable tenant-ownership and consent audit fields on public.leads
create or replace function public.guard_leads_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_platform_admin() then
    return new;
  end if;

  if new.agency_id is distinct from old.agency_id
     or new.business_id is distinct from old.business_id
     or new.conversation_id is distinct from old.conversation_id
     or new.source_widget_id is distinct from old.source_widget_id
     or new.consent_to_contact is distinct from old.consent_to_contact
     or new.consent_timestamp is distinct from old.consent_timestamp then
    raise exception 'Lead ownership and consent evidence columns are immutable'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_leads_update on public.leads;
create trigger trg_guard_leads_update
  before update on public.leads
  for each row execute function public.guard_leads_update();

-- Composite performance indexes for agency-level overview queries
create index if not exists idx_conversations_agency_created
  on public.conversations(agency_id, created_at desc);

create index if not exists idx_usage_events_agency_created
  on public.usage_events(agency_id, created_at desc);

create index if not exists idx_leads_agency_created
  on public.leads(agency_id, created_at desc);

create index if not exists idx_widgets_agency_id
  on public.widgets(agency_id);

create index if not exists idx_invitations_pending_agency
  on public.invitations(agency_id, created_at desc)
  where accepted_at is null;

notify pgrst, 'reload schema';
