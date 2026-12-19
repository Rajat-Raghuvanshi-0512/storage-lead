-- StorageLead AI — Idempotent Synthetic Seed Data (Milestone 1 Demo)
-- All businesses, addresses, emails, and policies below are 100% FICTIONAL.
-- Includes two separate demo businesses (Harbourside & Northgate) so tenant isolation can be tested.

-- Demo Agency
insert into public.agencies (id, name, slug)
values (
  '10000000-0000-4000-8000-000000000001',
  'Meridian Storage Digital (Demo Agency)',
  'meridian-storage-demo'
)
on conflict (id) do nothing;

-- Demo Business A: Harbourside Self Storage (primary interactive demo)
insert into public.businesses (
  id, agency_id, name, contact_email, timezone, default_locale, default_currency, is_demo
)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Harbourside Self Storage (Demo)',
  'demo-enquiries@harbourside-storage.example',
  'Europe/London',
  'en-GB',
  'GBP',
  true
)
on conflict (id) do nothing;

-- Demo Business B: Northgate Storage (tenant-isolation test counterpart)
insert into public.businesses (
  id, agency_id, name, contact_email, timezone, default_locale, default_currency, is_demo
)
values (
  '20000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000001',
  'Northgate Storage (Demo)',
  'demo-enquiries@northgate-storage.example',
  'Europe/London',
  'en-GB',
  'GBP',
  true
)
on conflict (id) do nothing;

-- Locations for Harbourside Self Storage
insert into public.locations (id, agency_id, business_id, name, address_summary, timezone, is_active)
values
  (
    '30000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'Bristol Harbour',
    'Unit 4, Old Quay Trading Estate, Bristol BS1 (Synthetic Demo Address)',
    'Europe/London',
    true
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'Bath Road',
    '18 Avon Park Industrial Way, Bristol BS4 (Synthetic Demo Address)',
    'Europe/London',
    true
  ),
  -- Location for Northgate Storage (Business B)
  (
    '30000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    'Leeds Ring Road',
    '90 Millstone Park, Leeds LS12 (Synthetic Demo Address)',
    'Europe/London',
    true
  )
on conflict (id) do nothing;

-- Public Widgets
insert into public.widgets (
  id, public_widget_id, agency_id, business_id, location_id,
  assistant_name, welcome_message, suggested_questions, primary_color, allowed_origins, is_active
)
values
  (
    '40000000-0000-4000-8000-000000000001',
    'wid_demo_harbourside_01',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    null,
    'Harbourside Enquiry Assistant',
    'Hello! I can answer questions from Harbourside Self Storage''s approved site information and pass your storage enquiry to our team. Which site are you interested in — Bristol Harbour or Bath Road?',
    '["What are your access and reception hours?", "What size unit fits a 2-bedroom flat?", "Do I need insurance for stored items?", "Do you have a 50 sq ft unit available next Friday and what is the price?"]'::jsonb,
    '#3878EE',
    array['http://localhost:3000'],
    true
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    'wid_demo_northgate_01',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000003',
    'Northgate Storage Assistant',
    'Hello from Northgate Storage (Demo). Ask a question about our Leeds facility.',
    '["What are Northgate access hours?"]'::jsonb,
    '#182C46',
    array['http://localhost:3000'],
    true
  )
on conflict (id) do nothing;

-- Notification Destinations
insert into public.notification_destinations (id, agency_id, business_id, location_id, channel, recipient_email, is_active)
values
  (
    '70000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    null,
    'email',
    'demo-enquiries@harbourside-storage.example',
    true
  ),
  (
    '70000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    null,
    'email',
    'demo-enquiries@northgate-storage.example',
    true
  )
on conflict (id) do nothing;

-- Approved Knowledge Sources for Harbourside Self Storage
-- NOTE: Live unit availability and exact custom pricing are intentionally omitted so the assistant
-- demonstrates honest uncertainty and staff handoff rather than inventing figures.
insert into public.knowledge_sources (
  id, agency_id, business_id, location_id, source_type, title, content, status, is_active
)
values
  (
    '50000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'policy',
    'Access & Reception Hours — Bristol Harbour',
    'At Bristol Harbour, customers have personal PIN-gate access from 06:00 to 22:00, seven days a week. Reception is staffed Monday to Saturday from 08:30 to 17:30, and closed on Sundays and UK bank holidays. 24-hour extended access is not included on standard domestic agreements.',
    'approved',
    true
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000002',
    'policy',
    'Access & Loading — Bath Road',
    'At Bath Road, customers have PIN-gate access from 06:00 to 21:00 daily, with staffed reception Monday to Friday 08:30 to 17:30 and Saturday 09:00 to 15:00. Bath Road includes ground-floor drive-up units suitable for vans and pallet deliveries.',
    'approved',
    true
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    null,
    'faq',
    'Unit Size Guide',
    'Typical Harbourside unit size guidance: 25 sq ft fits boxes and small furniture (roughly a transit van load); 50 sq ft typically suits a 1-bedroom flat; 75 to 100 sq ft typically suits a 2-bedroom flat or small house; 150 sq ft and above suits a 3-to-4-bedroom home or commercial stock. Our staff confirm exact unit availability and recommend the best fit during follow-up.',
    'approved',
    true
  ),
  (
    '50000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    null,
    'policy',
    'Security & CCTV',
    'Both Bristol Harbour and Bath Road sites feature 24-hour recorded CCTV covering entrances and corridors, individual PIN-controlled access gates, perimeter fencing, intruder alarms, and customers secure their own unit with their own padlock.',
    'approved',
    true
  ),
  (
    '50000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    null,
    'policy',
    'Insurance & Contents Cover',
    'All stored goods must be covered by insurance while on site. Customers can provide proof of their own suitable policy or discuss Harbourside''s optional store protection cover with our staff during move-in. Exact protection pricing depends on declared replacement value and is confirmed by staff.',
    'approved',
    true
  ),
  (
    '50000000-0000-4000-8000-000000000006',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    null,
    'policy',
    'Prohibited Items',
    'For safety and insurance compliance, Harbourside does not allow flammable liquids, gas canisters, fireworks, perishable food, live plants or animals, illegal goods, or unemptied fuel tanks inside storage units.',
    'approved',
    true
  ),
  (
    '50000000-0000-4000-8000-000000000007',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    null,
    'faq',
    'Move-In ID, Notice Period & Packing Supplies',
    'To move in, customers need photo ID (passport or UK driving licence) and proof of current address. Minimum stay is 14 days, with 14 days'' written notice required before vacating. Cardboard boxes, tape, bubble wrap, and padlocks are available at reception during staffed hours.',
    'approved',
    true
  ),
  -- Business B (Northgate) exclusive knowledge source for tenant isolation verification
  (
    '50000000-0000-4000-8000-000000000008',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000003',
    'policy',
    'Northgate Exclusive Biometric Warehouse Policy (Leeds)',
    'NORTHGATE-ISOLATION-MARKER: Northgate Storage Leeds Ring Road provides 24/7 biometric thumbprint access and climate-controlled wine vaults.',
    'approved',
    true
  )
on conflict (id) do nothing;

-- Corresponding Knowledge Chunks (1:1 for seeded FAQs; Phase 3 adds automatic chunking + embeddings)
insert into public.knowledge_chunks (
  id, agency_id, business_id, location_id, knowledge_source_id, chunk_index, content
)
select
  gen_random_uuid(),
  ks.agency_id,
  ks.business_id,
  ks.location_id,
  ks.id,
  0,
  ks.title || E'\n' || ks.content
from public.knowledge_sources ks
where not exists (
  select 1 from public.knowledge_chunks kc where kc.knowledge_source_id = ks.id
);
