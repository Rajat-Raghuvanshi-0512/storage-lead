# StorageLead AI

> White-label AI enquiry qualification for self-storage operators, distributed through digital, web, and marketing agencies.

**Status:** Pilot-Ready MVP (Phases 1–6 Complete · Production Readiness Audited)  
**Business model:** B2B2B Agency Wholesale SaaS  
**Vertical:** Self-storage operators (multi-location supported)  
**Deferred until pilot validation (Phase 7):** Stripe billing, automated website crawling, CRM webhooks

---

## Overview

**StorageLead AI** is a multi-tenant SaaS platform that enables digital and marketing agencies to deploy a branded AI website enquiry assistant across their self-storage clients—without replacing the operator's booking system or inventing quotes and live unit availability.

The assistant answers visitor questions strictly from each storage business's approved knowledge base, qualifies storage-specific requirements across multi-turn conversations, collects explicit contact consent, and routes structured enquiries to the right business or location via dashboard and email notifications.

### How It Works

1. **Agency Workspace (`/agency`):** Agencies sign up, create and manage multiple self-storage client businesses, configure multiple storage locations per client, monitor monthly conversation usage and audit logs, and invite team members or restricted storage-operator users.
2. **Operator Portal (`/portal/[businessId]`):** Storage operators log into an isolated portal scoped strictly to their own business to manage leads, inspect chat transcripts, curate approved FAQs/policies, configure widget branding and allowed website domains, and export or purge data.
3. **Website Chat Widget (`/widget.js` → `/embed/[publicWidgetId]`):** Installed via a single `<script>` tag on any storage operator's website. Runs inside an isolated iframe with per-widget `frame-ancestors` CSP, server-side origin checks, grounded Q&A, storage requirement extraction, and consent-gated lead capture.

```html
<script
  src="https://your-app-domain.com/widget.js"
  data-widget-id="wid_your_public_widget_id"
  data-color="#3878EE"
  defer
></script>
```

---

## Key Features Implemented (Phases 1–6)

- **Multi-Tenant Agency & Operator RBAC:**
  - Roles: `platform_admin`, `agency_owner`, `agency_admin`, `agency_member`, `business_admin`, `business_staff`.
  - Email-matched, expiring, atomically accepted `/invite/[token]` onboarding links.
  - Strict tenant isolation enforced in both server route handlers and PostgreSQL Row Level Security (RLS).
- **Grounded AI Enquiry Assistant:**
  - Powered by the **OpenAI Responses API** with strict JSON Schema **Structured Outputs** and `text-embedding-3-small` + `pgvector` hybrid retrieval (plus a clearly labelled **Deterministic Demo Mode** when `OPENAI_API_KEY` is omitted).
  - Answers only from `approved` + `active` knowledge sources belonging to the resolved `business_id` (and optional `location_id`).
  - Application-layer post-validation guards against hallucinated currency quotes, booking confirmations, and premature staff-notification claims.
  - Prompt-injection refusal, multi-turn storage requirement accumulation, monthly business conversation caps, and a 30-turn per-conversation safety cap.
- **Storage-Specific Lead Qualification & Routing:**
  - Captures preferred location, storage requirement (`household_goods`, `business_stock`, `vehicle`, `student_storage`, `archive_documents`, `other`), space/property size, move-in timing, duration, contact preferences, and explicit consent with ISO timestamp.
  - Branded transactional email notifications via **Resend** (or PII-redacted dev logs when unconfigured).
- **White-Label Embeddable Widget:**
  - Configurable assistant name, welcome message, suggested questions, primary hex colour (with automatic WCAG AA contrast calculation), and brand logo upload (accepts PNG/JPEG/WebP up to 5 MB, auto-optimised to ≤ 256 KB with server-side magic-byte validation).
  - Enforced allowed website origins (`Origin`/`Referer` + `Content-Security-Policy: frame-ancestors`), rate limiting, and bounded JSON payloads.
- **Privacy, Auditability & UK GDPR Controls:**
  - Per-business configurable retention period (`30–2,555` days, default `365`).
  - Formula-injection-safe Lead CSV/JSON export and full Business JSON archive export.
  - Confirmation-gated enquiry/conversation purge and agency-only business deletion.
  - Structured, PII-redacted logging and agency-level `audit_logs` viewer.
- **Interactive Public Demo (`/demo` & `/demo/dashboard`):**
  - Pre-seeded with fictional UK storage operators (**Harbourside Self Storage** and **Northgate Storage**) so agencies can preview the end-to-end chat, knowledge base, and lead dashboard immediately. Demo write routes are automatically locked read-only in production.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js `16.5` (App Router, Turbopack, Cache Components, React Compiler), React `19.3`, TypeScript `5.9` (`strict: true`) |
| **Styling & UI** | Tailwind CSS `4.3`, `shadcn/ui` (`base-nova` / `@base-ui/react`), Lucide icons, self-hosted `geist` font |
| **Database & Auth** | Supabase PostgreSQL + `pgvector` + Supabase Auth SSR (`@supabase/ssr`, `@supabase/supabase-js`) + PostgreSQL RLS |
| **AI & Retrieval** | OpenAI Responses API (`openai`), JSON Schema Structured Outputs, hybrid lexical + `pgvector` cosine search |
| **Email** | Resend (`resend`) with HTML + plain-text templates |
| **Validation & Testing** | Zod `4.6`, Vitest `5.1`, Testing Library, `pnpm` |

---

## Project Structure

```text
├── docs/                       # Product spec, architecture, brand guide, AI safety & deployment runbook
├── public/                     # Static assets & local widget embed test host (widget-test-host.html)
├── scripts/
│   └── db.mjs                  # Transactional SQL migration & seed runner (pnpm db:migrate / db:seed)
├── supabase/
│   ├── migrations/             # 7 ordered PostgreSQL/RLS/pgvector migrations
│   └── seed.sql                # Idempotent synthetic demo seed data
└── src/
    ├── app/                    # Next.js App Router pages & Route Handlers
    │   ├── agency/             # Agency workspace pages (/agency, businesses, locations, leads, usage, team, settings)
    │   ├── portal/[businessId]/# Isolated operator portal pages (overview, leads, conversations, locations, knowledge, widget, settings)
    │   ├── demo/               # Interactive demo widget & dashboard
    │   ├── embed/[publicWidgetId]/ # Isolated iframe chat widget page
    │   ├── widget.js/          # Lightweight cross-site embed loader script
    │   └── api/                # Auth, agency, business, widget, invitation & demo API routes
    ├── components/             # Domain-oriented UI (marketing, agency, portal, widget, demo, shadcn/ui)
    ├── domain/                 # Zod schemas, domain types & synthetic seed definitions
    ├── lib/                    # Browser utilities (Supabase browser client, 5 MB logo auto-compressor)
    ├── proxy.ts                # Next.js 16 proxy: dynamic widget frame-ancestors CSP + SSR auth guard
    └── server/                 # Server-only modules (AI assistant, retrieval, RBAC, repositories, security, notifications, privacy)
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 20+
- `pnpm` (`corepack enable` or `npm install -g pnpm`)
- Optional for full persistence & auth: a [Supabase](https://supabase.com) PostgreSQL project (without Supabase env vars, `/demo` still runs using the local in-memory demo store).

### 2. Install & Configure Environment
```bash
pnpm install
cp .env.example .env.local
```

Fill in `.env.local` (never commit `.env` or `.env.local`):

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical app URL (e.g. `http://localhost:3000`) |
| `WIDGET_BASE_URL` | Recommended | Origin used by `/widget.js` and `frame-ancestors` CSP |
| `NEXT_PUBLIC_SUPABASE_URL` | For DB/Auth | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For DB/Auth | Supabase publishable/anon key (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | For DB/Auth | Server-only key for public widget resolution & system jobs |
| `DATABASE_URL` | For CLI migrations | Supabase Postgres Session Pooler URI (CLI-only) |
| `OPENAI_API_KEY` | Optional | Enables live OpenAI Responses API & `pgvector` embeddings (omit for Deterministic Demo Mode) |
| `OPENAI_MODEL` | Optional | Responses API model (default: `gpt-4.1-mini`) |
| `RESEND_API_KEY` | Optional | Enables live lead notification emails (omit for safe dev logs) |
| `EMAIL_FROM` | Optional | Verified sender address in Resend |
| `ENABLE_PUBLIC_DEMO_MUTATIONS` | Optional | Keep `false`/unset in production to prevent public demo abuse |

### 3. Run Database Migrations & Synthetic Seed
```bash
pnpm db:setup     # Runs all supabase/migrations/*.sql in order + supabase/seed.sql
```
Or individually:
```bash
pnpm db:migrate   # Applies unapplied migrations (tracked in public._storagelead_migrations)
pnpm db:seed      # Applies idempotent synthetic demo data (do not run in live customer prod)
```

### 4. Start the App
```bash
pnpm dev
```
- Marketing home: `http://localhost:3000`
- Interactive demo: `http://localhost:3000/demo` & `http://localhost:3000/demo/dashboard`
- Sign up / Agency workspace: `http://localhost:3000/signup` → `http://localhost:3000/agency`
- Local widget embed test page: `http://localhost:3000/widget-test-host.html`

---

## Verification & Quality Gates

```bash
pnpm typecheck    # TypeScript strict check (tsc --noEmit)
pnpm lint         # ESLint + React Compiler rules
pnpm test         # Vitest suite (9 test files, 64 tests incl. 17 AI/security evals & 2-agency E2E isolation tests)
pnpm build        # Next.js production build verification
```

---

## Security & AI Safety Guardrails

- **Database & API isolation:** Every tenant-owned table enforces PostgreSQL RLS (`anon` privileges revoked), cross-table `agency_id ↔ business_id` consistency checks, and column-immutability triggers on `businesses` and `leads`.
- **Zero browser secret exposure:** Server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `RESEND_API_KEY`, `DATABASE_URL`) are strictly server-only (`server-only` guards) and verified absent from `.next/static/` client bundles.
- **No fabricated claims:** The assistant never quotes unapproved prices, confirms bookings, or guarantees live unit availability; missing information triggers a clear staff follow-up offer.
- **HTTP & widget hardening:** Baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY` on non-embed routes), dynamic `frame-ancestors` CSP on `/embed/*`, origin allowlists, and sliding-window rate limiting on auth, invite, demo, and public widget routes.

---

## Documentation

- [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — Users, workflows, requirements, and MVP acceptance criteria
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Multi-tenant model, schema, and API boundaries
- [`docs/AI_AND_DATA_SAFETY.md`](docs/AI_AND_DATA_SAFETY.md) — AI guardrails, security model, and UK GDPR checklist
- [`docs/BRAND_GUIDE.md`](docs/BRAND_GUIDE.md) — Brand identity, colour tokens, typography, and UI principles
- [`docs/BUSINESS_MODEL.md`](docs/BUSINESS_MODEL.md) — Agency wholesale pricing hypotheses and distribution model
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Phased delivery roadmap (Phases 1–7)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Preview/production deployment, migrations, backups, and pilot onboarding runbook
- [`supabase/migrations/README.md`](supabase/migrations/README.md) — Database migration order and CLI instructions
- [`AGENTS.md`](AGENTS.md) — Engineering guardrails for AI coding contributors
