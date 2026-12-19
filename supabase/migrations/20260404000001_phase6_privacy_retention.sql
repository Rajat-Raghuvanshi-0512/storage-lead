-- StorageLead AI — Phase 6 Migration
-- Adds configurable per-business data retention defaults (30 to 2555 days, default 365 days).

alter table public.businesses
  add column if not exists data_retention_days integer not null default 365
    check (data_retention_days between 30 and 2555);

notify pgrst, 'reload schema';
