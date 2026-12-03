# ActivityMap — runnable Android & RFID demo checklist

This runbook is for a **separate test Supabase project**. It is not proof that
the live demo has passed. Do not use production data, student passwords, or
personal RFID identifiers. No fake check-in success is allowed.

## A. Database prerequisites

1. In the selected test Supabase project, apply `database/schema.sql` **once
   on a new/empty installation**. Never rerun it against existing ActivityMap
   tables; see `database/README.md` for migration guidance.
2. Create/verify two test Auth users (organizer and participant). For the RFID
   demo, use a third account and three compatible test cards.
3. The committed `backend/.env.example` already contains the **real staging
   project URL and publishable-only API key**. From the repository root in
   PowerShell, copy it once (without overwriting any existing local config):

   ```powershell
   if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
   ```

   The file `backend/.env` stays out of Git. Never place a secret/service-role
   key in it. Only the publishable key is present in the checked-in example.
4. Provision one authorized admin and station only if doing the optional RFID
   demonstration; see `database/README.md` and `hardware/README.md`.

## B. Offline code checks (Windows)

From the **repository root** in PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify_windows.ps1
```

Requires Node.js 22 and Python 3.12/3.13. This runs backend pytest, offline
staging checks, PGlite database tests, mobile TypeScript/tests and Expo
dependency validation. It does not need the Supabase test project, but package
installation requires internet access. **Any failed command is a blocker**;
do not report the build as passing.

### Optional live Supabase Data API check

Once `backend/.env` exists, run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify_windows.ps1 -SkipInstall -CheckSupabase
```

The additional preflight sends one **read-only GET** to the staging Supabase
`activities` Data API, refusing redirects and hidden/secret keys. A passing
check proves the public Data API can be read from **that computer**, not that
FastAPI Auth, real user sessions or Android work. Omit `-SkipInstall` on the
first verification run; use it only after dependencies were installed.

### Render GitHub access blocker

Render workspace **My Workspace** was selected for staging. The attempt to
create the free `activitymap-api-staging` service was rejected because Render
could not fetch the private GitHub repository URL. No Render service was
created. To resolve:

1. In the Render Dashboard, open **Account Settings → Git Providers** (or
   the Git provider connection flow presented by Render).
2. Connect GitHub and grant Render access specifically to the private
   `sayenooo/ActivityMap` repository; GitHub organization approvals may
   be required. Do **not** make the repository public.
3. Re-try staging deployment with root Docker context `backend`, Dockerfile
   `backend/Dockerfile`, Singapore region and the free plan. Use the
   `feat/mobile-organizer-workflow-20261116` branch; leave auto-deploy off.
4. Only after Render reports the service live, verify `/health` and
   `/ready` at the supplied HTTPS origin.

### Run the deployed API check (no test accounts needed)

Render reports that `activitymap-api-staging` is **live** at
`https://activitymap-api-staging.onrender.com`. A live service status is
not a substitute for HTTP endpoint checks.

From the repository root on Windows:

```powershell
python scripts\check_deployed_api.py
```

Or, after installing verification dependencies, run it alongside the full
local checks:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify_windows.ps1 -SkipInstall -CheckRender
```

This makes **five read-only GET requests** with no user credentials:
`/health` (200), `/ready` (200), `/api/v1/activities` (200),
`/api/v1/me` (401 without a bearer token), and `/openapi.json` (200).
It refuses redirects and reports only endpoint/status errors, never raw
response bodies. It gives the first request up to 75 seconds to account for
potential free-tier cold starts. There is **no** user registration, joining,
chat or hardware check-in in this probe. A failed probe means the integration
is not yet validated.

## C. Start API locally

Open a PowerShell terminal, from the repository root:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --env-file .env --reload --host 0.0.0.0 --port 8000
```

The verification script in step B creates `backend/.venv`. Confirm
`http://localhost:8000/health` returns `{"status":"ok"}`, then
`http://localhost:8000/ready` returns `{"status":"ready"}`.
Health alone proves only that FastAPI is running; readiness proves only that
the backend can read the activities table. If readiness returns 503, check
test-project URL/key, schema and connectivity before starting the app.

## D. Start Android app

Copy `mobile/.env.example` to `mobile/.env`. For an **Android emulator**
on the same development computer, use:

```dotenv
EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=http://10.0.2.2:8000
```

Then in a second terminal:

```powershell
cd mobile
npm ci
npm run typecheck
npm test
npm start
```

Open the project on the Android emulator. For a **physical phone or ESP32**,
do not use emulator/localhost HTTP or a private LAN HTTP endpoint. Deploy the
FastAPI backend to a reachable HTTPS origin and update the mobile environment.
Use a compatible Expo/native build and provision Google Maps SDK access as
required by the Android map configuration. Changing `.env` requires restarting
Expo. Never embed a service-role key in the mobile bundle.

## E. Minimum acceptance journey

- **Organizer account:** Sign in → Organize → Create activity → tap
  **Quick test: event starts in 10 min** → choose campus map pin, title,
  category and location → Publish.
- **Participant account:** Sign in → Explore → find the activity marker/card
  → Join → My Activities → reopen → send a chat message.
- **Organizer:** Open the created event → Manage → Attendance →
  **Manually confirm arrival** while the -15/+30 minute window is open.
- **Participant:** Reopen the event and confirm `CHECKED_IN` appears with
  the server-confirmed method/time. Leave the activity; verify chat access
  stops for the former participant.
- **Lifecycle:** Cancel a separate test activity; verify the notice and
  read-only state. The backend enforces expiry at cancellation +20 hours or
  scheduled end +20 hours. The demo can inspect `closes_at`, but does not
  prove real-time expiry without a time-controlled test.

## F. Additional required RFID acceptance

Use **three test accounts, three linked test cards, one real ESP32 + RC522
station and two sequential activities**. Provision the station secret and
CA in untracked `config.h` and use verified HTTPS. The station now refuses
requests if Wi-Fi or SNTP clock synchronization is unavailable. The organizer
must explicitly confirm each assigned activity. A valid tap records arrival;
duplicate, stale-assignment, unknown and nonmember scans must fail safely.
Measure ten physical tap-to-visible-app trials, with a target of at least
9/10 within five seconds. Do not claim this target without physical results.
Step-by-step procedure (French, section 11 for the events and timed trials):
[hardware/docs/GUIDE_HARDWARE.md](../hardware/docs/GUIDE_HARDWARE.md).

## G. Blockers to record honestly

GitHub Actions may fail before runner assignment: if a job has zero steps,
it is an **infrastructure failure**, not a source-code test verdict.
A separate Android build, reachable Supabase Auth/PostgREST, live permission
tests and physical RFID remain necessary even after all offline checks pass.
The feature branch stays a draft until acceptance is demonstrated.
