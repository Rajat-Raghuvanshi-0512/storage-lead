-- StorageLead AI — Explicit Postgres Role Grants & PostgREST Schema Reload
-- Fixes 42501 (permission denied) when tables are created via direct DATABASE_URL migrations.
-- Security invariant:
--   - `anon` has NO direct table access (public widget calls go through server-side API routes).
--   - `authenticated` has table privileges strictly constrained by RLS (zero permissive policies until Phase 4).
--   - `service_role` (server-only admin client) has full DML + RPC execution privileges.

grant usage on schema public to service_role, authenticated;

revoke all on all tables in schema public from anon;
revoke all on all routines in schema public from anon;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Authenticated role requires table grants for Phase 4 RLS-enforced queries.
-- RLS is enabled on every tenant-owned table so no rows are exposed without an explicit policy.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Ensure future migrations also grant privileges cleanly
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;

-- Ask PostgREST to reload schema/privilege cache immediately
notify pgrst, 'reload schema';
