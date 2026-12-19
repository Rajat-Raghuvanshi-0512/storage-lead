# Product Roadmap and Build Plan

The roadmap is deliberately staged. The immediate goal is to validate the workflow with agencies, not to build every SaaS feature before showing the product to anyone.

## Phase 0 — Validation and clickable demo

**Goal:** Confirm that the storage enquiry workflow is worth solving and create something agencies can understand.

Deliverables:
- Demo business with fictional data.
- Simple landing page.
- One embedded chat experience.
- Seeded storage FAQs.
- Structured enquiry capture.
- Basic lead list.
- 60–90 second screen recording.
- Written feedback from relevant agencies.

Exit criteria:
- Demo works end-to-end.
- Several relevant agencies have been shown the concept or provided written feedback.
- Product owner records what was learned and adjusts scope.

## Phase 1 — Single-business MVP

**Goal:** Make the customer journey work reliably before adding agency complexity.

Deliverables:
- Demo business configuration.
- FAQ/knowledge management.
- Business-specific retrieval.
- Widget configuration.
- Chat and conversation persistence.
- Storage-specific lead extraction.
- Lead dashboard.
- Email notification.
- Basic usage metering.

Exit criteria:
- Core acceptance criteria in `PRODUCT_SPEC.md` pass.
- AI does not invent missing price/availability information in test cases.
- Conversation and lead data are persisted correctly.

## Phase 2 — Multi-tenant agency platform

**Goal:** Let an agency manage several businesses and locations.

Deliverables:
- Agency accounts and memberships.
- Business and location management.
- Operator user invitations and restricted portal.
- Tenant-scoped knowledge, widgets, conversations and leads.
- RLS policies and cross-tenant tests.
- Agency-level usage dashboard.

Exit criteria:
- Agency can create and configure a business without developer intervention for the standard path.
- Operator users can see only their own business data.
- Cross-tenant security tests pass.

## Phase 3 — White-label and pilot readiness

**Goal:** Make the product suitable for two founding agency pilots.

Deliverables:
- Configurable assistant name, logo, greeting and primary colour.
- Allowed website domain configuration.
- Widget installation instructions and preview.
- Email templates with agency/business branding where appropriate.
- Basic audit logs.
- Rate limits, usage caps and abuse monitoring.
- Monitoring, backup and error handling.
- Privacy, terms and data-processing documentation reviewed before production.

Exit criteria:
- An agency can onboard one operator/location using documentation.
- Widget works on an external test website.
- No critical tenant isolation or AI safety defects remain.

## Phase 4 — Paid pilot and billing

**Goal:** Validate willingness to pay and unit economics.

Deliverables:
- Pilot agreements and scope.
- Wholesale pricing and active-location definition.
- Usage limits and cost dashboard.
- Manual invoicing or subscription billing.
- Agency-facing usage report.
- Support workflow.

Exit criteria:
- At least one agency pays or signs a clear paid pilot commitment.
- Real usage and support costs are measured.
- Agency is willing to deploy to another location or continue after the pilot.

## Phase 5 — Scale what is repeated

Potential features, prioritised by real demand:
- Website crawling and scheduled knowledge refresh.
- CRM/webhook integrations.
- Multi-language support.
- White-label custom domains.
- Agency self-service billing and subscriptions.
- Referral tracking.
- More advanced reporting.
- Additional vertical only after storage use case is repeatable.

## Suggested 8–10 week schedule

| Period | Focus | Main outcome |
|---|---|---|
| Week 1 | Validate and demo | One reliable demo and agency feedback |
| Weeks 2–3 | AI and lead workflow | Grounded assistant and lead capture |
| Weeks 4–5 | Multi-tenancy | Agency and business workspaces |
| Week 6 | Widget and branding | External website install |
| Week 7 | Safety and reliability | Tenant tests, limits, monitoring |
| Week 8 | Pilot onboarding | First real pilot deployment |
| Weeks 9–10 | Monetisation | Pricing, invoice/subscription and pilot conversion |

Schedule is a planning estimate, not a guarantee. Do not skip validation or security to meet a date.

## Definition of product readiness

A feature is ready when its acceptance criteria, authorization, error states, tests, monitoring and documentation are complete. A pretty interface alone is not completion.
