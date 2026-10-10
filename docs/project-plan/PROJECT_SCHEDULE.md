# ActivityMap — Project Schedule and Timeline

**Version:** 1.0  
**Status:** Final — Week 6  
**SDLC:** Incremental Model

## 1. Purpose

This schedule converts the approved 15-week course roadmap into an implementation timeline with dependencies and milestones.

## 2. Semester Timeline

| Week | Phase | Main Work | Deliverable / Milestone |
|---|---|---|---|
| 1 | Ideation & Proposal | Problem, vision, scope, team roles, technical direction | Project Proposal + Team Roster |
| 2 | Requirements Analysis | Stakeholders, actors, user needs, FR/NFR, UI and DB scope | SRS Draft |
| 3 | SDLC Selection | Compare SDLC models, select Incremental, validate SRS | Final SRS + SDLC Justification |
| 4 | Estimation & WBS | COCOMO and work decomposition | COCOMO Report + WBS |
| 5 | System Design | Architecture, UML, UI wireframes, ERD | System Design Package |
| 6 | Project Planning | Timeline, Git workflow, environments, DB schema, ownership | Project Schedule + Repository Plan |
| 7 | Core Implementation | FastAPI foundation, PostgreSQL connectivity, repositories/services, REST foundation, Flutter structure | Working DB Connectivity + Core Modules |
| 8 | MVP / Midterm | First end-to-end Flutter → FastAPI → DB vertical slice | MVP Demonstration |
| 9 | Software Reuse | Reusable packages/components and external integrations | Reused Components Integrated |
| 10 | Security Engineering | Authentication, authorization, validation, safe DB operations, security tests | Security Implementation / Audit |
| 11 | Final Feature Sprint | Complete agreed MVP, chat/lifecycle polish, UI/UX, error handling | Feature-Complete Codebase |
| 12 | Integration & Review | Cross-module integration, code review, refactoring | Release Candidate |
| 13 | Testing & Completion | Unit, integration, API/UI, negative-path tests | Final Source + Test Report |
| 14 | Deployment & Handover | Mobile build, backend run/deployment guide, user and maintenance docs | Distribution Package + Manuals |
| 15 | Presentation | Live demo, architecture, database, security/testing, lessons learned | Final Presentation + Demo |

## 3. Gantt-Style View

Legend: `██` active focus, `●` milestone.

```text
Workstream                         W1 W2 W3 W4 W5 W6 W7 W8 W9 W10 W11 W12 W13 W14 W15
---------------------------------------------------------------------------------------
Proposal & scope                   ██ ●
Requirements                         ██ ██ ●
Planning / estimation                    ██ ██ ●
System design                              ██ ●
Project planning                              ██ ●
Backend foundation                               ██ ██
Database & repositories                           ██ ██ ██
Flutter foundation                               ██ ██ ██
Auth & user accounts                              ██ ██    ██
Map / discovery                                   ██ ██ ██ ██
Activity management                               ██ ██ ██ ██
Participation / My Activities                     ██ ██ ██ ██
Participant chat                                     ██ ██ ██ ██
Security                                                ██ ██ ██
Integration                                      ██ ● ██ ██ ██
Testing                                                ██ ██ ██ ██
Deployment / handover                                              ██
Presentation                                                          ██ ●
```

## 4. Implementation Increments

### Increment 1 — Foundation
**Target:** Week 7

- FastAPI project structure;
- PostgreSQL connection;
- SQLAlchemy session/repository foundation;
- Flutter project structure;
- configuration and environment handling;
- health/basic API endpoint.

### Increment 2 — Core Vertical Slice
**Target:** Week 8

- registration/login foundation;
- map screen;
- activity retrieval and details;
- one working path from Flutter to API to DB;
- create/join basics if time permits within the midterm slice.

### Increment 3 — Participation and Chat
**Target:** Weeks 9–10

- join/leave validation;
- capacity and duplicate rules;
- My Activities;
- one activity ↔ one participant chat;
- chat authorization;
- realtime message delivery;
- message persistence.

### Increment 4 — Organizer, Moderation and Lifecycle
**Target:** Weeks 10–11

- create/edit/cancel activity;
- ownership authorization;
- activity end processing;
- automatic chat closure;
- reporting and basic moderation.

### Increment 5 — Stabilization and Delivery
**Target:** Weeks 12–15

- integration;
- regression and negative-path testing;
- refactoring;
- deployment/package preparation;
- documentation;
- final demo.

## 5. Critical Path

The critical implementation path is:

```text
Database connectivity
      ↓
User/Auth foundation
      ↓
Activity persistence + API
      ↓
Map + Activity Details
      ↓
Join / Participation
      ↓
Participant Chat
      ↓
Activity lifecycle / 24h Chat closure
      ↓
End-to-end integration
      ↓
Testing + release
```

A delay in the early backend/database or mobile/API integration stages can delay nearly every later feature.

## 6. Week 8 MVP Gate

The Week 8 demonstration should prove at least one complete vertical flow through the custom UI and persistent backend.

Preferred demonstration:

```text
Login
 → Open Map
 → Load Activities from Backend
 → Open Activity Details
 → Join Activity
 → Participation Stored in PostgreSQL
 → Open Participant Chat
```

If realtime chat is not fully complete by the midterm gate, the project must still demonstrate persistent join state and the chat access boundary; the full messaging flow remains a core MVP requirement for later increments.

## 7. Scope Control

After Week 6, changes that materially increase scope must be evaluated against the schedule before acceptance.

The following remain outside the initial MVP unless all core work is complete:

- ML recommendations;
- payments;
- voice/video chat;
- advanced analytics;
- commercial advertising;
- complex social networking.

## 8. Completion Rule

A week is considered complete when its required documentation/code deliverable exists in the repository, is internally consistent with the SRS/design baseline, and does not leave a blocking unresolved design decision for the following week.

## 9. Current Progress — 2026-10-10

- Weeks 1–6: pre-development package complete.
- Week 7: FastAPI/PostgreSQL/ORM/Alembic foundation plus activities REST slice and Flutter client foundation complete.
- Week 8 MVP slice implemented in code: authentication, Activity map/details, Join persistence, and chat access boundary. Local device/database verification remains the gate before marking the MVP demonstration complete. No end-to-end run result is asserted as of 2026-10-10.
- Lifecycle baseline: after an activity completes, its participant chat remains open for 24 hours; cancellation closes the chat immediately.
