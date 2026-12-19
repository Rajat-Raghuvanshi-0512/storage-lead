-- StorageLead AI — Fix businesses SELECT/UPDATE RLS for INSERT ... RETURNING
-- PostgreSQL STABLE functions reuse the outer command's snapshot during INSERT ... RETURNING,
-- so calling `can_access_business(id)` (which re-queries `public.businesses`) cannot see the
-- newly inserted row yet and fails with 42501 on `INSERT INTO public.businesses ... RETURNING *`.
-- Checking `agency_id` and `id` directly against membership helpers fixes INSERT ... RETURNING
-- and eliminates a redundant self-join on every `public.businesses` read/update.

drop policy if exists "businesses_select_authorized" on public.businesses;
create policy "businesses_select_authorized" on public.businesses
  for select to authenticated
  using (
    public.is_platform_admin()
    or public.is_agency_member(agency_id)
    or public.is_business_member(id)
  );

drop policy if exists "businesses_update_manager" on public.businesses;
create policy "businesses_update_manager" on public.businesses
  for update to authenticated
  using (
    public.is_platform_admin()
    or public.is_agency_member(agency_id)
    or public.is_business_admin(id)
  )
  with check (
    public.is_platform_admin()
    or public.is_agency_member(agency_id)
    or public.is_business_admin(id)
  );

notify pgrst, 'reload schema';
