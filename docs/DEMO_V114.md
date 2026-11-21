# ActivityMap v114 · Demo readiness and acceptance

The v114 gate protects a **physical-phone Expo Go demo**, not production
release approval. It checks the checked-out UX and validates the Expo API
origin before packages, tests or Metro can start. It never performs a write,
network call or password-based login.

## Windows launch

Open CMD in the ActivityMap checkout:

    cd /d C:\Users\sayen\Documents\ActivityMap-demo
    git pull --ff-only origin feat/mobile-organizer-workflow-20261116
    powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093

The launcher:
1. refuses the wrong Git branch or mixed/outdated UX files;
2. creates .env from the safe example if missing (does not overwrite existing);
3. invokes the new Node offline v114 API/config and eight-screen guard;
4. aligns Expo SDK 58, runs TypeScript, all mobile tests and Expo checks;
5. only then starts fresh Metro and shows the QR.

For targeted verification:

    cd /d C:\Users\sayen\Documents\ActivityMap-demo
    node .\scripts\demo_readiness_v114.cjs
    cd mobile
    npm run typecheck
    node --experimental-strip-types --test tests/demoReadiness114.test.mjs tests/activityInvitationCard73.test.mjs tests/chatVisual113.test.mjs
    npm test

### Physical phone versus emulator

For a physical iPhone/Android device, mobile/.env must contain only a
bare HTTPS API origin. Do not use http://10.0.2.2:8000 or
http://localhost:8000 or an origin with /api/v1 appended; they break
phone networking or double-prefix API calls. The gate never prints
values from .env. Keep tokens, passwords, service-role keys and other
credentials out of EXPO_PUBLIC_ variables: Expo bundles them in the app.

For local Android emulators only, -AllowLocalApi may be passed to the
Windows launcher to allow local HTTP origin (localhost, 127.0.0.1,
10.0.2.2, [::1]). This switch is not for the physical iPhone demo.

### Optional read-only staging readiness check

If Python is installed and staging is intended:

    python scripts\check_deployed_api.py

This checks five read-only public/auth endpoints; it does not use the
phone .env automatically. For a different known staging origin pass
--base-url https://your-staging-origin. It does not test writing, login,
Join or chat. If it fails, do not call the backend demo-ready simply
because offline tests passed.

## Hands-on demo runbook

Use two dedicated test accounts only. Avoid touching actual users'
events or running state-changing journey scripts against production.
Every action should be deliberate.

| Segment | Action | Required observation |
|---|---|---|
| Discover | Explore, category, search, Map/List, open event | Real activity and correct title/date/place/status |
| Join | Participant signs in, checks eligibility and joins, opens My Events | Server confirms membership before Joined appears |
| Organize | Organizer opens 3-step wizard, calendar/time, reviews and publishes a test event | Validation blocks bad date/pin and warns about overlaps |
| Chat | Joined account opens group and a dedicated friend's DM, replies/reacts/searches/sends | No duplicate send, no stale permission, iOS input visible |
| Calendar | My Events > Calendar, Month/Week, select date and event | Joined/organized verified; Saved means not booked |
| Privacy | Sign out, switch between two test accounts | No previous account's messages or joined state |
| Closure | Read-only group and Leave confirmation | Read-only cannot send; leaving requires confirmation |

A prerecorded device video can be a fallback but is not proof that the
live backend is ready. Real phone, backend, auth, chat and keyboard
behavior still need separate checks.

## Known limitations

- GitHub Actions may fail before any job starts (runner_id=0,
  steps=0); that is not passing CI. Keep local Windows test results.
- Staging may sleep or be unavailable. Offline tests do not wake it.
- The -SkipInstall launcher flag skips normal reinstall but can still
  repair an outdated Expo SDK 58 lockfile.
- Physical photo/video upload, check-in and moderation require
  authorized device/integration testing.
- Never run scripts/smoke_staging.py against production: it writes
  test events and requires isolated staging credentials.

## v114 code scope

- scripts/demo_readiness_v114.cjs: pure, read-only API/.env and eight
  crucial screen checks, with safe errors.
- scripts/start_mobile_demo_windows.ps1: gate runs before npm/Expo;
  optional local-emulator flag.
- mobile/tests/demoReadiness114.test.mjs: 17 offline checks.
- No new backend API, permissions, migrations or runtime dependency.


## v115 — Offline joined activity journey + isolated smoke-test guard

Do not confuse the two levels of verification:

1. The new **offline, fixture-backed client journey tests** call the
   actual mobile api() adapter with a fake fetch transport. They
   exercise public Explore, login, member verification, explicit Join,
   authorized group chat, message creation, Leave, access revocation,
   and read-only cancelled activity. They compare routes to real FastAPI
   decorators and App.tsx call sites, without calling the internet or
   creating real users, activities or messages.
2. The existing scripts/smoke_staging.py is a **mutating** integration
   test. It is now fail-closed for the shared ActivityMap Render staging
   service and demands explicit isolated-project consent and a matching
   exact allowlisted HTTPS API origin **before authenticating**.
   Environment confirmations are operator acknowledgements only,
   **not proof** that the database behind a URL is actually isolated.

Run non-mutating tests from CMD:

    cd /d C:\Users\sayen\Documents\ActivityMap-demo
    git pull --ff-only origin feat/mobile-organizer-workflow-20261116
    cd mobile
    node --experimental-strip-types --test tests/demoJourney115.test.mjs tests/demoReadiness114.test.mjs tests/activityInvitationCard73.test.mjs
    npm run typecheck
    npm test
    cd ..
    python -m unittest discover -s scripts/tests -v

Never run a mutating smoke script against shared staging or production.
If there is a genuinely separate TEST-only Supabase/Auth project and
matching test API, an operator can set all of the following in their
private terminal (do not commit values): ACTIVITYMAP_TEST_ONLY=YES,
ACTIVITYMAP_ISOLATED_TEST_PROJECT=YES,
ACTIVITYMAP_TEST_ALLOWED_ORIGIN=<exact isolated API origin>,
ACTIVITYMAP_API_BASE_URL=<same isolated API origin>,
along with dedicated ACTIVITYMAP_ORGANIZER_EMAIL/PASSWORD and
ACTIVITYMAP_PARTICIPANT_EMAIL/PASSWORD. The script creates and cancels
test activities, changes membership, sends test chat and may touch
attendance records. The default shared Render staging host is explicitly
denied even when those flags are set.

For read-only deployed API readiness, use:
    python scripts/check_deployed_api.py

Neither the read-only probe nor offline mocks certify real login, Join
or chat permissions on Supabase. Record actual results before a live demo.


## v116 — Real staging API release check

The connected Render staging service received a **successful manual
deployment** on 2026-11-19: commit
53ba6a6d12b9d8feb21c8bd8e26be6a3fa5dbc7c was LIVE, and
199 backend pytest checks passed during Docker build. The linked
Supabase ActivityMap project was ACTIVE_HEALTHY on Postgres 17.11,
with v107 group moderation migration present.

Render auto-deploy is OFF. GitHub pushes **alone** will not update the
API in this workspace. Compare deployed commit against branch
HEAD when making further backend changes. Never assume mobile and
API deployments match solely because Expo launches.

Public, non-mutating HTTP check (requires network):

    python scripts\check_deployed_api.py --require-group-admin-v107

Expected: /health 200, /ready 200, /api/v1/activities 200,
two private endpoints without credentials 401, /openapi.json 200,
four v107 group moderation routes present with expected HTTP methods.

Warnings: historical Render logs showed intermittent 503 on the
**authenticated** chat-notifications endpoint, before the new deploy.
The unauthenticated probe does not test or resolve this; retry
on an authorized test phone/account and inspect current logs if the
problem continues. Security advisor notices around anonymous
SECURITY DEFINER key-based RPCs also merit a separate threat-model
review before production; do not revoke required hardware/auth
functions during a mobile demo without testing them.

## v117 — Notification reliability before demo

A past authenticated /api/v1/me/chat-notifications 503 could leave
unread badges stale. v117 preserves previously verified unread badges
rather than inventing zero on errors, slows retry to 30/60/120 sec,
and adds a same-JWT, read-only RLS fallback on the API if the
PostgREST embedded join returns 503. No service-role bypass or
message-body download is introduced.

For an offline verification on Windows:

    cd /d C:\Users\sayen\Documents\ActivityMap-demo
    git pull --ff-only origin feat/mobile-organizer-workflow-20261116
    cd mobile
    npm run typecheck
    node --experimental-strip-types --test tests/notificationResilience117.test.mjs tests/unreadUI.test.mjs
    npm test
    cd ..
    python -m pytest backend/tests/test_api.py -q

Then open two authorized test accounts on an iPhone and check
group notification counts while receiving a real group message.
If 503 recurs, capture only status, time and endpoint in the test
report — never paste JWTs or private message bodies.

## v118 — My Events group chat recovery

From My Events open any authorized upcoming event group chat. Disconnect
the iPhone from the internet for a moment and return to the app.

Expected: messages already verified remain readable, a clear
connection warning appears, and the composer cannot send, edit,
delete or upload anything until the server re-verifies access.
Use the Retry now button after restoring the network; a successful
verified refresh restores the chat and normal fast polling.

If an authorized test account is actually removed from the group,
the next 403 clears its private history from the UI and leaves a
Retry now option, rather than showing an apparently active chat.

A normal healthy open chat still refreshes every 2s. Failures
back off to 6/12/24/30s, without overlapping calls, and use
no new API route, background task or location permission.

From CMD:
    cd /d C:\Users\sayen\Documents\ActivityMap-demo
    git pull --ff-only origin feat/mobile-organizer-workflow-20261116
    cd mobile
    npm run typecheck
    node --experimental-strip-types --test tests/joinedChatResilience118.test.mjs tests/joinedChatNavigation.test.mjs
    npm test

A real device test is still required for the final acceptance.

## v119 — Cancelled-event chat timing for the final demo

Our Postgres chat-access policy measures the 20-hour read-only
grace period from **cancelled_at** when an activity is cancelled.
If the activity ended normally, it measures from **end_at**.
The mobile UI now uses the same hint across My Events, Chats,
Organizer, and Calendar, instead of continuing to offer a dead
chat link after an early cancellation.

To rehearse using authorized, already-existing test activities:
- For active upcoming events, Join and open the group chat from
  My Events. Confirm the server grants chat-access.
- For a test-only CANCELLED event, check the chat stays read-only
  until cancellation + 20h, then no longer advertises a shortcut.
  Do not cancel real users' activities merely to test the demo.
- For a COMPLETED event, confirm the end_at + 20h window.
- Repeat with a second saved test account to confirm no chat
  access is shared between users.

This change does not add writes, change backend rules or enable
chat access without server authorization. Run the v119 test
commands in docs/VERIFICATION.md on the Windows checkout.
