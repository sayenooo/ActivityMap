# ActivityMap — Project Proposal & Midterm Preparation

**Snapshot date:** 10 October 2026  
**Course:** Software Engineering  
**Project type:** Mobile Application  
**Status:** Week 8 core slice implemented in repository; local end-to-end MVP verification **pending**.

> This is a speaking/study guide grounded in the existing repository. It does **not** claim that incomplete features are working.

## 1. Project in one minute

**Project name:** ActivityMap

**Problem:** Finding short-lived local activities can require switching among social media posts, messaging groups, and separate location links. It is also difficult to contact only the people who actually joined a particular activity.

**Solution:** A Flutter mobile app where users find activities on an interactive map, see their details, join, and gain access to a private group chat shared by that activity's participants.

**Main value:** Activity discovery, participation, and temporary group communication in one place.

**Intended users:** guests, registered participants, organizers, and administrators.

**Core journey:**

```text
Map → Activity Details → Join → Participant Chat → Messages
    → Activity ends → 24-hour chat grace period → Chat closes
```

Leaving an activity removes the user's chat access. Cancellation closes the chat immediately.

**Key distinction for an examiner:** The *full journey* is the agreed product requirement. The **Week 8 code currently reaches chat authorization**, not real-time chat messaging.

## 2. What belongs to Project Proposal vs Midterm

### Project Proposal / initial concept

Emphasize **why this project should exist**, not unverified implementation claims:

1. Problem and motivation.
2. Proposed map-based activity + participant-chat solution.
3. Stakeholders and user roles.
4. Core functional and non-functional requirements.
5. Proposed technology, scope and feasibility.
6. Planned development milestones and expected deliverables.

### Week 8 MVP / Midterm implementation review

Show **what was actually built**:

1. Approved scope and Incremental SDLC rationale.
2. Flutter ↔ FastAPI ↔ PostgreSQL architecture.
3. Data model: users, activities, participations, chats, messages, reports.
4. Week 7 foundation and Week 8 code: authentication, map/details, Join/Leave, chat-access gate.
5. Demonstrate or clearly state the status of local integrated verification.
6. Remaining work, known limitations and next increments.

Follow the instructor's rubric if the assessment only asks for one of these presentation types.

## 3. A suggested 5-minute slide sequence

| Slide | Time | Talking points | Repository evidence |
|---|---|---|---|
| 1. Title + vision | 20s | ActivityMap, Software Engineering, one-sentence idea | [README](../README.md) |
| 2. Problem + target users | 45s | Activity discovery is scattered; participants need a dedicated chat | [SRS](srs/README.md) |
| 3. Core experience / requirements | 55s | Map → details → Join → chat; roles and constraints | [Use Cases](srs/USE_CASES.md) |
| 4. Proposed solution / system design | 55s | Flutter, FastAPI, PostgreSQL; API, models and map | [System Design](design/SYSTEM_DESIGN.md), [ERD](design/ERD.md) |
| 5. SDLC + schedule | 45s | Why Incremental Model; 15-week milestones | [SDLC](project-plan/SDLC_JUSTIFICATION.md), [Schedule](project-plan/PROJECT_SCHEDULE.md) |
| 6. Progress, risks + next steps | 60s | Implemented Week 8 slice, pending demo and real chat, next tasks | [Runbook](project-plan/WEEK8_MVP_RUNBOOK.md) |
| 7. Conclusion | 20s | Expected benefit and clear next milestone | [WBS](project-plan/WBS.md) |

*If your actual assignment is strictly a **Project Proposal**, replace the progress/demo slide with expected outcomes, feasibility and project risks; do not present the implemented slice as a requirement of a proposal-only presentation.*

## 4. Engineering decisions to explain

**Why a mobile app?** Activities are inherently location-dependent; map-first discovery is more natural on a phone.

**Why Flutter?** One mobile client stack, Dart UI, and available map packages.

**Why FastAPI?** Python-based, well-structured REST endpoints with service/repository layers.

**Why PostgreSQL?** Relational consistency between users, activities, participations, chats and messages.

**Why Incremental SDLC?** Integrate high-risk components early (mobile ↔ API ↔ database), verify a vertical slice, then add messaging, organizer functions and hardening. The course has fixed milestones and requires documentation.

**Why one group chat per activity?** Ensures communication is scoped to actual participants and supports automatic lifecycle rules.

**Why does chat end?** To avoid permanent, irrelevant activity conversations. It stays open for 24 hours after activity completion; cancellation closes it immediately.

## 5. Requirements you should know

**Functional:** register/login; map and markers; activity details; Join/Leave; prevent duplicates and over-capacity joins; participant-only messaging; organizer create/edit/cancel; My Activities; moderation; close chats at the correct time.

**Non-functional:** security, usability, data integrity, maintainability, reliability, validation and safe persistence.

**Not in initial MVP:** payment systems, ML recommendations, advanced social network, voice/video chat.

Read exact FR/NFR identifiers, acceptance tests and exclusions in [SRS](srs/README.md).

## 6. What GitHub actually proves today

**Present in code:**

- FastAPI service, PostgreSQL/SQLAlchemy models, Alembic migration and seed data.
- JWT registration/login, password hashing.
- Flutter authentication UI, OpenStreetMap activity map, markers and details.
- Protected Join/Leave with participation stored by the backend.
- Authorization boundary for participant-only chat access.
- Backend tests and a passing GitHub Actions CI run dated 27 September 2026.

**Not yet demonstrated/implemented as a complete feature:**

- Successful full Week 8 run on the developer's machine/emulator, with database and Flutter working together.
- Live WebSocket messaging and message history.
- My Activities, organizer full CRUD/cancellation UI, scheduled background lifecycle processing, moderation UI.
- Final end-to-end/integration/security tests, installation package and deployment.

**Do not say:** “Our realtime group chat works” or “MVP is fully tested.”  
**Do say:** “The Week 8 vertical slice has been implemented and is awaiting local end-to-end verification. The complete chat feature is scheduled for a subsequent increment.”

## 7. Questions the instructor might ask

**What exactly is new?** Joining an activity directly gates access to its temporary participant group chat, integrated with map discovery.

**How do you prevent unauthorized chat access?** The backend checks authentication, active participation and chat state. Simply knowing the chat ID must not grant access.

**What happens if someone leaves?** Their chat participation permission is revoked.

**What if an event ends?** Its chat stays open for the 24-hour grace period, then must close. Cancelled activities close their chats immediately.

**What is the hardest integration?** Ensuring map discovery, authentication, participation, storage and chat authorization work consistently together.

**What did you complete by Midterm?** The Week 8 source implementation of Flutter-to-API-to-database join flow and its access boundary; integrated verification remains the next concrete gate.

**What are your main risks?** Device/network configuration, realtime delivery, scheduled lifecycle jobs, consistent authorization and course deadline.

**How was effort estimated?** Basic COCOMO Organic-mode estimate plus a WBS; the academic 15-week plan controls the practical MVP scope. See [COCOMO](project-plan/COCOMO_ESTIMATION.md).

## 8. Before you present

- [ ] Confirm whether the instructor wants **Proposal**, **Midterm**, or both.
- [ ] Read SRS, SDLC and system design from the links above.
- [ ] Know the key database relationships and chat-access rule.
- [ ] If a live demo is expected, follow the [Week 8 Runbook](project-plan/WEEK8_MVP_RUNBOOK.md) and record the actual results.
- [ ] Separate **implemented**, **locally verified**, and **planned** features on every slide.
- [ ] Prepare the team member / responsibility slide using verified names; [role plan](project-plan/TASK_OWNERSHIP.md) intentionally lists roles, not personal names.
- [ ] Practice a 5-minute version; keep diagrams and screen demo as visual proof where available.

## 9. One-line project summary (English)

**“ActivityMap is a map-based mobile platform where users discover nearby activities, join them, and communicate in temporary participant-only group chats.”**
