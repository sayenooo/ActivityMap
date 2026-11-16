# ActivityMap

Campus activities on a map, participant chat, and optional RFID arrival confirmation.

**Baseline:** [revised project proposal, 15 October 2026](docs/proposal/ActivityMap_Project_Proposal.pdf). The first pilot serves university students and organizers of campus clubs, workshops and sports activities.

## Product

Students discover an activity, view its details, join and enter its participant chat. For events that enable attendance, a linked test card can be tapped at a shared **ESP32 + RC522** station. The same station can serve the next event after its current assignment ends. An authorized organizer can also confirm arrival manually while connected to the backend.

Hardware attendance is optional for an individual event. **One working station and a card-to-app demonstration are required project deliverables.** A tap records arrival; it does not prove identity or continuous attendance. Missing check-in never creates a no-show penalty.

## One project structure

| Directory | Purpose |
|---|---|
| [mobile](mobile/README.md) | React Native / Expo / TypeScript Android client |
| [backend](backend/README.md) | FastAPI, request validation and Supabase integration |
| [database](database/README.md) | PostgreSQL schema, transactional rules, RLS and database tests |
| [hardware](hardware/README.md) | ESP32 / RC522 firmware and station setup |
| [docs](docs/README.md) | Requirements, architecture, course plan, verification and proposal |

The former Flutter/SQLAlchemy stack and separate migration prototype have been consolidated. Earlier versions remain in Git history; see [cleanup notes](docs/CHANGELOG.md).

## Current implementation

Source covers authentication, discovery, Join/Leave, My Activities, participant text chat, attendance status, organizer APIs, card enrollment APIs and station assignment/check-in. The mobile client polls the selected activity every two seconds for updated attendance.

**This is a prototype, not a completed campus deployment.** The mobile organizer create/edit/attendance screens now exist in the feature branch, but Android device acceptance, profile editing, live Supabase validation and physical board testing remain open. Local checks do not establish the five-second hardware target. See the [status and remaining work](docs/STATUS.md) before reporting progress.

## Start and verify

For a deadline-focused walkthrough, follow the [Android + RFID demo runbook](docs/DEMO_RUNBOOK.md). Detailed setup is in [backend](backend/README.md), [database](database/README.md) and [mobile](mobile/README.md). Use an isolated test Supabase project and the same reachable HTTPS API for the app and station.

```sh
cd backend
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

```sh
cd database
npm ci
npm test
```

```sh
cd mobile
npm ci
npm run typecheck
npm start
```

## Key rules

- Publish or reschedule only to a future start within 14 days.
- Join before or during an event while registration is open and capacity remains.
- Leave removes active membership and chat access; recorded arrival remains in history.
- Normal chat closes 20 hours after the scheduled end. Cancellation immediately makes it read-only for 20 hours after cancellation.
- Check-in requires active membership, an enabled event and its check-in window; repeated taps are idempotent.
- One station serves one active event at a time. QR, public reliability scores, automatic penalties and offline sync are deferred.

## Team

| Member | Proposed ownership |
|---|---|
| Zhansaya | Backend, architecture, participation rules and API tests |
| Anna | Database, card enrollment data, station firmware and assembly; pair with Zhansaya for first integration |
| Paul | Mobile map, activities, chat and attendance views; mobile acceptance and shared security review |

This revised division is a proposal for the team's next working session. Testing, integration, documentation and the demonstration are shared. The [13-week plan](docs/PLAN.md) records planned work, not completed work.
