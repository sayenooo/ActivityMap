# Official ActivityMap Project Proposal — Text Baseline

**Source:** Team-provided `ActivityMap_Project_Proposal_Official.pdf`, 6 pages, *Software Engineering Project Proposal*. This is a concise, traceable interpretation of the submitted document; **the original PDF remains authoritative**. Student IDs and private contact emails are intentionally omitted from this repository summary.

## 1. Project and team (page 1)
**Title:** ActivityMap — Location-Based Activity Discovery and Management System.

| Team member | Assigned role |
|---|---|
| Zhansaya | Backend / System Architecture |
| Anna | Database Engineer |
| Paul | Frontend / Security Engineer |

Testing, integration, documentation and presentation are shared responsibilities.

## 2. Proposed architecture (page 1; diagram page 2)
ActivityMap uses a client-server architecture:

```text
React Native (Expo)/TypeScript Mobile UI
  → REST over HTTP
FastAPI (Python) Backend
  → Service Layer / Business Rules
Supabase Client (supabase-py)
  → Supabase-managed PostgreSQL
```

The document specifies Supabase Row Level Security (RLS) policies for access control.

## 3. Tools and technology (page 2)
- Languages: Python, TypeScript.
- Mobile framework: React Native (Expo).
- API/backend: FastAPI with REST/HTTP.
- Managed database: Supabase (PostgreSQL).
- Data client(s): `supabase-js` / `supabase-py`.
- UI design: Figma.
- Testing: pytest.
- Version control and collaboration: Git/GitHub.

## 4. Working principle (pages 2–3)
Activities are currently scattered across university groups, social media, posters, chats and websites. The app centralizes discovery and allows a user to log in, browse or filter activities, see map markers and activity details, join or leave, and track participation through My Activities. Organizers manage their own activities; admins provide basic moderation. Joining creates a participation record and grants access to that activity's participant-only chat. The descriptive section states the chat closes **24 hours after activity end**.

### Core workflow
1. Open mobile app and authenticate.
2. React Native requests activities from FastAPI.
3. FastAPI retrieves data from Supabase.
4. App shows discoverable activities and map details.
5. User selects and joins an activity; backend validates and prevents invalid/duplicate participation.
6. Backend stores participation; My Activities and chat access reflect the result.
7. Eligible participants communicate via the activity chat.
8. Activity ends and chat follows the documented closure rule.

**Source wording ambiguity:** The short page-3 workflow implies closure at event end while page-2 detailed description specifies **24 hours after end**. This summary uses page 2's explicit requirement, pending team confirmation.

## 5. Initial MVP boundaries (pages 3 and 6)
In scope: authentication/profile, discovery/map, activity details, Join/Leave, My Activities, organizer activity management, participant group chat, basic moderation, persistent Supabase data and React Native mobile interface.

Out of scope: advanced AI recommendations, real-time navigation, payment processing, advertising, marketplace, voice/video calls, full social network, a web client and production-scale deployment.

## 6. Work distribution (page 3)
- Backend/architecture: design of FastAPI service, business logic, endpoints, system integration.
- Database: schema, Supabase/PostgreSQL storage, RLS policy and persistence.
- Frontend/security: React Native/UI, Figma, authentication/authorization review, access-control checks.
- Team: shared reviews, tests, documentation and presentation.

## 7. Timeline (page 5) — 13 weeks

| Week | Focus | Deliverable |
|---|---|---|
| 1 | Ideation, team formation and proposal | Project Proposal and Roster |
| 2 | Requirements and boundaries | SRS Draft |
| 3 | Refinement and SDLC | Final SRS and SDLC Justification |
| 4 | WBS and effort estimation | COCOMO/Estimation and WBS |
| 5 | Architecture, UML, ERD and UI | Design Specification and Mockups |
| 6 | Git, environment and planning | Project Schedule and Repository |
| 7 | FastAPI, DB and React Native foundation | Connectivity and Core Modules |
| 8 | React Native/FastAPI/Supabase integration | Working MVP target |
| 9 | Discovery, participation and My Activities | Integrated Functional Build |
| 10 | Authentication/authorization security review | Security Review/Tests |
| 11 | Organizer, chat, moderation and UI completion | Feature-Complete Version |
| 12 | Integration/review/bug fixes | Release Candidate |
| 13 | Unit/API/UI/integration/regression tests | Final Tested Release |

The official document makes **a plan**, not evidence that Weeks 7–13 have been successfully executed.

## 8. Current repository status
The initial GitHub implementation used Flutter/Dart and SQLAlchemy/Alembic, which differ from the official proposal. The new target design and an **unverified migration prototype** are on the `proposal-react-native-supabase-alignment` branch. See [migration checklist](project-plan/PROPOSAL_ALIGNMENT.md).
