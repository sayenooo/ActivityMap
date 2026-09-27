# ActivityMap Backend

FastAPI backend service for ActivityMap.

## Current status

**Week 7 backend foundation is implementation-ready.**

Implemented:

- FastAPI application entry point;
- environment-based settings;
- PostgreSQL + SQLAlchemy engine/session;
- ORM models: User, Activity, Participation, Chat, Message, Report;
- Alembic configuration plus an initial schema migration;
- repository/service layering foundation;
- `GET /api/v1/activities`;
- `GET /api/v1/activities/{activity_id}`;
- root, application health, and database health endpoints;
- demo seed command for the first Flutter → FastAPI → PostgreSQL vertical slice;
- pytest health test.

## Local setup

From the `backend` directory:

```bash
python -m venv .venv
pip install -r requirements.txt
```

Create `.env` from `.env.example` and ensure PostgreSQL is running.

Apply the schema:

```bash
alembic upgrade head
```

Optional demo data:

```bash
python -m scripts.seed_demo
```

Run the API:

```bash
uvicorn app.main:app --reload
```

Useful endpoints:

- `http://127.0.0.1:8000/`
- `http://127.0.0.1:8000/docs`
- `http://127.0.0.1:8000/health`
- `http://127.0.0.1:8000/health/db`
- `http://127.0.0.1:8000/api/v1/activities`

Run tests:

```bash
pytest
```

## Next implementation target

Week 8:

```text
Flutter
 → FastAPI activities API
 → PostgreSQL
 → Activity Details
 → Join
 → Participation stored
 → Chat access boundary
```
