# StorageLead AI

> White-label AI enquiry qualification for self-storage operators, distributed through digital, web and marketing agencies.

**Project status:** Product definition / MVP planning  
**Product name:** StorageLead AI (working name; verify domain and trademark availability before public launch)  
**Business model:** B2B2B, agency wholesale SaaS  
**Initial vertical:** Self-storage operators  
**Primary market hypothesis:** UK-based specialist agencies serving self-storage businesses

---

## 1. What we are building

StorageLead AI is a multi-tenant SaaS platform that lets an agency provide an AI-powered website enquiry assistant to its self-storage clients under the agency's branding.

The assistant should answer questions using business-approved information, ask useful qualification questions, capture structured enquiries and route those enquiries to the relevant storage business or location.

The platform is sold to agencies. Agencies manage and resell it to their storage-operator customers. Storage operators can receive a restricted login to view their own leads and conversations.

### The core promise

**Help self-storage businesses turn more website enquiries into useful, actionable leads — without replacing their existing booking system or making unsupported promises.**

## 2. The business model

This is a B2B2B model:

1. **StorageLead AI (software provider):** builds, hosts, secures and maintains the platform.
2. **Agency (paying customer / distribution partner):** purchases wholesale access, brands the widget, manages its client accounts and resells the service.
3. **Storage operator (agency's customer):** uses the assistant on its website and receives enquiries.

Initial pricing is a hypothesis to validate, not a final commitment:

- Wholesale: test approximately **£15–£25 per active location per month**, with usage allowances.
- Agency resale: agencies may test approximately **£49–£79 per location per month**.
- Charge separately for custom integrations, exceptional onboarding or work outside the standard product.
- Never offer unlimited AI usage without measured costs and fair-use limits.

See [`docs/BUSINESS_MODEL.md`](docs/BUSINESS_MODEL.md).

## 3. MVP boundaries

### Build first

- Agency registration and workspace.
- Create and manage storage-operator businesses and locations.
- Agency members and restricted operator users.
- Business-specific knowledge sources / FAQs.
- Website chat widget installed with a small script.
- AI answers grounded in approved business information.
- Storage-specific enquiry qualification.
- Lead and conversation dashboard.
- Email notifications to the configured team.
- Per-location usage tracking and basic limits.
- Tenant isolation, auditability and privacy controls.

### Do not build in the first MVP

- Booking, payment or inventory management.
- Real-time storage unit availability unless a verified integration is explicitly implemented.
- WhatsApp, voice AI or phone agents.
- A general-purpose chatbot builder.
- A large integration marketplace.
- Automated marketing follow-ups or bulk campaigns.
- Custom domains and fully custom client portals before the core workflow is validated.

The assistant must never invent prices, availability, insurance terms, access rules or policies. When information is missing, it should say so and offer a human follow-up.

## 4. Primary users and roles

| Role | Can do | Must not do |
|---|---|---|
| StorageLead platform admin | Manage platform operations, support and platform-level configuration | Browse customer data casually; all support access must be controlled and audited |
| Agency owner/admin | Manage agency, team, businesses, locations, branding, usage and leads across its own clients | Access another agency's data |
| Agency staff | Manage assigned agency clients according to permissions | Change billing or owner-level settings unless granted |
| Storage operator admin | View and manage its own business locations, leads, conversations and approved knowledge | See other operators or agency-wide financial details |
| Storage operator staff | View assigned leads and conversations | Change platform, agency or unrelated business settings |
| Website visitor | Chat with the assistant and submit an enquiry | Access dashboards, other conversations or internal knowledge-source settings |

## 5. Product principles

1. **Narrow before broad:** solve the self-storage enquiry workflow before expanding to other verticals.
2. **Agency-first distribution:** agencies are the paying customers and primary route to market.
3. **Human handoff:** AI qualifies and routes enquiries; staff remain responsible for quotes, availability and bookings unless a verified integration later changes this.
4. **Grounded answers:** the assistant should answer only from approved, relevant business information.
5. **Secure multi-tenancy:** every request and database operation must be scoped to the correct agency and business.
6. **Operational simplicity:** prefer a modular monolith over microservices until scale or reliability requires a split.
7. **Usage-aware economics:** measure AI usage per business/location and enforce plan limits.
8. **No fake traction:** never show fabricated customers, testimonials, performance metrics or ROI claims.

## 6. Technology stack

> **Version decision (owner-approved):** Upgraded from the initial Next.js 14 baseline to the latest Next.js App Router (`16.5.x`), React `19.3.x`, Tailwind CSS `4.3.x`, TypeScript `5.9.x`, and `pnpm` for package management.

- Next.js (latest App Router) + TypeScript (`strict: true`).
- `pnpm` with lockfile pinning (`pnpm-lock.yaml`).
- Tailwind CSS v4 + official `shadcn/ui` (`base-nova` / `@base-ui/react`, `components.json`).
- Zod v4 for external input and AI structured output validation.
- Supabase Auth + PostgreSQL (`@supabase/supabase-js`, `@supabase/ssr`).
- PostgreSQL Row Level Security (RLS) for tenant boundaries.
- pgvector for knowledge retrieval where semantic search is needed.
- OpenAI Responses API for generation and structured outputs (with a clearly labelled Deterministic Demo Mode when `OPENAI_API_KEY` is unset).
- Resend or equivalent transactional email provider.
- Vitest + Testing Library for automated unit, UI, and tenant-isolation tests.
- Vercel or equivalent hosting.
- Stripe or an equivalent billing provider after pilot validation.

### Local development commands

```bash
pnpm install
cp .env.example .env.local
pnpm db:setup   # Run all SQL migrations in order + synthetic seed (requires DATABASE_URL)
pnpm dev        # Start local development server
pnpm typecheck  # Run TypeScript checks
pnpm lint       # Run ESLint
pnpm test       # Run Vitest suite
pnpm build      # Production build check
```

Useful official references:

- [Next.js App Router](https://nextjs.org/docs/app)
- [Next.js Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [OpenAI Responses API](https://developers.openai.com/api/reference/responses/overview)
- [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

## 7. Repository documentation

Read these documents before implementing major features:

- [`AGENTS.md`](AGENTS.md) — instructions for AI coding agents.
- [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — users, workflows, requirements and MVP acceptance criteria.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system design, tenant model, data model and API boundaries.
- [`docs/BRAND_GUIDE.md`](docs/BRAND_GUIDE.md) — identity, visual theme, design system and copy tone.
- [`docs/BUSINESS_MODEL.md`](docs/BUSINESS_MODEL.md) — customer model, responsibilities, pricing hypotheses and partner distribution.
- [`docs/AI_AND_DATA_SAFETY.md`](docs/AI_AND_DATA_SAFETY.md) — AI behaviour, data protection, security and privacy requirements.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — phased build plan and definition of done.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — preview/production deployment, migrations, subprocessor inventory and pilot onboarding runbook.

## 8. Instructions for the first coding session

Do not generate the whole application in one pass.

1. Inspect the repository and report what already exists.
2. Read `AGENTS.md` and all relevant documents in `docs/`.
3. Create a concise implementation plan with the first milestone only.
4. If the repository is empty, scaffold the agreed stack with TypeScript and a clean, maintainable folder structure.
5. Build the first milestone: **a demo business, a working chat experience, grounded FAQ answers using seeded fictional data, structured lead capture and a simple leads dashboard**.
6. Add tests for the core workflow and explain how to run the app locally.
7. Do not implement billing, full white-label custom domains, WhatsApp or booking integrations in the first milestone.

The first milestone should prove the customer journey end-to-end before the full agency platform is built.
