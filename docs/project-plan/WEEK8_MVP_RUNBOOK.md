# ActivityMap — Week 8 MVP Runbook

**Status:** Implementation ready for local verification  
**Date:** 2026-09-27

## Goal

```text
Flutter
 → Register/Login
 → Activity Map
 → FastAPI
 → PostgreSQL activity data
 → Activity Details
 → Join
 → Participation row stored
 → Participant Chat access boundary
```

## Backend

From `backend/`:

```bash
python -m venv .venv
pip install -r requirements.txt
alembic upgrade head
python -m scripts.seed_demo
pytest
uvicorn app.main:app --reload
```

Set a strong local `JWT_SECRET_KEY` in `.env`.

## Flutter

If Android platform files do not exist yet:

```powershell
powershell -ExecutionPolicy Bypass -File .\bootstrap.ps1
```

Then:

```bash
flutter pub get
flutter run --dart-define=ACTIVITYMAP_API_BASE_URL=http://10.0.2.2:8000/api/v1
```

## Demo

1. Create a new account.
2. Confirm the OpenStreetMap map loads.
3. Tap the Campus Coding Meetup marker.
4. Tap **Join Activity**.
5. Tap **Open Participant Chat**.
6. Confirm a chat ID and ACTIVE status are shown.
7. Verify an ACTIVE participation row exists in PostgreSQL.

## Pass Criteria

- Flutter receives activities from FastAPI.
- FastAPI reads them from PostgreSQL.
- registration/login produces a bearer token.
- Join requires authentication.
- Join persists participation.
- duplicate and capacity validation are enforced.
- a non-participant cannot access chat.
- a participant can access an ACTIVE chat.
- activity coordinates appear as map markers.

## Next Increment

Not required for this Week 8 gate:

- realtime WebSocket messages;
- message history;
- My Activities;
- organizer create/edit/cancel UI;
- background +24h chat-close scheduler;
- moderation UI;
- final security audit.
