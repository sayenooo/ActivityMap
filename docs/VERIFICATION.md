# Verification and demonstration

## Automated checks

| Command (from component directory) | Coverage | Limit |
|---|---|---|
| `python -m pytest -q` in `backend` | API authorization, validation, RFID-only contract, failure handling and soft-leave RPC | Supabase responses are mocked |
| `npm test` in `database` | Real PostgreSQL/PGlite transactions, rule checks and RLS with minimal Auth fixtures | Does not emulate Supabase Auth HTTP/PostgREST or concurrent network requests |
| `npm run typecheck` in `mobile` | TypeScript source consistency | Does not run the Android UI |
| `npx expo install --check` in `mobile` | Expo dependency compatibility | Does not verify a device map |
| `npx expo export --platform android` in `mobile` | Metro/Hermes bundle generation | Does not install or run an Android app |

GitHub Actions runs API, database and mobile type checks on pushes and pull requests.

## Required live demonstration

Use **three test accounts, three linked compatible cards, one station and two activities in sequence**. Use an isolated Supabase project and a backend reachable by both Android and ESP32 over HTTPS.

| Scenario | Pass condition |
|---|---|
| Discover and join | User finds a marker, views details, joins once, sees My Activities and participant messages |
| Session renewal | Authenticate, renew token via refresh endpoint, verify the old refresh token is not reused and logout clears local in-memory values |
| Publish/reschedule | Past starts and starts beyond 14 days are rejected; exactly 14 days is allowed |
| Participation | Duplicate join/capacity rejection; joining during an open event works; leaving removes chat access and retains arrival history |
| Enrollment | Authorized admin pairs each test card with the correct account, with participant present |
| Valid tap | Correct event/user becomes CHECKED_IN; timestamp and method are visible |
| Duplicate/invalid tap | Repeated tap adds no attendance; unknown card, nonmember and out-of-window scans fail |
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
