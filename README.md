# ActivityMap

![Project overview — ActivityMap](docs/portfolio-cover.svg)

**Discover activities. Join people. Make plans together.**

A mobile-first campus activity discovery and event coordination platform, built as a Software Engineering semester project. Find activities, join eligible events, coordinate with participants, organize meetups, and manage attendance.

[**Explore the current demo source**](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux/) · [**Run the app**](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/NIGHT_CATEGORY_ACCEPTANCE_V341.md) · [**Defense walkthrough**](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/DEFENSE_DEMO_V341.md) · [**Test report**](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/RELEASE_CANDIDATE_V341.md)

| Demo candidate | Mobile regression | Device |
| --- | --- | --- |
| Night Edition v341 | 4,683 / 4,683 local tests passed | iPhone Expo Go launch confirmed |

> Tests ran before the interactive Expo dependency update; Android Metro export passed afterwards (929 modules). Full post-update regression, live two-account/device acceptance and physical RFID acceptance are pending. Earlier hosted GitHub Actions jobs failed before executing steps. An earlier [main CI run](https://github.com/sayenooo/ActivityMap/actions/runs/48835980806) passed API but failed mobile and database. Following [main database source recovery](docs/MAIN_DB_SOURCE_RECOVERY_20261212.md), [main CI run 48838090543](https://github.com/sayenooo/ActivityMap/actions/runs/48838090543) passed all three jobs (mobile, API and database) at `f5062e8`. This verifies that main revision, not post-update v341 candidate acceptance or the live database. For the post-update v341 candidate, acceptance is still pending and no green hosted CI is claimed. The [initial main check after test-fixture hardening](https://github.com/sayenooo/ActivityMap/actions/runs/50234306583) passed API and database but had two mobile documentation assertion failures. After clarifying the revision-specific acceptance wording, [main CI run 50243431443](https://github.com/sayenooo/ActivityMap/actions/runs/50243431443) passed mobile, API and database at `dd72e19`: 4,682 mobile tests passed, zero failed, one skipped (4,683 total). This is hosted main-branch verification, not confirmation of post-update v341 device or physical RFID acceptance.

[**Final presentation — 14-slide outline**](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/PRESENTATION_V341.md)

## Engineering overview

**React Native · TypeScript · Python · FastAPI · PostgreSQL · Supabase**

A university team project exploring reliable, location-based social coordination, from mobile discovery to authenticated event membership and attendance.

| Engineering concern | Design |
| --- | --- |
| Discovery | Map/list navigation, filters and event details |
| Registration integrity | Transactional database operations and participation constraints |
| Access control | JWT, row-level security, authorized group messaging and friendship-gated DMs |
| Delivery and verification | Render staging API, Expo mobile candidate and documented regression evidence |

[API reference](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/API_REFERENCE_V339.md) · [Data model](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/DATA_MODEL_V339.md) · [Acceptance evidence](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/RELEASE_CANDIDATE_V341.md)

Results are team-level and tied to the documented candidate revisions; the current hosted CI and physical RFID acceptance limitations are stated above.

## Product

| Screen | What it does |
| --- | --- |
| Explore | Discover activities on a map or list; filter across 11 preset and custom categories |
| My Events | View actual memberships, saved plans, calendar and schedule conflicts |
| Chats | Authorized event group chat and friendship-gated direct messages |
| Organize | Create, review, publish, edit and manage activities and attendance |
| Profile | Manage account, friends, privacy, blocking and RFID card status |

**User journey:** Explore → Activity details → Join → Chat → Attend.

[Screen-by-screen showcase](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux/docs/screenshots/v341) — interface walkthrough and screenshot inventory; image files prepared but not yet committed. Illustrative previews use fictional data and are not test evidence.

## Architecture

```mermaid
flowchart LR
  U["iPhone / Android · Expo + React Native"] -->|"HTTPS + JWT"| API["FastAPI · Render staging"]
  API -->|"Caller-scoped JWT / restricted RPC"| DB["Supabase Auth + PostgreSQL"]
  API --> ST["Private Supabase Storage"]
  RFID["ESP32 + RC522 station · pilot"] -->|"HTTPS + device credential"| API
```

- Mobile: React Native, TypeScript, Expo SDK 58, react-native-maps and OpenStreetMap tiles.
- Backend: Python / FastAPI, deployed on Render staging.
- Data: Supabase Auth, PostgreSQL transactional RPCs and row-level security; private media storage.
- Hardware: ESP32/RC522 station implementation; physical acceptance still pending.

## Software Engineering deliverables

| Deliverable | Link |
| --- | --- |
| Project proposal | [Original PDF](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/proposal/ActivityMap_Project_Proposal.pdf) |
| SRS and use cases | [Requirements](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/REQUIREMENTS.md) |
| UML and architecture | [Architecture](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/ARCHITECTURE.md) |
| Logical ERD | [Data model](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/DATA_MODEL_V339.md) |
| REST API | [API reference](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/API_REFERENCE_V339.md) |
| Project plan and WBS | [Plan](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/PLAN.md) |
| Testing | [v341 evidence](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/RELEASE_CANDIDATE_V341.md) |
| Defense | [Five-minute English demo](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/DEFENSE_DEMO_V341.md) · [Q&A baseline](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/DEFENSE_QA_V339.md) |

## Run the demo

Use the [v341 Windows + Expo instructions](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/NIGHT_CATEGORY_ACCEPTANCE_V341.md) and an authorized demo account. The [v339 verified fallback](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/RELEASE_CANDIDATE_V339.md) is available if needed.

Staging API: [Health](https://activitymap-api-staging.onrender.com/health) · [Readiness](https://activitymap-api-staging.onrender.com/ready) · [OpenAPI](https://activitymap-api-staging.onrender.com/docs).

## Source layout

| Directory | Purpose |
| --- | --- |
| [mobile/](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux/mobile) | Expo / TypeScript application and tests |
| [backend/](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux/backend) | FastAPI routes and server tests |
| [database/](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux/database) | PostgreSQL schema, RLS and database checks |
| [hardware/](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux/hardware) | ESP32 / RC522 station and acceptance procedure |
| [scripts/](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux/scripts) | Verification and test runners |
| [docs/](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/README.md) | Complete technical documentation |

## Version and release status

### Historical safeguards and current acceptance boundary

The [v120 historical record](docs/DEMO_FINAL_V120.md) is separate from the [v341 current candidate](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/NIGHT_CATEGORY_ACCEPTANCE_V341.md). Historical organizer branches are legacy demos, not the latest integration target. Preserve uncommitted changes: do not force, reset, or delete them.

The historical Expo 57 lockfile issue is not a
claim that the current lockfile is stale. Inspect the committed `package-lock.json` with the strict lockfile gate before installation. For the older main diagnostic, run `node scripts\repair_mobile_lockfile_v174.cjs` from the repository root; it is read-only without the explicit repair flag. Prefer the current candidate runbook and do not regenerate a lockfile merely to launch the demo.

Prior Metro export and iPhone launch evidence do not replace full post-update regression. Live two-account/device and physical RFID acceptance are not yet confirmed.

### Main CI recovery (12 December 2026)

The [recovered main revision](https://github.com/sayenooo/ActivityMap/actions/runs/48838090543) passed mobile, API and isolated database jobs: mobile 4682 passed, 0 failed, 1 Windows-only check skipped; database 17/17. See [source recovery and exact evidence](docs/MAIN_DB_SOURCE_RECOVERY_20261212.md). This is not acceptance of the separate v341 demo branch, live Supabase, or physical RFID. The earlier failures below are retained as history.

### Earlier main CI diagnostic (12 December 2026)

The [run at a115822](https://github.com/sayenooo/ActivityMap/actions/runs/48835980806) recorded mobile 4,674/4,682 passing tests, database 1/2 passing tests, and successful API checks. Seven mobile failures referenced missing historical README safeguards; another referenced a missing review-only lifecycle SQL file. The database test reported PostgreSQL syntax error 42601. The main schema also requires separate review: malformed declarations and repeated definitions were observed. No SQL is applied to staging or production by this documentation repair. The current candidate branch remains distinct.



The default main branch is the earlier integration baseline. The current demo is on `feat/night-category-ux` ([PR #62](https://github.com/sayenooo/ActivityMap/pull/62)), based on [PR #60](https://github.com/sayenooo/ActivityMap/pull/60) and [PR #59](https://github.com/sayenooo/ActivityMap/pull/59). PR #61 is a separate historical category prototype. The current candidate is not merged or published as a native store release. Preserve local changes and use the current runbook instead of historical database setup instructions.

<details>
<summary>Historical v339 fallback and baseline operating notes</summary>

## Run the verified v339 fallback — Windows + iPhone

Prerequisites: Git, Node.js 22, SDK 58-compatible Expo Go and network access. Use a **new folder** to avoid overwriting existing work.

```powershell
git clone --branch feat/chat-inspired-design-20261129 https://github.com/sayenooo/ActivityMap.git ActivityMap-Night-Demo
cd ActivityMap-Night-Demo
git checkout --detach 83df5c804bea6d0dd82b3eed407d453ce60c43b5
cd mobile
npm ci --no-audit --no-fund
npm run typecheck
npm test
```

Proceed only if installation, TypeScript and tests succeed. The validated source uses the committed lockfile; no local lockfile repair is required for the recorded demo run.

```powershell
$env:EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL = "https://activitymap-api-staging.onrender.com"
npx expo start --clear --port 8099 --tunnel
```

Scan the QR code with the iPhone camera and open Expo Go. Render staging may sleep after inactivity. Use an authorized demo account; do not publish credentials. Email sign-in is the demonstrated path; username sign-in on staging requires separate server-side configuration and verification.

API: [Health](https://activitymap-api-staging.onrender.com/health) · [Readiness](https://activitymap-api-staging.onrender.com/ready) · [OpenAPI UI](https://activitymap-api-staging.onrender.com/docs).

## Current rules

- New activities start within 14 days; registration and voluntary departure close at the scheduled start.
- Group chat access requires server authorization and an ACTIVE event before its scheduled end. Cancellation or completion closes access immediately (proposal-aligned branch; older documentation describes the retired 20-hour policy).
- Direct messages require an accepted friendship; blocking revokes private-message access.
- Attendance is recorded only under the configured check-in rules. A card scan is evidence of arrival, not continued presence.
- Authorization remains in the backend and database; client-side UI visibility is not an access grant.

Earlier v339 source: [83df5c8](https://github.com/sayenooo/ActivityMap/commit/83df5c804bea6d0dd82b3eed407d453ce60c43b5), 4,675/4,675 local tests and iPhone UI acceptance. See [v339 record](https://github.com/sayenooo/ActivityMap/blob/feat/night-category-ux/docs/RELEASE_CANDIDATE_V339.md).

</details>
