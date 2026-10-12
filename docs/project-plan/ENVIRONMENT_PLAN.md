# ActivityMap — Development Environment Plan (Official Proposal)

**Target stack:** React Native (Expo)/TypeScript, Python/FastAPI, Supabase-managed PostgreSQL, `supabase-py`, Figma, pytest, Git/GitHub.  
**Status:** Migration not verified; earlier Flutter and SQLAlchemy instructions belong to legacy code on `main`.

## Environments
- **Local development:** Node.js + package manager and Expo toolchain; Python virtual environment for FastAPI; agreed Supabase test project or local Supabase stack.
- **Integration/demo:** one dedicated non-production Supabase backend with reviewed test credentials, consistent schemas and RLS policies; mobile app points to one agreed API base URL.
- **Final delivery:** documented environment-specific deployment/build settings and repeatable test steps by Week 13.

## Frontend setup target
1. Install supported Node.js LTS and Expo-compatible tooling.
2. Initialize React Native/Expo TypeScript project.
3. Keep API URL in approved environment configuration (non-secret public config).
4. Build Login, Map, Activity Detail, Join/Leave and chat-access UI.
5. Use an Android emulator or physical device for validation.

## Backend setup target
1. Create Python virtual environment; install `fastapi`, `uvicorn`, `supabase` (`supabase-py`) and `pytest` dependencies.
2. Configure Supabase project URL and **server-side only** credentials via ignored environment files or secrets management.
3. Keep database access behind backend service/repository adapters.
4. Implement/verify authentication strategy and authorization checks before protected operations.
5. Run unit/API/integration tests and local FastAPI server.

## Supabase setup and security
- Database schema changes need tracked SQL migrations (or another team-agreed migration workflow).
- Define tables, foreign keys, uniqueness and policies covering participants and ownership.
- If user-scoped credentials are used, test RLS using real user JWT contexts.
- A Supabase service-role key **bypasses RLS** and must remain server-side; application-level checks are still required.
- Never commit `.env`, signing secrets, Supabase service keys or personal access tokens.
- Record policy tests (unauthorized edit, non-participant chat, etc.).

## Migration and verification
The original Flutter/SQLAlchemy project must not be described as running the proposal architecture. Before replacing `main`, verify React Native → FastAPI → Supabase for login, discovery, Join persistence and chat authorization; then implement chat messages and complete remaining MVP features. See [alignment checklist](PROPOSAL_ALIGNMENT.md).

The official Proposal schedule ends at **Week 13**, not Week 15.
