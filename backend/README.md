# ActivityMap Backend

FastAPI backend service for ActivityMap.

## Current status

Week 7 backend foundation has started.

Implemented:

- FastAPI application entry point;
- application settings via environment variables;
- SQLAlchemy engine/session foundation;
- six initial ORM models: User, Activity, Participation, Chat, Message, Report;
- PostgreSQL connection configuration;
- Alembic migration foundation;
- basic API root endpoint;
- `/health` application health endpoint;
- `/health/db` database connectivity check.

## Stack

- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- psycopg
- pydantic-settings
- pytest (to be added with the first backend test suite)

## Project structure

```text
backend/
├── app/
│   ├── api/
│   │   └── routes/
│   │       └── health.py
│   ├── core/
│   │   └── config.py
│   ├── db/
│   │   └── session.py
│   └── main.py
├── .env.example
├── requirements.txt
└── README.md
```

## Local setup

From the `backend` directory:

```bash
python -m venv .venv
```

Activate the virtual environment and install dependencies:

```bash
pip install -r requirements.txt
```

Create a local environment file:

```bash
cp .env.example .env
```

Update `DATABASE_URL` if your local PostgreSQL credentials are different.

Run the API:

```bash
uvicorn app.main:app --reload
```

Then open:

- API root: `http://127.0.0.1:8000/`
- Swagger docs: `http://127.0.0.1:8000/docs`
- App health: `http://127.0.0.1:8000/health`
- Database health: `http://127.0.0.1:8000/health/db`

## Next backend steps

1. Add SQLAlchemy models for users, activities, participations, chats, messages, and reports.
2. Configure Alembic migrations.
3. Create the initial PostgreSQL schema.
4. Add repository/service layers.
5. Implement registration and login.


## Database migration workflow

After PostgreSQL is running and `.env` contains the correct `DATABASE_URL`:

```bash
alembic revision --autogenerate -m "create initial tables"
alembic upgrade head
```

Run the first backend test with:

```bash
pytest
```
