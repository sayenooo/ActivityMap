# Official Project Proposal alignment — migration checklist

**Status (12 Oct 2026):** Official proposal documentation is aligned at the architectural and planning level; original implementation is still legacy Flutter/SQLAlchemy and the React Native/Supabase migration remains pending and unverified.
**Baseline:** ActivityMap_Project_Proposal_Official.pdf, 6 pages, provided by the project team.
**Safety:** Preserve `main` and existing working source while the team reviews the migration. Do not delete Flutter code, Alembic migrations or PostgreSQL ORM models until a replacement is built and tested.

## Official decision record

- Mobile: React Native with Expo and TypeScript (replaces Flutter/Dart).
- Backend: Python/FastAPI with REST over HTTP (retained).
- Services: backend business logic separated from API handlers (retained).
- Persistent data: Supabase-managed PostgreSQL, backend `supabase-py`, RLS policies (replaces direct SQLAlchemy/Alembic access as the prescribed architecture).
- Design/testing: Figma, pytest, GitHub.
- Schedule: 13 weeks instead of 15.
- Team: Zhansaya — backend/system architecture; Anna — database; Paul — frontend/security. Shared documentation, integration and presentation.
- Core activity chat remains available for 24h after completion.
- Instructor-requested extension (13 Oct 2026): optional ESP32 venue check-in may update an existing participation from `JOINED` to `CHECKED_IN`. This is an added course requirement/idea, not claimed to be present in the original proposal PDF.

## Documents that need to be revised (not yet proof of code)
- [x] Repository landing page (`README.md`) — reflects official proposal and clearly marks current implementation mismatch.
- [x] Migration checklist (this file).
- [x] `docs/srs/README.md` and `docs/srs/USE_CASES.md`: technology and terminology aligned, with additional original detailed requirements flagged for team confirmation.
- [x] `docs/design/SYSTEM_DESIGN.md`: React Native/Expo, Supabase, RLS security boundaries and API layering described (not yet implemented).
- [x] `docs/design/ERD.md` and `docs/design/DATABASE_SCHEMA.md`: updated as provisional Supabase logical design; actual schema, migrations and RLS policy code remain pending.
- [x] `docs/design/UI_WIREFRAMES.md`: wireframes labelled React Native target; Figma visual implementation remains pending.
- [x] `docs/project-plan/PROJECT_SCHEDULE.md`: 13-week timeline per official proposal.
- [x] `docs/project-plan/COCOMO_ESTIMATION.md` and `WBS.md`: labels and work packages aligned; 5.0 KLOC and effort estimate marked provisional pending new-stack re-estimation.
- [x] `docs/MIDTERM_PREP.md` and Week 8 runbook: official proposal guide and verification checklist now distinguish earlier code from new design.
- [x] `docs/uml/` models, environment, ownership and Git workflow: React Native/Expo + FastAPI + Supabase target and official three-person role allocation.

## Technical work required
1. Initialize Expo + TypeScript app in a migration branch; establish navigation, auth UI and map integration.
2. Create/verify Supabase project schema and RLS; define secure backend data-access credentials and interfaces. **Never commit secrets** or place a service-role key in the mobile client.
3. Adapt FastAPI repositories/services from SQLAlchemy to `supabase-py` as required; preserve participation and authorization rules.
4. Agree on who is responsible for login: Supabase Auth versus the existing custom JWT approach. The official PDF identifies Supabase authentication tools but does not fully specify the identity flow. Do not assume both work interchangeably.
5. Rebuild and test mobile UI → REST API → FastAPI services → Supabase flow for activities, Join/Leave, My Activities and chat authorization.
6. Implement message persistence, participant-only chat and 24-hour post-activity closure; test cancellation behaviour and authorization.
7. Execute integration, negative-path and security tests; update CI and deployment docs.
8. Merge only after team review and successful verification.
9. Add the instructor-requested hardware check-in extension without blocking the core MVP: FastAPI device endpoint, Supabase attendance fields/RPC, device authentication, and ESP32 integration after the primary mobile flow is stable.

## Discrepancies and unresolved decisions
- Official PDF has a **13-week** detailed timeline; repository plan currently says **15 weeks**.
- Official PDF lists React Native + Supabase, but committed implementation is Flutter + SQLAlchemy.
- Official PDF says chat closes 24h after activity end in its descriptive section, while page 3's workflow abbreviates closure as occurring when the activity ends; use the explicit 24h statement pending confirmation.
- Official PDF does not fully specify whether Supabase auth is the sole identity provider or how realtime message transport works.
- Any extra requirements beyond the official proposal should be team-reviewed instead of silently treated as approved.

## Unverified implementation — blocking merge as finished MVP

- [ ] Build and verify the React Native (Expo)/TypeScript [starter](../../official-stack/mobile/README.md) on emulator/device; legacy Flutter is still present.
- [ ] Review and test new [FastAPI + supabase-py prototype](../../official-stack/backend/main.py) and [candidate RLS/SQL schema](../../official-stack/backend/schema.sql); legacy SQLAlchemy code still exists.
- [ ] Verify Supabase Auth/JWT approach, policy completeness and auth context in a real Supabase test project (candidate prototype code is untested).
- [ ] Verify map, Join/Leave, My Activities, participant-only chat and 24h lifecycle end-to-end.
- [ ] Execute tests, prepare release/demo evidence and receive team sign-off.

The completed boxes under **Documents** mean text was revised and reviewed for alignment; **they do not certify source implementation or live integration**.
