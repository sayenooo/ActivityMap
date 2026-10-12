# Legacy Backend (Flutter/SQLAlchemy version)

**Important:** Existing code in this directory is the earlier FastAPI/SQLAlchemy/Alembic backend, **not** the official proposal's Supabase client implementation. Preserved for migration and regression reference. Follow [official proposal alignment](../docs/project-plan/PROPOSAL_ALIGNMENT.md); do not represent this as the completed React Native/Supabase MVP.

# ActivityMap Backend

FastAPI backend service for ActivityMap.

## Current status

**Week 8 MVP API slice is implemented and ready for local verification.**

Implemented:

- FastAPI + PostgreSQL + SQLAlchemy;
- initial Alembic schema;
- activity discovery/details API;
- PBKDF2 password hashing;
- JWT access tokens;
- registration/login/me endpoints;
- authenticated Join and Leave;
- capacity, duplicate and inactive-activity validation;
- participant-only chat access boundary;
- lazy enforcement of scheduled chat closure;
- demo seed data;
- health and security unit tests.

## Setup

From `backend/`:

```bash
python -m venv .venv
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and replace `JWT_SECRET_KEY` with a long
random value.

Then:

```bash
alembic upgrade head
python -m scripts.seed_demo
pytest
uvicorn app.main:app --reload
```

Useful endpoints:

- `GET /health`
- `GET /health/db`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `GET /api/v1/activities`
- `GET /api/v1/activities/{id}`
- `POST /api/v1/activities/{id}/join`
- `DELETE /api/v1/activities/{id}/join`
- `GET /api/v1/activities/{id}/chat-access`

## Next increment

Weeks 9–10: realtime messages, My Activities, organizer flow, lifecycle scheduler,
and deeper authorization/security tests.
