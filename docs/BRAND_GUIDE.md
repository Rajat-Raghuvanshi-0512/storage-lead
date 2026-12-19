# Brand Guide

## 1. Brand overview

**Name:** StorageLead AI (working name; verify domain and trademark availability before launch).  
**Category:** Vertical AI SaaS / white-label enquiry qualification.  
**Audience:** Digital agencies serving self-storage operators.  
**End user:** Self-storage operators and their prospective customers.

### Positioning

A specialist enquiry assistant that helps self-storage businesses answer common questions, understand customer requirements and deliver better-qualified enquiries to staff.

### Tagline options

Preferred: **Turn storage enquiries into actionable leads.**

Alternatives:
- Better conversations. Better storage enquiries.
- Your storage enquiry assistant, powered by AI.
- Help every visitor take the next step.

Do not use claims such as "never miss a lead", "guaranteed more bookings" or "replace your sales team" unless independently proven and appropriately qualified.

## 2. Brand personality

- Professional and dependable.
- Clear, helpful and practical.
- Calm, not overly futuristic.
- Business-focused, not full of AI hype.
- Transparent when information is unavailable.

## 3. Visual direction

Use a modern B2B SaaS style: clean light surfaces, strong typography, restrained colour, clear data hierarchy and a deep-navy navigation shell. The product should feel trustworthy to agency owners and operational teams.

Avoid:
- Neon gradients across every surface.
- Robot mascots or cartoon AI imagery.
- Excessive glassmorphism.
- Dense dashboards with too many charts.
- Decorative animations that interfere with usability.

## 4. Colour palette

Owner-selected design tokens (**Personality:** energetic, approachable, and professional; orange reserved strictly for selected highlights and important focal actions):

| Token | Hex | Usage |
|---|---|---|
| `background` | `#F5F8FC` | Crisp airy application background |
| `surface` | `#FFFFFF` | Elevated cards, modals, and light marketing navigation |
| `brand-navy` | `#182C46` | Deep marine navy — sidebar shell, headings, and primary text |
| `brand-blue` | `#3878EE` | Primary brand blue — standard buttons, links, and interactive accents |
| `brand-orange` | `#F18B55` | Warm coral-orange — reserved strictly for selected highlights and key focal actions (paired with `#182C46` ink for WCAG contrast) |
| `border` | `#DCE4F0` | Subtle dividers and card outlines |
| `text-muted` | `#526784` | Supporting copy and metadata |
| `success` | `#16A34A` | Success states |
| `warning` | `#D97706` | Warning states |
| `danger` | `#DC2626` | Error and destructive states |

Use CSS variables so the theme can evolve. Check colour contrast; do not use the accent colour as small body text on white without contrast validation.

## 5. Typography

- Preferred: Geist or Inter.
- Use a clear type scale: compact labels, readable 14–16px body text, strong but restrained page titles.
- Use tabular numerals for counts and billing values.
- Avoid ultra-light font weights in dashboards.

## 6. Logo direction

Start with a clean wordmark: **StorageLead** with a small geometric symbol combining a storage unit/stacked box and a conversation mark. Keep the icon simple enough to work at 16–24px.

Do not spend time creating a complex mascot. A temporary text wordmark is acceptable for the MVP.

## 7. UI layout direction

### Agency dashboard

- Fixed or collapsible deep-navy left sidebar.
- Light neutral main workspace.
- White cards with subtle borders, minimal shadows and 12–16px corner radii.
- Clear top bar with agency switcher, help and profile.
- Main navigation: Overview, Businesses, Locations, Leads, Usage, Team, Settings.
- Use tables for operational data; use charts only when they answer a specific business question.

### Business/operator portal

- Simplified navigation: Overview, Leads, Conversations, Locations, Knowledge, Settings.
- Do not expose agency wholesale pricing or other businesses' data.

### Chat widget

- Clean white panel with rounded corners.
- Agency/client-configured logo and assistant name.
- Primary colour configurable by agency.
- Clear typing, error, offline and human handoff states.
- Small privacy/contact explanation before requesting personal details.
- Widget must remain readable and accessible on mobile.

## 8. Design components

Create consistent reusable components for:

- Buttons (primary, secondary, destructive, ghost).
- Inputs, selects and textareas.
- Status badges.
- Data tables with pagination and empty states.
- Metric cards.
- Dialogs and confirmation prompts.
- Toasts and inline alerts.
- Loading skeletons.
- Empty states with one clear next action.
- Widget preview and installation snippet.

## 9. Writing and microcopy

Use plain English. Be specific. Avoid jargon such as "agentic orchestration" in customer-facing UI.

Good:
- "Add your business information"
- "This answer isn't available in the approved information. We can ask the team to follow up."
- "New enquiry"
- "Website domains allowed to use this widget"

Avoid:
- "Revolutionise your business with next-gen AI"
- "100% accurate answers"
- "Guaranteed bookings"
- "Fully autonomous sales employee"

## 10. White-label rules

- Agencies may configure logo, assistant name, primary colour and welcome message.
- Keep a discreet platform attribution in the initial partner tier if commercially appropriate; make removal a paid-tier decision after validating partner needs.
- Custom domains are not required for the first release.
- Never allow arbitrary uploaded CSS or HTML to execute in the widget.
- White-label configuration must not change security, consent or safety copy.
