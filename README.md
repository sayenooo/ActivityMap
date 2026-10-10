# ActivityMap

**ActivityMap** is a mobile application for discovering location-based activities on a map, joining them, and communicating in an activity-specific participant chat. Built for a **Software Engineering** course project.

> **Status — 10 October 2026:** Weeks 1–6 documentation/design and Week 7 technical foundation are complete. The Week 8 Flutter ↔ FastAPI ↔ PostgreSQL MVP slice is implemented in source code, but its full local end-to-end demonstration **has not yet been verified**. This is a work-in-progress course project, not a released application.

## Start here — Project Proposal / Midterm

| What to study | Repository document |
|---|---|
| One-page preparation guide, slide outline, speaking points, Q&A | [Midterm preparation](docs/MIDTERM_PREP.md) |
| Project purpose, functional and non-functional requirements | [SRS](docs/srs/README.md) and [Use Cases](docs/srs/USE_CASES.md) |
| Why Incremental SDLC was selected | [SDLC Justification](docs/project-plan/SDLC_JUSTIFICATION.md) |
| COCOMO effort estimate and work packages | [COCOMO](docs/project-plan/COCOMO_ESTIMATION.md) and [WBS](docs/project-plan/WBS.md) |
| Architecture, ERD and user interface design | [System Design](docs/design/SYSTEM_DESIGN.md), [ERD](docs/design/ERD.md), [Wireframes](docs/design/UI_WIREFRAMES.md) |
| Roadmap and milestones | [15-week project schedule](docs/project-plan/PROJECT_SCHEDULE.md) |
| How to launch/check the Week 8 MVP | [Week 8 MVP Runbook](docs/project-plan/WEEK8_MVP_RUNBOOK.md) |

Full documentation index: [docs/README.md](docs/README.md).

## Product flow

```text
Open Map → Discover Activity → Activity Details → Join
 → Participant-only Activity Chat → Communicate
 → Activity completes → Chat stays open for 24 hours → Chat closes
```

- Only current activity participants have chat access.
- Leaving an activity revokes participant chat access.
- Cancelling an activity closes its chat immediately.
- **Real-time messaging and message persistence are planned core MVP work**, not completed Week 8 functionality.

## Technology

- **Mobile:** Flutter / Dart; `flutter_map` and OpenStreetMap tiles.
- **Backend:** Python / FastAPI; REST API and JWT bearer authentication.
- **Database:** PostgreSQL with SQLAlchemy and Alembic migrations.
- **Planned real-time communication:** WebSocket or equivalent authenticated channel.
- **Testing:** pytest; backend GitHub Actions CI.

## What is implemented vs. pending

| Implemented in source (Weeks 7–8) | Still to implement / verify |
|---|---|
| Backend project, ORM models, migrations, demo seed | Local device + database end-to-end MVP verification |
| Register/login, JWT, password hashing | Real-time chat, history and message storage |
| Activity retrieval, OpenStreetMap markers and details | My Activities and organizer create/edit/cancel flow |
| Authenticated Join/Leave, persistent participation | Scheduled chat closure job, moderation and full security audit |
| Chat access restrictions; preliminary tests + CI | Integration/UI testing, packaging and deployment |

**Important:** Having source code does not establish that the whole app has been successfully run end to end.

## Repository structure

```text
.github/workflows/  Backend CI
backend/            FastAPI, SQLAlchemy, migrations, tests
mobile/             Flutter mobile client
docs/srs/           Requirements and use cases
docs/design/        Architecture, wireframes, ERD, database schema
docs/uml/           System/UML models
docs/project-plan/  SDLC, estimation, WBS, schedule, workflow, Week 8 runbook
docs/MIDTERM_PREP.md Presentation preparation
```

## Development / verification

Follow the commands and pass criteria in [Week 8 MVP Runbook](docs/project-plan/WEEK8_MVP_RUNBOOK.md). Do not commit real `.env` files, passwords, API tokens, local build output or generated Flutter/Android files to the repository.

For a clean **local copy of the published GitHub state**, clone the repository into a new directory:

```bash
git clone https://github.com/sayenooo/ActivityMap.git
```

This only copies the version on GitHub; it does not run the app automatically.
