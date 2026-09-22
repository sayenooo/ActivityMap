# ActivityMap

ActivityMap is a location-based activity discovery and participation mobile application developed as a Software Engineering course project.

## Core product flow

```text
Open Map
  → discover an Activity
  → view Activity Details
  → Join
  → gain access to the Activity participant Chat
  → communicate with participants
  → Activity ends
  → Chat stays open for 24 hours
  → Chat closes automatically

If an activity is cancelled, its chat closes immediately.
```

The activity-specific participant chat is a **core MVP feature**.

## Technology stack

- Mobile client: Flutter + Dart
- Backend: Python + FastAPI
- API: REST over HTTP/HTTPS
- Realtime chat: WebSocket or equivalent backend-supported realtime channel
- Database: PostgreSQL
- Persistence: SQLAlchemy + Alembic
- Testing: pytest plus mobile/UI testing as appropriate
- Version control: Git + GitHub

## MVP

- User registration, login, logout, and basic profile
- Interactive map-based activity discovery
- Activity markers, preview, details, search, and filtering
- Activity creation and organizer management
- Join / leave flow with duplicate, capacity, and lifecycle validation
- My Activities (joined and created)
- One participant group chat per activity
- Automatic chat access after successful Join
- Participant-only chat authorization
- Persistent chat messages
- Automatic chat closure 24 hours after an activity ends; immediate closure when cancelled
- Basic reporting and moderation
- Persistent relational database storage
- Authentication, authorization, input validation, and error handling

## Repository structure

```text
ActivityMap/
├── backend/              # FastAPI backend
├── mobile/               # Flutter mobile client
├── docs/
│   ├── design/           # architecture, ERD, DB schema, UI wireframes
│   ├── project-plan/     # SDLC, COCOMO, WBS, schedule, workflow, ownership
│   ├── srs/              # SRS, use cases, final validation
│   └── uml/              # system/UML models
├── .gitignore
└── README.md
```

## Current project status

Completed planning artifacts include:

- requirements baseline and use cases;
- SDLC selection and justification;
- COCOMO estimation;
- WBS;
- system architecture and UML models;
- UI wireframes;
- ERD and implementation-ready database schema;
- 15-week project schedule;
- Git workflow;
- development environment plan;
- task ownership plan.

Week 7 — Core Implementation is now in progress. The FastAPI foundation, PostgreSQL/SQLAlchemy connection layer, initial ORM models, Alembic migration setup, health endpoints, and first backend test are in the repository.
