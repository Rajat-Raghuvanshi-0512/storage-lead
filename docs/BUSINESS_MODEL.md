# Business Model and Go-to-Market

## 1. Model

StorageLead AI uses a **B2B2B white-label SaaS model**.

- StorageLead AI sells software access to agencies (wholesale customer).
- Agencies resell the service to self-storage operators under their own commercial relationship and branding.
- Storage operators use the assistant on their websites and receive the captured enquiries.

The agency is the primary paying account in the first version. The end operator may have a restricted user login, but does not need a direct subscription with StorageLead AI.

## 2. Value proposition

### For agencies

- Add a specialist AI service without building an AI product themselves.
- Offer an additional recurring service to existing storage clients.
- Configure and manage multiple client businesses from one dashboard.
- Differentiate their agency offering with a storage-specific workflow.
- Retain the customer relationship and control retail pricing.

### For storage operators

- Answer common questions outside staff availability.
- Collect structured requirements before staff follow up.
- Keep conversations and enquiries in one place.
- Reduce repetitive enquiry handling.
- Work alongside their existing website and booking platform.

### For StorageLead AI

- Acquire multiple end locations through one agency relationship.
- Earn recurring wholesale revenue per active location.
- Standardise product onboarding and support.
- Build a specialised workflow and data model for one vertical.

## 3. Initial pricing hypotheses

These are experiments, not validated market prices. Do not hard-code them in application logic.

| Tier | Wholesale price hypothesis | Intended use |
|---|---:|---|
| Founding partner | individually agreed pilot price | First 1–2 agencies; limited pilot locations and term |
| Standard | £20–£25 per active location/month | Small agency portfolios |
| Volume | £15–£20 per active location/month | Larger portfolios with agreed usage and support rules |

Potential agency retail price to test: approximately £49–£79 per active location/month. Agencies set their own retail price and are responsible for their own customer contracts and taxes, subject to legal review.

### Pricing mechanics

- Bill per active location, not simply per conversation, with an included monthly conversation allowance.
- Define what counts as an active location and when billing starts/stops.
- Add usage overage or a higher plan when limits are reached.
- Set fair-use limits for tokens, ingestion, file size and email volume.
- Charge separately for bespoke integrations, migration, custom development and exceptional onboarding.
- Provide usage visibility before an account reaches its limit.
- Pause or gracefully degrade service at limits; never silently generate unlimited cost.

## 4. Pilot offer

Recruit 1–2 founding agency partners for a time-limited pilot.

Suggested pilot conditions:

- One agency workspace.
- One or two storage operator businesses.
- One location per business initially.
- Agreed conversation allowance.
- Weekly async feedback by email or shared issue tracker.
- No custom integrations unless separately scoped.
- Permission to use anonymised product usage metrics only if explicitly agreed.
- Clear pilot end date and conversion price.

The pilot should measure workflow value, not promise guaranteed revenue uplift.

## 5. Partner acquisition

### Initial partner profile

- Small or mid-sized web, SEO, PPC or digital marketing agencies.
- Demonstrable self-storage clients or storage-industry specialism.
- Existing website management relationships.
- A service portfolio that can accommodate a recurring software add-on.
- Willingness to test a product and provide written feedback.

### Acquisition process

1. Build a short list of relevant agencies from public websites and industry directories.
2. Review their public service pages and customer segments.
3. Prepare a 60–90 second product demo with fictional data.
4. Send a personalised email explaining the reseller economics and product fit.
5. Offer an async demo, sandbox or written walkthrough.
6. Ask for a small pilot rather than a large commitment.
7. Convert the pilot to wholesale billing only after the agency sees value.

The founder prefers email/chat over sales calls. Support an async-first process with:

- A concise partner landing page.
- A recorded demonstration.
- A sample agency account.
- Setup documentation.
- A written FAQ and support inbox.
- A shared feedback channel or issue tracker.

Do not promise that the product will sell itself. Marketplace discovery is not part of the initial distribution model.

## 6. Partner responsibilities

### StorageLead AI responsibilities

- Host and maintain the SaaS platform.
- Maintain AI infrastructure and provider integrations.
- Provide usage and billing reports.
- Resolve software defects and platform incidents.
- Provide technical documentation and escalation support.
- Maintain security and privacy controls.

### Agency responsibilities

- Source and contract with storage operator customers.
- Set retail pricing and explain the service.
- Collect required business content and obtain permission to use it.
- Configure and review each client deployment.
- Provide first-line customer support.
- Keep customer contact and business information current.
- Ensure its own marketing and customer communications comply with applicable laws.

### Storage operator responsibilities

- Approve business knowledge, policies and content.
- Confirm any price, availability or policy data supplied to the assistant.
- Manage staff follow-up and booking decisions.
- Provide required privacy notices and lawful basis/consent arrangements.

## 7. What to validate before scaling

- Do specialist agencies want to resell this product?
- Can they explain the value to existing clients?
- Is the storage-specific workflow meaningfully better than a generic bot?
- Will operators pay the agency's proposed retail price?
- Can a new location be configured in 10–15 minutes after the content is ready?
- What is the actual AI cost per conversation and per active location?
- How much support does each agency require?
- Do the assistant's leads progress to staff follow-up or bookings?
- What integrations do agencies repeatedly request?

## 8. Go / no-go gates

### Gate 1 — Problem validation

Proceed to a polished MVP after at least several relevant agency conversations or written feedback confirm the enquiry workflow is relevant. Do not interpret polite interest as purchase intent.

### Gate 2 — Pilot validation

A real agency should deploy the demo to at least one real operator location with permission. Measure real conversations, lead submissions, unanswered questions and staff feedback.

### Gate 3 — Commercial validation

At least one agency agrees to pay the wholesale price and actively offers the product to its customers. If agencies like the demo but will not deploy or pay, revisit positioning, workflow or segment.

## 9. Financial model

Track:

- Monthly recurring revenue (MRR).
- Active billable locations.
- Average wholesale revenue per location.
- AI/provider cost per location and conversation.
- Hosting and email cost.
- Support time per agency.
- Gross margin.
- Churn and expansion.
- Agency concentration risk.

The owner's ₹50,000–₹1,00,000 monthly income target is a long-term net-income goal, not equivalent to MRR. Model expenses, tax, foreign exchange and cash reserves before treating revenue as personal income.
