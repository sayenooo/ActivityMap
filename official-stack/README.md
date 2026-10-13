# Official Proposal Implementation — Migration Prototype

**Status: source-level prototype only. No successful Expo → FastAPI → Supabase end-to-end test is claimed.** The original legacy Flutter/SQLAlchemy app is preserved separately in this repository.

Official architecture per the team's Project Proposal (pages 1–3):

```text
React Native (Expo) / TypeScript
  → REST / HTTP
FastAPI / Python + service-side validation
  → Supabase client (supabase-py)
Supabase-managed PostgreSQL (+ RLS)
```

## Files
- `mobile/App.tsx`: React Native Expo starter for account, map, activity selection, Join and chat access.
- `mobile/README.md`: Expo template setup.
- `backend/main.py`: candidate FastAPI endpoint slice with Supabase Auth and PostgREST user context.
- `backend/schema.sql`: candidate database tables, RLS and atomic Join RPC.
- `backend/requirements.txt`: Python dependencies.
- `backend/.env.example`: placeholder configuration only, never a real key.

## Backend quick start (after team reviews database/auth design)
```bash
cd official-stack/backend
python -m venv .venv
pip install -r requirements.txt
# Apply and REVIEW schema.sql in an isolated Supabase test project
# Set SUPABASE_URL and SUPABASE_ANON_KEY in local environment
uvicorn main:app --reload
```

No secrets are committed. The backend intentionally uses only Supabase's anon/public key and propagates the authenticated user JWT for RLS. The database function implements atomic capacity checks. The team must review permissions, identity flow and migration idempotency; applying this untested SQL to a production Supabase project is unsafe.

## Instructor-requested hardware extension

The official-stack prototype also contains a candidate ESP32 venue check-in contract. The station calls FastAPI; FastAPI calls an atomic Supabase RPC. The device never receives a service-role key. The prototype uses approved test NFC tags/generated QR credentials unless university student-ID compatibility and privacy are explicitly approved.

See `../docs/design/HARDWARE_INTEGRATION.md`.

## Outstanding for official MVP
- Confirm Supabase Auth approach and database/RLS schema with Anna and Paul.
- Test with actual Supabase project and Android/Expo client.
- Add My Activities, organizer CRUD, message persistence and delivery, proper chat lifecycle worker, moderator screens and comprehensive tests.
- Update existing `backend/` and `mobile/` or merge/restructure only after integration and a team review.
- Re-estimate effort if the stack change materially affects scope.

Details: [alignment checklist](../docs/project-plan/PROPOSAL_ALIGNMENT.md).
