# Official Project Proposal alignment — migration checklist

**Status:** Documentation alignment in progress; technical migration pending.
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

## Documents that need to be revised (not yet proof of code)
- [x] Repository landing page (`README.md`) — reflects official proposal and clearly marks current implementation mismatch.
- [x] Migration checklist (this file).
- [ ] `docs/srs/README.md` and `docs/srs/USE_CASES.md`: confirm scope/actors/FR/NFR against proposal; reconcile cancellation and post-completion chat timing.
- [ ] `docs/design/SYSTEM_DESIGN.md`: React Native/Expo, Supabase, RLS security boundaries and API layering.
- [ ] `docs/design/ERD.md` and physical DB plan: Supabase tables, FKs, policies and schema migrations.
- [ ] `docs/design/UI_WIREFRAMES.md`: preserve feature flows, update implementation references.
- [ ] `docs/project-plan/PROJECT_SCHEDULE.md`: 13-week timeline per official proposal.
- [ ] `docs/project-plan/COCOMO_ESTIMATION.md` and `WBS.md`: review affected effort/task estimates.
- [ ] `docs/MIDTERM_PREP.md` and Week 8 runbook: distinguish old prototype from proposed architecture.
- [ ] `docs/uml/` diagrams, environment and ownership documents: align with the official stack.

## Technical work required
1. Initialize Expo + TypeScript app in a migration branch; establish navigation, auth UI and map integration.
2. Create/verify Supabase project schema and RLS; define secure backend data-access credentials and interfaces. **Never commit secrets** or place a service-role key in the mobile client.
3. Adapt FastAPI repositories/services from SQLAlchemy to `supabase-py` as required; preserve participation and authorization rules.
4. Agree on who is responsible for login: Supabase Auth versus the existing custom JWT approach. The official PDF identifies Supabase authentication tools but does not fully specify the identity flow. Do not assume both work interchangeably.
5. Rebuild and test mobile UI → REST API → FastAPI services → Supabase flow for activities, Join/Leave, My Activities and chat authorization.
6. Implement message persistence, participant-only chat and 24-hour post-activity closure; test cancellation behaviour and authorization.
7. Execute integration, negative-path and security tests; update CI and deployment docs.
8. Merge only after team review and successful verification.

## Discrepancies and unresolved decisions
- Official PDF has a **13-week** detailed timeline; repository plan currently says **15 weeks**.
- Official PDF lists React Native + Supabase, but committed implementation is Flutter + SQLAlchemy.
- Official PDF says chat closes 24h after activity end in its descriptive section, while page 3's workflow abbreviates closure as occurring when the activity ends; use the explicit 24h statement pending confirmation.
- Official PDF does not fully specify whether Supabase auth is the sole identity provider or how realtime message transport works.
- Any extra requirements beyond the official proposal should be team-reviewed instead of silently treated as approved.
