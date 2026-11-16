# Verification and demonstration

## Automated checks

| Command (from component directory) | Coverage | Limit |
|---|---|---|
| `python -m pytest -q` in `backend` | API authorization, validation, RFID-only contract, failure handling and soft-leave RPC | Supabase responses are mocked |
| `npm test` in `database` | Real PostgreSQL/PGlite transactions, rule checks and RLS with minimal Auth fixtures | Does not emulate Supabase Auth HTTP/PostgREST or concurrent network requests |
| `npm run typecheck` in `mobile` | TypeScript source consistency | Does not run the Android UI |
| `npm test` in `mobile` | Organizer validation, shared API errors, transport security and session-epoch isolation | Node.js 22 strip-types, no Android/native rendering |
| `npx expo install --check` in `mobile` | Expo dependency compatibility | Does not verify a device map |
| `npx expo export --platform android` in `mobile` | Metro/Hermes bundle generation | Does not install or run an Android app |

Offline staging URL-origin security, routing and credential-leakage/redirect checks can run from repository root via `python -m unittest discover -s scripts/tests -v` and are included in the API CI job. The smoke client validates a bare HTTPS origin (loopback HTTP for local testing only), rejects embedded URL credentials/query fragments, refuses HTTP redirects and redacts server error bodies. The smoke test uses root-level `/health` and `/ready`; remaining endpoints use `/api/v1`.

The API adapter must import `./apiConfig.ts` (not an extensionless path), otherwise Node 22's native test loader fails before running assertions. `mobile/tsconfig.json` enables `allowImportingTsExtensions` for its no-emit build.

GitHub Actions is configured for API, database and mobile checks on pushes and pull requests, including mobile unit tests. As of 16 Nov 2026 jobs failed before runner allocation and no steps executed; see [CI blocker](https://github.com/sayenooo/ActivityMap/issues/3). This is not a passing test result.

## Deployment readiness

`GET /health` checks only that the FastAPI process is running. `GET /ready` performs a read-only Supabase activities query. A `200 {\"status\":\"ready\"}` response confirms API-to-database access, **not** Auth, RLS security, chats or the RFID station. It returns a generic 503 without database details when unavailable.

## Required live demonstration

Use **three test accounts, three linked compatible cards, one station and two activities in sequence**. Use an isolated Supabase project and a backend reachable by both Android and ESP32 over HTTPS.

| Scenario | Pass condition |
|---|---|
| Discover and join | User finds a marker, views details, joins once, sees My Activities and participant messages |
| Session renewal | Authenticate, renew token via refresh endpoint, verify the old refresh token is not reused and logout clears local in-memory values |
| Cross-account isolation | Open activity/chat as account A, start a slow network call, sign out and sign in as account B, then confirm A's messages, membership, organizer data and pending responses never appear under B |
| Background polling | Select an event, background the app and verify attendance/chat polling ceases; reopen and verify the selected event refreshes automatically |
| Publish/reschedule | Past starts and starts beyond 14 days are rejected; exactly 14 days is allowed |
| Participation | Duplicate join/capacity rejection; joining during an open event works; leaving removes chat access and retains arrival history |
| Enrollment | Authorized admin pairs each test card with the correct account, with participant present |
| Valid tap | Correct event/user becomes CHECKED_IN; timestamp and method are visible; earliest scan is event start minus 15 minutes, latest is strictly before start plus 30 minutes |
| Duplicate/invalid tap | Repeated tap adds no attendance; unknown card, nonmember, scans before -15 minutes and scans at/after +30 minutes all fail |
| Station reuse | First event ends, station is assigned/confirmed for the second; old assignment cannot receive new scans |
| Connectivity failure | No new success feedback when offline; after connection returns, organizer can confirm manually within the window |
| Access control | Participant cannot read another person's card link/full attendance list or use organizer/admin actions |
| Lifecycle | Completion follows scheduled chat expiry; cancellation shows a read-only notice for 20 hours, then denies chat access |

## Timing sheet

Measure **from physical card tap to visible confirmation in the Android app**, not from API acceptance. Record ten connected trials and whether each took at most five seconds. Target: at least 9/10. Record API/network errors separately; do not silently omit failed trials.

| Trial | Card alias | Tap time | App confirmation time | Delay (s) | Outcome / error |
|---|---|---|---|---|---|
| 1–10 | Fill during test | | | | |

A simulated API request is useful for integration checks but does not meet the physical-station deliverable. If the station fails on demo day, show manual confirmation and report the hardware failure explicitly.

## Optional two-account staging smoke test

The guarded `scripts/smoke_staging.py` test checks a real HTTPS FastAPI + Supabase **test** deployment (not local mocks). It requires two existing, email-verified test accounts and an isolated staging database. It creates one temporary activity, verifies access and records a manual arrival, then **cancels** that activity (does not delete historic test data). Do not point this at a production backend.

Set the following environment variables *locally* (never commit values):
- `ACTIVITYMAP_TEST_ONLY=YES`
- `ACTIVITYMAP_API_BASE_URL=https://your-staging-api.example`
- `ACTIVITYMAP_ORGANIZER_EMAIL` and `ACTIVITYMAP_ORGANIZER_PASSWORD`
- `ACTIVITYMAP_PARTICIPANT_EMAIL` and `ACTIVITYMAP_PARTICIPANT_PASSWORD`

Then run `python scripts/smoke_staging.py` from the repository root. The script tests token rotation, discovery, join/leave, chat visibility, manual check-in, cancellation and the 20-hour expiry metadata. It does **not** verify actual Android map rendering, RFID UID pairing, physical device timings, role security for all endpoints or the 20-hour expiry by waiting 20 real hours. Those remain separate checks.
