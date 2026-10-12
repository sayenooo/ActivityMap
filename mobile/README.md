# Legacy Mobile Client (Flutter)

**Important:** This directory contains Flutter/Dart code from the earlier version. The team-approved official proposal specifies **React Native (Expo) / TypeScript**. This code is preserved for reference until a replacement is built and tested. See [alignment plan](../docs/project-plan/PROPOSAL_ALIGNMENT.md).

# ActivityMap Mobile Client

Flutter/Dart client for ActivityMap.

## Week 8 MVP slice

Implemented in the repository:

- registration and login UI;
- bearer-token API client;
- OpenStreetMap-backed activity map;
- activity markers and details;
- authenticated Join action;
- persistent participation through FastAPI/PostgreSQL;
- participant-only chat access boundary;
- logout and error/loading states.

Realtime chat messages are the next increment.

## One-time Android platform bootstrap on Windows

From `mobile/`:

```powershell
powershell -ExecutionPolicy Bypass -File .\bootstrap.ps1
```

## Run the backend first

From `backend/`:

```bash
pip install -r requirements.txt
alembic upgrade head
python -m scripts.seed_demo
uvicorn app.main:app --reload
```

## Run Android emulator

From `mobile/`:

```bash
flutter pub get
flutter run --dart-define=ACTIVITYMAP_API_BASE_URL=http://10.0.2.2:8000/api/v1
```

For a physical Android phone, use the development computer's LAN IP instead of
`10.0.2.2`.

The MVP map uses `flutter_map` with OpenStreetMap tiles and visible attribution.
