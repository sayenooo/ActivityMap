# ActivityMap

[**Current Night Edition v341 demo**](https://github.com/sayenooo/ActivityMap/tree/feat/night-category-ux) · [Category PR #62](https://github.com/sayenooo/ActivityMap/pull/62) · [Night Edition base PR #60](https://github.com/sayenooo/ActivityMap/pull/60)

> **Repository navigation:** the default `main` branch is the earlier integration baseline. The tested Night Edition application and current technical documentation are on the linked demo branch, not yet merged. Use the v341 links for the current candidate and the pinned v339 instructions below only as a fallback. Do not launch the older `main` checkout expecting Night Edition.

**Discover activities. Join people. Make plans together.**

ActivityMap is a mobile-first social discovery and event coordination app developed for a Software Engineering semester project. Explore real activities on a map, join an event, talk to its members, plan your schedule and manage attendance.

> **29 November 2026 — Night Edition v339, demo release candidate.** The mobile source at [83df5c8](https://github.com/sayenooo/ActivityMap/commit/83df5c804bea6d0dd82b3eed407d453ce60c43b5) passed 4,675/4,675 local automated tests and TypeScript. The team confirmed the five-tab interface on iPhone through Expo Go. This is not a native store release or complete two-account/physical RFID acceptance.

[Defense demo](https://github.com/sayenooo/ActivityMap/blob/feat/chat-inspired-design-20261129/docs/DEFENSE_DEMO_V339.md) · [Demo and verification](https://github.com/sayenooo/ActivityMap/blob/feat/chat-inspired-design-20261129/docs/RELEASE_CANDIDATE_V339.md) · [Draft release notes](https://github.com/sayenooo/ActivityMap/blob/feat/chat-inspired-design-20261129/docs/RELEASE_NOTES_V339.md) · [Documentation index](https://github.com/sayenooo/ActivityMap/blob/feat/chat-inspired-design-20261129/docs/README.md) · [Original proposal](https://github.com/sayenooo/ActivityMap/blob/feat/chat-inspired-design-20261129/docs/proposal/ActivityMap_Project_Proposal.pdf)

## Category UX — v341 (current demo candidate)

[PR #62](https://github.com/sayenooo/ActivityMap/pull/62) extends Night Edition
with eleven persistent categories, exact filters, colored map pins,
automatic map fitting, and a compact custom-category picker.

**Local evidence:** 355/355 test-file syntax checks; TypeScript PASS;
4,683/4,683 unit tests passed before the Expo dependency update;
Android Metro export (929 modules) passed afterwards. The team confirmed
launch on iPhone through Expo Go. Full category interactions, two-account
live and physical RFID acceptance are not yet confirmed. Metro export and iPhone launch are separate evidence gates. A full repeat
test against the updated dependency tree remains pending. GitHub Actions jobs failed before
executing any steps; no green hosted CI is claimed.

[**Run the current candidate**](docs/NIGHT_CATEGORY_ACCEPTANCE_V341.md) ·
[**Five-minute defense demo**](docs/DEFENSE_DEMO_V341.md) ·
[**Release candidate evidence**](docs/RELEASE_CANDIDATE_V341.md)

The default main branch is the earlier integration baseline, not the
current Night Edition demo. The old organizer/chat launcher branches are
retained for legacy demos only, not the latest integration target.
Preserve uncommitted changes: do not force, reset, or delete them.
For lockfile diagnosis from the repository root, the following command
is read-only without the explicit repair flag:

```powershell
node scripts\repair_mobile_lockfile_v174.cjs
```

The committed `mobile/package-lock.json` is verified against the SDK 58
manifest before installation. The historical Expo 57 lockfile issue is
documented in [v120 readiness](docs/DEMO_FINAL_V120.md); it is not a
claim that the current lockfile is stale. Reproducible mobile CI requires
the strict lockfile gate and the actual test run.

## Screenshots

[**Night Edition v341 screen gallery**](docs/screenshots/v341) — original iPhone captures and separately labeled illustrative concept previews. Only original captures are evidence of the displayed interface.

## Product

Explore → View details → Join → Chat → Attend → Keep in touch.

| Module | Scope |
| --- | --- |
| Explore | Map and list, search, categories, filters, favorites, event details |
| My Events | Current memberships, personal calendar, conflict detection, chat shortcuts |
| Chats | Membership-gated group chat; friendship-gated direct messages; replies, reactions, pins, edit/delete and supported media |
| Organize | Create/edit/cancel activities, roster, check-in, attendance corrections, reusable station assignment |
| Profile | Display name, username, avatar, private settings, friends, blocking and RFID card status |

Night Edition uses a consistent graphite/lavender design across the five tabs. Existing messaging components and server-side policies are preserved.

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

## Historical v339 verification and release boundaries

| Evidence | Status |
| --- | --- |
| Local mobile TypeScript + automated regression at 83df5c8 | PASS, 4,675/4,675 |
| iPhone five-tab interface and final polish | Team-confirmed in Expo Go |
| Backend/database offline and restored-lab integration | Earlier baseline evidence; see release candidate record |
| Full two-account live walkthrough, media playback, physical RFID | Pending |
| Native store builds, closed-app push notifications | Not accepted as released |
| GitHub Actions | Infrastructure blocked; no successful CI claimed |

The verified mobile snapshot, staging backend and future merged release are distinct. [PR #59](https://github.com/sayenooo/ActivityMap/pull/59) contains proposal-aligned integration; [PR #60](https://github.com/sayenooo/ActivityMap/pull/60) adds Night Edition. Neither PR is represented here as merged or an app-store publication. Do not apply SQL to a shared database using legacy setup instructions.

## Repository

| Directory | Purpose |
| --- | --- |
| [mobile/](https://github.com/sayenooo/ActivityMap/tree/feat/chat-inspired-design-20261129/mobile/) | Expo application and mobile tests |
| [backend/](https://github.com/sayenooo/ActivityMap/tree/feat/chat-inspired-design-20261129/backend/) | FastAPI routes, schemas and backend tests |
| [database/](https://github.com/sayenooo/ActivityMap/tree/feat/chat-inspired-design-20261129/database/) | Fresh schema, historical updates, proposal SQL and database tests |
| [hardware/](https://github.com/sayenooo/ActivityMap/tree/feat/chat-inspired-design-20261129/hardware/) | Station firmware and hardware acceptance procedure |
| [scripts/](https://github.com/sayenooo/ActivityMap/tree/feat/chat-inspired-design-20261129/scripts/) | Reproducible checks and test runners |
| [docs/](docs/) | Proposal, architecture, requirements and verification history |

Older notes are retained for traceability. Start with the [current release candidate record](docs/RELEASE_CANDIDATE_V341.md), not dated changelog instructions.
