# ActivityMap Mobile Client

Flutter/Dart client for ActivityMap.

## Week 7 status

The repository now contains the first Flutter application layer for the
Flutter → FastAPI → PostgreSQL vertical slice:

- Material 3 application shell;
- configurable backend base URL;
- HTTP API client;
- Activity DTO/model;
- Activity repository;
- activity list screen;
- activity detail screen;
- loading, empty, retry and error states.

The interactive map, authentication, Join and chat are Week 8+ increments.

## One-time Android platform bootstrap on Windows

From `mobile/`:

```powershell
powershell -ExecutionPolicy Bypass -File .\bootstrap.ps1
```

The script generates the Android platform scaffold, restores the ActivityMap
tracked source files, and runs `flutter pub get`.

## Run against local FastAPI

Start the backend, then run from the Android emulator:

```bash
flutter run --dart-define=ACTIVITYMAP_API_BASE_URL=http://10.0.2.2:8000/api/v1
```

For a physical Android phone, replace `10.0.2.2` with the development
computer's LAN IP address.

## Demo data

After `alembic upgrade head`:

```bash
python -m scripts.seed_demo
```

The Flutter screen should then load **Campus Coding Meetup** from PostgreSQL
through FastAPI.
