# ActivityMap — Verification Plan for the Official Proposal Stack

**Status:** Not yet executed. This is a migration verification plan, **not** proof of a working MVP.

## Official required path
```text
React Native (Expo) / TypeScript
→ REST/HTTP
→ FastAPI API + service/business rules
→ Supabase client (supabase-py)
→ Supabase-managed PostgreSQL
```

## Prerequisites
- Working Expo/React Native app in the reviewed migration branch.
- FastAPI services with Supabase client data adapter.
- Supabase project with tested schema, constraints and RLS policies.
- Agreed authentication model and test identities; no client-side service-role credentials.
- Isolated test data and Android emulator/device.

## Acceptance checklist
- [ ] Register/log in using approved identity flow and observe authenticated API session.
- [ ] Query activities in Supabase through FastAPI, display accurate map markers.
- [ ] Load activity details and show dates, category, location, organizer and capacity.
- [ ] Join a valid activity; confirm persistent participation in Supabase.
- [ ] Reject duplicate, full, expired and unauthorized joins.
- [ ] Open participant-only chat; reject nonparticipants on the server.
- [ ] Leave activity; revoke participant chat permission.
- [ ] Check completed activity cannot accept new joins, and chat remains writable for authorized participants for 24 hours after completion.
- [ ] Check chat closes at 24h deadline and sends are rejected; cancellation closes immediately if confirmed by team.
- [ ] Verify My Activities, organizer management, report/moderation and error cases when implemented.
- [ ] Run pytest, API and device-based end-to-end tests, recording evidence.

## Historical implementation
The older `main` branch contains Flutter + SQLAlchemy/Alembic code and an unverified Week 8 local runbook. Its prior steps (`flutter run`, `alembic upgrade head`) are **not** an official-stack validation procedure. Preserve them only for comparing/protecting legacy work.

The official timeline is 13 weeks. The Week 8 working MVP in the proposal is a planned deliverable; do not mark complete until the above evidence exists.
