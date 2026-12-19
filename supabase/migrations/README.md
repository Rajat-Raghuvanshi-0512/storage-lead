# Database Migrations & Seed

Versioned PostgreSQL / Supabase migrations for **StorageLead AI** live in this directory.

## Recommended: One-command CLI setup

1. Copy `.env.example` to `.env.local` (or `.env`) and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DATABASE_URL` *(from Supabase Dashboard → **Connect** → **Session pooler** URI)*
2. Run all pending migrations in sorted order + apply idempotent synthetic seed data:

```bash
pnpm db:setup
```

Or run individually:

```bash
pnpm db:migrate   # Applies unapplied supabase/migrations/*.sql in order (tracked in _storagelead_migrations)
pnpm db:seed      # Applies idempotent supabase/seed.sql
```

3. Restart `pnpm dev`. `/demo` and `/demo/dashboard` will connect live to **Supabase PostgreSQL**.

## Alternative: Manual SQL Editor

If you prefer not to set `DATABASE_URL`, run these files in order in the Supabase SQL Editor:
1. `supabase/migrations/20260401000001_initial_core_schema.sql`
2. `supabase/migrations/20260402000001_phase3_knowledge_pgvector_usage.sql`
3. `supabase/migrations/20260402000002_grant_service_role_and_revoke_anon.sql`
4. `supabase/migrations/20260403000001_phase4_auth_memberships_rls.sql`
5. `supabase/migrations/20260404000001_phase6_privacy_retention.sql`
6. `supabase/migrations/20260405000001_audit_rls_and_indexes_hardening.sql`
7. `supabase/migrations/20260405000002_fix_businesses_rls_insert_returning.sql`
8. `supabase/seed.sql`
