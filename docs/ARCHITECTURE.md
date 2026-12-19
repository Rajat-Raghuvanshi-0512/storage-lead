# Technical Architecture

## 1. Architecture goals

- Multi-tenant SaaS with agency and operator access.
- Secure isolation between agencies, businesses and locations.
- A lightweight embeddable widget.
- Grounded AI responses and structured lead capture.
- Usage measurement to protect unit economics.
- A modular monolith that can evolve without premature microservices.

## 2. Recommended stack

| Layer | Baseline | Notes |
|---|---|---|
| Web application | Next.js (latest App Router, `16.5.x`) + TypeScript | Owner-approved upgrade from Next.js 14 baseline; managed with `pnpm` |
| UI | Tailwind CSS v4 + shadcn/ui primitives | Accessible, reusable components styled with `BRAND_GUIDE.md` CSS variables |
| Auth | Supabase Auth | Agency and operator membership |
| Database | Supabase PostgreSQL | Relational data and tenant scoping |
| Authorization | PostgreSQL RLS + server authorization | Both are required; do not depend on UI filtering |
| Vector retrieval | pgvector | Isolate embeddings by business and source |
| LLM | OpenAI Responses API | Keep calls server-side and provider wrapper isolated |
| Validation | Zod or existing schema validator | Validate request and model output |
| Email | Resend or equivalent | Transactional lead notifications |
| Hosting | Vercel or equivalent | Separate preview and production environments |
| Billing | Stripe or equivalent | Add after pilot pricing and billing rules are validated |
| Monitoring | Sentry or equivalent | Avoid logging unnecessary personal data |

Check official documentation for current API shapes and compatible package versions before implementation. Relevant references:

- https://nextjs.org/docs/14/app
- https://nextjs.org/docs/14/app/building-your-application/routing/route-handlers
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://developers.openai.com/api/reference/responses/overview
- https://developers.openai.com/api/docs/guides/structured-outputs

## 3. Logical components

### Web application

- Marketing site and public demo.
- Agency dashboard.
- Operator portal (restricted business access).
- Admin/support area (internal and audited).

### Domain modules

- Identity and membership.
- Agency management.
- Business and location management.
- Widget configuration and domain allowlist.
- Knowledge source ingestion and indexing.
- Conversation orchestration.
- Lead extraction and management.
- Usage metering and limits.
- Notifications.
- Billing (later milestone).

### Public widget

Prefer an iframe-based widget loaded by a small external script for initial styling isolation and simpler customer website integration. The script should:

1. Read a public widget identifier.
2. Create or mount an iframe from the StorageLead widget origin.
3. Pass only the public widget identifier and safe display options.
4. Never contain provider keys or privileged access tokens.
5. Enforce configured website origin/domain rules on the server.

Do not trust a `business_id` supplied by a browser as proof of authorization. Resolve business and location from the server-side widget configuration.

## 4. Tenant hierarchy and authorization model

Recommended conceptual hierarchy:

```text
Platform
  └── Agency
        ├── Agency users
        └── Storage business
              ├── Business users
              ├── Location A
              │     ├── Widget configuration
              │     ├── Knowledge sources/chunks
              │     ├── Conversations/messages
              │     └── Leads
              └── Location B
                    └── ...
```

An agency can own/manage multiple businesses. A business can have multiple locations. Business users see only their own business. Agency users see only businesses connected to their agency and according to their role.

Every business-owned table should carry `business_id`; location-scoped records should also carry `location_id` where relevant. Keep `agency_id` on records where it simplifies safe scoping and auditing, but enforce consistency with foreign keys or server-side checks.

### Suggested roles

- `platform_admin`
- `agency_owner`
- `agency_admin`
- `agency_member`
- `business_admin`
- `business_staff`

Use membership tables rather than a single role string on the user profile because one user may eventually belong to more than one workspace.

## 5. Initial database entities

Recommended entities (names can be adjusted to project conventions):

- `profiles`
- `agencies`
- `agency_memberships`
- `businesses`
- `business_memberships`
- `locations`
- `widgets`
- `knowledge_sources`
- `knowledge_chunks`
- `conversations`
- `messages`
- `leads`
- `usage_events`
- `notification_destinations`
- `audit_logs`
- `agency_subscriptions` (later)

### Important relationships

- `agency_memberships.user_id -> profiles.id`
- `businesses.agency_id -> agencies.id`
- `business_memberships.business_id -> businesses.id`
- `locations.business_id -> businesses.id`
- `widgets.business_id -> businesses.id`; optional `location_id` if widget is location-specific
- `knowledge_sources.business_id -> businesses.id`; optionally location-scoped
- `knowledge_chunks.knowledge_source_id -> knowledge_sources.id`
- `conversations.widget_id -> widgets.id`; include resolved `business_id` and optional `location_id`
- `messages.conversation_id -> conversations.id`
- `leads.conversation_id -> conversations.id`; include resolved `business_id` and `location_id`
- `usage_events` reference the business, location, agency and billable event where possible

Use UUID primary keys, timestamps, explicit status enums or constrained strings, indexes on tenant keys, and foreign keys. Add soft-archive fields only where recovery or audit requirements justify them.

## 6. Request and data flow

### Authenticated dashboard request

1. User authenticates through Supabase Auth.
2. Server resolves the user's membership and role.
3. Server checks the requested agency/business relationship.
4. Database query runs with user-scoped access and RLS.
5. Response contains only authorized records.

### Public widget chat request

1. Widget sends public widget identifier, conversation identifier (if continuing) and message.
2. Server resolves widget configuration and allowed origin.
3. Server rate-limits and validates the request.
4. Server resolves business/location from the widget record, not from user-provided tenant IDs.
5. Server retrieves only knowledge scoped to that business/location.
6. Server calls the AI provider with a bounded prompt and retrieved context.
7. Server validates response and any structured data.
8. Server saves message and usage event.
9. If visitor submits contact details, server validates consent and creates a lead.
10. Server queues/sends a notification without exposing privileged credentials.

## 7. AI orchestration

Keep AI orchestration behind a server-side service module. Suggested responsibilities:

- Load assistant configuration.
- Fetch relevant approved knowledge.
- Build system instructions with tenant identity and business constraints.
- Call OpenAI Responses API.
- Parse structured extraction output using a schema.
- Validate business rules in application code.
- Store response, source references and usage metadata.

Avoid arbitrary model-controlled SQL, unrestricted HTTP requests or broad tools. The first version needs no autonomous agent framework. A controlled retrieval-and-response workflow plus structured extraction is sufficient.

## 8. API surface (illustrative)

Actual route names should follow repository conventions.

### Authenticated routes

- `POST /api/agency/businesses`
- `GET /api/agency/businesses`
- `POST /api/businesses/:businessId/locations`
- `GET /api/businesses/:businessId/leads`
- `GET /api/businesses/:businessId/conversations/:conversationId`
- `POST /api/businesses/:businessId/knowledge-sources`
- `PATCH /api/businesses/:businessId/widgets/:widgetId`

### Public widget routes

- `GET /api/widget/:publicWidgetId/config`
- `POST /api/widget/:publicWidgetId/conversations`
- `POST /api/widget/:publicWidgetId/messages`
- `POST /api/widget/:publicWidgetId/leads`

Treat these as a starting design, not a requirement to implement every endpoint immediately.

## 9. Background work

Website ingestion, document extraction, embedding generation and notification retries may eventually need a job queue. For the MVP, use a reliable provider-supported background mechanism or a database-backed job table if volume is small. Do not silently depend on long-running serverless requests for lengthy crawls.

## 10. Environment variables

Create `.env.example` with names and descriptions only; never commit real values.

Expected variables may include:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; use sparingly)
- `OPENAI_API_KEY` (server-only)
- `OPENAI_MODEL` (configurable; choose a supported model during implementation)
- `RESEND_API_KEY` (server-only)
- `EMAIL_FROM`
- `NEXT_PUBLIC_APP_URL`
- `WIDGET_BASE_URL`
- `STRIPE_SECRET_KEY` (later)
- `STRIPE_WEBHOOK_SECRET` (later)

Use the correct current Supabase key conventions for the chosen SDK version. Never expose server secrets through `NEXT_PUBLIC_` variables.

## 11. Security checklist

- RLS enabled and tested on all exposed tenant-owned tables.
- Server-side authorization for every dashboard mutation and read.
- No service-role key in browser bundles.
- Widget origin/domain checks and abuse controls.
- Rate limiting and payload-size limits on public endpoints.
- Input validation for all routes.
- File upload allowlist, limits and safe parsing.
- No arbitrary model tool execution.
- Tenant-scoped retrieval and conversation history.
- Audit logging for role changes, exports and administrative actions.
- Data export and deletion path.
- Automated tests for cross-agency and cross-business access denial.

## 12. Scaling principles

Start as a modular monolith. Separate background processing or widget delivery only when measured bottlenecks justify it. Keep the AI provider behind an adapter so model/provider changes do not rewrite the product domain. Track cost per conversation and per active location from the beginning.
