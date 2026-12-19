# Deployment, Pilot Operations & Privacy Runbook

This runbook covers deploying **StorageLead AI** to preview and production environments for founding agency pilots, running migrations, verifying tenant/AI safety gates, and preparing UK GDPR operational documentation.

---

## 1. Environments & Hosting (Vercel + Supabase)

Maintain **separate Preview (Staging) and Production** projects:

| Environment | Hosting | Database | Purpose |
|---|---|---|---|
| **Local dev** | `pnpm dev` (`localhost:3000`) | Dev Supabase project or Local Demo Store | Feature development & testing |
| **Preview / Staging** | Vercel Preview | Staging Supabase project | Pre-release QA, agency walkthroughs, synthetic tests |
| **Production** | Vercel Production | Production Supabase project (daily backups + PITR enabled) | Founding agency pilots & live operator sites |

---

## 2. Environment Variables Checklist

Configure these in Vercel Project Settings (never commit `.env` or `.env.local` to Git; never prefix server secrets with `NEXT_PUBLIC_`):

| Variable | Visibility | Required for Prod | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Public | Yes | Canonical HTTPS origin of the web app |
| `WIDGET_BASE_URL` | Server | Yes | Origin used in `/widget.js` and `frame-ancestors` CSP (normally matches `NEXT_PUBLIC_APP_URL`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Supabase publishable/anon key (protected by PostgreSQL RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Yes | Used sparingly for public widget resolution & system tasks |
| `DATABASE_URL` | **CLI-only** | Migrations only | Direct/pooler Postgres URI used by `pnpm db:migrate` |
| `OPENAI_API_KEY` | **Server-only** | Yes (live AI) | OpenAI Responses API & `text-embedding-3-small` |
| `OPENAI_MODEL` | Server | Recommended | Configurable OpenAI model (default: `gpt-4.1-mini`) |
| `RESEND_API_KEY` | **Server-only** | Yes (live email) | Transactional lead notification delivery |
| `EMAIL_FROM` | Server | Yes (live email) | Verified sender address in Resend |
| `ENABLE_PUBLIC_DEMO_MUTATIONS` | Server | No (`false`) | Keep `false`/unset in production so unauthenticated visitors cannot modify the shared demo workspace |

---

## 3. Database Migration & Backup Procedure

### Applying migrations in order
Run pending SQL migrations from `supabase/migrations/` before promoting a release:

```bash
pnpm db:migrate
```

Migrations run transactionally in lexicographical order and are recorded in `public._storagelead_migrations`:
1. `20260401000001_initial_core_schema.sql` — core multi-tenant tables, `pgvector`, RLS enabled
2. `20260402000001_phase3_knowledge_pgvector_usage.sql` — HNSW index, tenant-scoped `match_approved_knowledge_chunks` RPC, monthly limits, internal lead notes
3. `20260402000002_grant_service_role_and_revoke_anon.sql` — explicit Postgres role grants & `anon` revocation
4. `20260403000001_phase4_auth_memberships_rls.sql` — `profiles`, `agency_memberships`, `business_memberships`, `invitations`, `audit_logs`, and full RLS policies
5. `20260404000001_phase6_privacy_retention.sql` — per-business `data_retention_days` (default 365 days)
6. `20260405000001_audit_rls_and_indexes_hardening.sql` — cross-table `agency_id <-> business_id` RLS consistency checks, column-immutability triggers on `businesses` & `leads`, and composite agency indexes
7. `20260405000002_fix_businesses_rls_insert_returning.sql` — fixes `businesses` `SELECT`/`UPDATE` RLS policies for PostgreSQL `INSERT ... RETURNING *` visibility

> **Important:** Do **not** run `pnpm db:seed` against a live customer production database unless you intentionally want the synthetic demo accounts present.

### Backups & recovery
- Enable **Supabase Daily Automated Backups** (and Point-in-Time Recovery once pilot volume warrants it).
- Test restoring a staging snapshot quarterly and verify RLS remains enabled on all 16 tables in `public`.

---

## 4. Pre-Release Security & AI Safety Gate

Do not release to pilot customers unless every check below passes:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Verify specifically:
- All **15 AI & Security Evaluation cases** in `src/server/__tests__/ai-safety-eval.test.ts` pass.
- Cross-agency and cross-business authorization tests (`phase4-auth.test.ts`, `milestone1.test.ts`) pass.
- Origin allowlist, `frame-ancestors` CSP, rate-limit, and logo magic-byte tests (`phase5-widget.test.ts`) pass.
- No server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `RESEND_API_KEY`) appear in `.next/static/` browser bundles.

---

## 5. Subprocessor Inventory & UK Data Protection Checklist

Before onboarding real UK storage operators, obtain legal review for Data Processing Agreements (DPAs) and confirm controller/processor roles across the agency–operator chain (`docs/AI_AND_DATA_SAFETY.md` §9):

| Subprocessor | Purpose | Data processed | Notes |
|---|---|---|---|
| **Vercel** | Application hosting & serverless compute | HTTP requests, widget traffic | Configure EU/UK region where available |
| **Supabase** | PostgreSQL database, Auth, `pgvector` | Tenant config, FAQs, conversations, leads, audit logs | Provision project in EU/UK region (`eu-west-2` London preferred for UK pilots) |
| **OpenAI** | Responses API & embeddings | Visitor message, approved business FAQs | Ensure API zero-training / data-usage opt-out settings are confirmed in OpenAI org settings |
| **Resend** | Transactional lead alert emails | Staff destination email, lead enquiry summary | Verify SPF/DKIM/DMARC on sending domain |

### Retention & data-subject request workflows built into the platform
- **Default retention:** `365 days` per business, configurable between `30` and `2,555` days in `/portal/[businessId]/settings`.
- **Data portability / export:** Lead CSV (formula-injection protected), Lead JSON, and full Business Archive JSON available in `/portal/[businessId]/settings` (every export recorded in `audit_logs`).
- **Erasure / purge:** Confirmation-gated enquiry & conversation purge available in `/portal/[businessId]/settings`; full business deletion restricted to agency owners/admins via `POST /api/businesses/[businessId]/privacy/purge`.
- **Audit trail:** Agency owners/admins inspect administrative, membership, widget, export, and purge events in `/agency/settings`.

---

## 6. Founding Agency Pilot Onboarding Guide (10–15 Minutes)

1. Agency owner signs up at `/signup` and creates the agency workspace.
2. In `/agency/businesses`, click **New client business** and enter the storage operator's name, enquiries email, and primary site location.
3. Add additional locations in `/agency/locations` if the operator is multi-site.
4. Click **Open portal** for the client business:
   - Under **Knowledge**, add and approve accurate FAQs (opening/access hours, unit size guidance, security, insurance, prohibited items, move-in ID). Omit unverified live pricing/availability so the assistant routes those to staff.
   - Under **Widget & Embed**, configure assistant name, primary colour (verify WCAG contrast), optional PNG/JPEG/WebP logo, and add the operator's exact website origin(s) (e.g. `https://www.operator-site.co.uk`) to **Allowed Website Domains**.
   - Copy the single `<script>` tag and install it before `</body>` on the operator's website.
5. In `/agency/team`, optionally invite storage-operator staff (`business_admin` or restricted `business_staff`) using the generated `/invite/[token]` link.
6. Run a test enquiry on the operator's live page to verify the grounded answer, consent capture, lead appearance in `/portal/[businessId]/leads`, and email notification delivery.
