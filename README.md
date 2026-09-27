# ActivityMap

ActivityMap is a location-based activity discovery and participation mobile application developed as a Software Engineering course project.

## Core product flow

```text
Open Map
  → discover an Activity
  → view Activity Details
  → Join
  → gain access to the Activity participant Chat
  → communicate with participants
  → Activity ends
  → Chat stays open for 24 hours
  → Chat closes automatically

If an activity is cancelled, its chat closes immediately.
```

The activity-specific participant chat is a **core MVP feature**.

## Technology stack

- Mobile client: Flutter + Dart
- Map: flutter_map + OpenStreetMap tiles for the MVP
- Backend: Python + FastAPI
- API: REST over HTTP/HTTPS
- Authentication: JWT bearer tokens
- Password storage: PBKDF2-HMAC-SHA256 with random salt
- Realtime chat: WebSocket or equivalent backend-supported realtime channel
- Database: PostgreSQL
- Persistence: SQLAlchemy + Alembic
- Testing: pytest plus Flutter/UI testing
- Version control: Git + GitHub

## Current implementation status

Weeks 1–6 planning/design are complete.

**Week 7 foundation is complete**:
- FastAPI/PostgreSQL foundation;
- SQLAlchemy ORM models;
- initial Alembic schema;
- repository/service activity slice;
- Flutter client foundation.

**Week 8 MVP slice is implemented and ready for local verification**:
- registration/login;
- JWT authentication;
- activity map and markers;
- activity details;
- authenticated Join/Leave;
- participation persistence;
- participant-only chat access boundary.

See `docs/project-plan/WEEK8_MVP_RUNBOOK.md` for the exact demo steps.

Next: realtime participant chat + message persistence, then organizer/lifecycle and security hardening.
