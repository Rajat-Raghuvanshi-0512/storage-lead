# Product Specification

## 1. Product summary

StorageLead AI is a white-label AI enquiry assistant and lead qualification platform for self-storage operators. It is distributed and resold by agencies that already build websites or provide marketing services to storage businesses.

The initial product helps a website visitor understand basic storage services, share their requirements and submit an enquiry. It then gives the business a structured lead and conversation history.

## 2. Problem to solve

Self-storage websites may receive enquiries when staff are unavailable, and visitors may have questions before they are ready to book. Staff may need to repeat answers about unit types, locations, access, insurance, pricing rules and move-in requirements.

The product hypothesis is that a grounded assistant can reduce repetitive enquiry handling and help businesses capture more complete enquiries. This benefit must be validated with pilot customers; the product must not claim guaranteed booking or revenue uplift.

## 3. Target customer and buyer

### Primary buyer

A specialist digital, web-development or marketing agency serving self-storage businesses.

### End customer

A self-storage operator, from a single-site operator to a regional operator with multiple locations.

### Website visitor

A potential storage customer seeking information or requesting contact from the business.

## 4. User roles

- Platform administrator: internal platform operations.
- Agency owner/admin: manages agency users, client businesses, locations, widget branding, usage and subscription.
- Agency staff: manages assigned client accounts and leads within granted permissions.
- Storage operator admin: manages its own business profile, locations, knowledge and users; views its own leads and conversations.
- Storage operator staff: views assigned business leads and conversations.
- Website visitor: uses the public widget and may submit an enquiry.

## 5. Core user journeys

### A. Agency creates a client

1. Agency admin signs in.
2. Creates a storage business with name, contact email, timezone and default locale/currency.
3. Adds one or more locations.
4. Adds the business's approved FAQs and policies.
5. Configures the assistant's name, greeting, colours and allowed website domains.
6. Publishes a widget and copies its installation snippet.

### B. Visitor uses the assistant

1. Visitor opens the storage website.
2. Widget loads the correct business/location configuration.
3. Visitor asks a question.
4. Backend retrieves relevant approved knowledge for that business.
5. Assistant responds with a grounded answer or states that it cannot confirm.
6. Assistant asks qualification questions where relevant.
7. Visitor is asked for the minimum contact details needed for a response.
8. Backend validates and saves a lead.
9. Relevant business staff receive a notification.

### C. Storage operator manages an enquiry

1. Operator user signs into a restricted portal.
2. Sees only its own business/location leads.
3. Opens a lead to review requirements and conversation history.
4. Changes lead status (new, contacted, qualified, closed, not a fit).
5. Follows up through its existing business process.

### D. Agency supports a client

1. Agency user opens one of its assigned businesses.
2. Reviews widget configuration, knowledge sources, usage and lead flow.
3. Helps update approved content or configuration.
4. Cannot access businesses belonging to a different agency.

## 6. MVP functional requirements

### Account and tenant management

- Agency registration and authentication.
- Agency workspace with team membership.
- Create, update and archive client businesses.
- Create and manage multiple locations per business.
- Invite storage-operator users with restricted roles.
- Enforce agency and business data boundaries.

### Knowledge management

- Add/edit FAQs and short approved content manually.
- Support a controlled website URL import as a later MVP increment.
- Allow a business to review and approve imported content before it is used.
- Store source URL, title, import timestamp and status.
- Enable and disable sources without deleting conversation history.
- Support re-indexing after content changes.

### Website widget

- Provide an embeddable script with a public widget identifier.
- Load the correct configuration and business context.
- Respect an allowed-domain list.
- Display a welcome message and suggested questions.
- Support responsive layouts and keyboard accessibility.
- Collect a visitor's enquiry and contact details.
- Clearly identify the business the visitor is contacting.
- Do not expose private keys or internal configuration.

### AI conversation

- Answer FAQs using approved knowledge.
- Ask clarifying questions when requirements are incomplete.
- Extract storage-specific requirements into structured fields.
- Indicate uncertainty when knowledge is missing.
- Offer human follow-up when the assistant cannot answer.
- Maintain conversation history for the relevant business.
- Rate-limit public conversations and handle provider failures gracefully.

### Lead management

- Create a lead from a visitor's submitted details and conversation.
- Store location, storage requirement, move-in date, duration and optional budget when provided.
- Store lead source and consent status.
- Provide list, detail and status views.
- Notify configured staff by email.
- Export leads in a common format in a later increment if not needed for first demo.

### Usage and operations

- Track each conversation and AI usage per business/location.
- Display basic usage in the agency dashboard.
- Set configurable monthly conversation limits.
- Show a clear limit-reached experience and route to human contact.

## 7. Explicit non-goals for MVP

- Unit inventory or availability management.
- Booking confirmation, payment processing or contract signing.
- AI-generated quotes unless prices come from a verified, current pricing source and are clearly caveated.
- WhatsApp, SMS or voice channels.
- Autonomous outbound marketing or lead nurturing.
- CRM marketplace and dozens of integrations.
- General-purpose agent builder.
- Complex analytics attribution or guaranteed conversion optimisation.

## 8. Storage-specific lead schema (initial)

Recommended fields; all except business/location and record metadata can be optional until collected:

- visitor_name
- email
- phone
- preferred_contact_method
- consent_to_contact
- consent_timestamp
- location_id
- storage_requirement (e.g. household goods, business stock, vehicle; allow "other")
- property_or_space_size (free text plus optional normalized enum)
- move_in_date
- expected_duration
- budget_range
- additional_notes
- lead_status
- source_widget_id
- conversation_id

Never infer a field the visitor did not provide. Store unknown values as null/unknown rather than inventing them.

## 9. MVP acceptance criteria

The first end-to-end demo is acceptable when:

1. A visitor can open the demo widget and send a message.
2. The assistant can answer a seeded FAQ from the demo business knowledge.
3. The assistant admits when the answer is not in the knowledge base.
4. The assistant can ask relevant storage qualification questions.
5. A visitor can submit contact details and consent.
6. The backend validates and saves the lead to the correct demo business.
7. The demo dashboard displays the lead and conversation.
8. A notification can be sent to the configured demo email address (or safely logged in development).
9. Tests prove the widget cannot read another business's data.
10. The demo uses synthetic business information and clearly indicates that it is a demonstration.

## 10. Success metrics to measure during pilots

Do not pre-fill or fabricate these metrics. Collect them from real pilot use:

- Widget load success rate.
- Conversations started.
- Conversations with an enquiry submission.
- Leads captured.
- After-hours enquiries captured (based on business timezone and configured hours).
- Staff follow-up rate, if the business records it.
- Leads that progress to booking, if the business supplies outcome data.
- Unanswered question rate / human handoff rate.
- Cost per conversation and per captured lead.
- Agency onboarding time and active locations per agency.
