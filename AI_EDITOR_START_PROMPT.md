# Prompt to Start the Project in an AI Code Editor

Copy the prompt below into your coding agent after opening this repository.

---

You are the lead engineer for **StorageLead AI**. Before writing code, read:

1. `README.md`
2. `AGENTS.md`
3. `docs/PRODUCT_SPEC.md`
4. `docs/ARCHITECTURE.md`
5. `docs/BRAND_GUIDE.md`
6. `docs/AI_AND_DATA_SAFETY.md`
7. `docs/ROADMAP.md`

The product is a white-label, multi-tenant AI enquiry qualification platform for self-storage businesses, sold wholesale to digital agencies. Agencies manage multiple storage-operator businesses and may invite restricted operator users. The first product workflow is an embedded website assistant that answers using approved business knowledge, qualifies storage enquiries, saves leads and notifies staff.

## Your first task

Do not build the entire SaaS in one pass. First inspect the repository, identify existing code and report a concise implementation plan. If the repository is empty, scaffold the agreed baseline: Next.js 14 App Router, TypeScript, Tailwind, shadcn/ui-ready structure and Supabase integration. Keep dependencies minimal and check current official documentation for provider APIs.

Then implement **Milestone 1: the end-to-end demo** using fictional data:

- A polished demo landing page for StorageLead AI.
- A demo self-storage business with fictional FAQs and policies.
- An embedded chat experience (it can initially render directly in the demo app before the external embed script is built).
- Server-side AI integration using the OpenAI Responses API, with a configurable model and secrets kept server-side.
- Answers grounded in the demo business's approved information. If the answer is not available, the assistant must say it cannot confirm.
- Storage-specific follow-up questions such as preferred location, storage requirement, move-in date and expected duration.
- A validated lead submission flow with clear consent language before collecting contact details.
- A simple dashboard showing submitted leads and conversation history.
- Seed data, environment variable documentation and tests for the main flow.

If an AI API key is not configured, provide a clearly labelled deterministic demo mode using fixed sample responses. Do not pretend that deterministic demo mode is live AI.

## Design direction

Use the brand direction in `docs/BRAND_GUIDE.md`: premium, clean B2B SaaS; light main workspace; deep navy navigation; blue primary actions; restrained teal success accents; Geist or Inter typography; strong spacing and accessible controls. Avoid generic neon AI gradients, robot mascots and fake customer metrics.

## Constraints

- Keep the MVP narrow. No WhatsApp, voice, booking, payment, inventory or CRM integration yet.
- Do not add full agency billing or custom domains in Milestone 1.
- Do not claim or display guaranteed bookings, conversion uplift or real customers.
- Use synthetic data only.
- Keep all AI calls and privileged database operations server-side.
- Do not trust model output until validated.
- Never allow the assistant to invent prices, availability or policies.
- Do not skip tenant-security design just because the first demo has one business. Structure code so business scope is explicit and can be enforced as multi-tenancy is added.

## Before finishing

Run the available lint, typecheck and tests. Report exactly what passed, what did not run and what remains incomplete. List changed files, setup steps and required environment variables. Do not claim the milestone is complete if any core acceptance criterion is not met.

---
