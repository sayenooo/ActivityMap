# ActivityMap

**Location-Based Activity Discovery and Management System**

Software Engineering team project. **The official Project Proposal is the requirements and technology baseline for this alignment branch.** The previously developed Flutter/SQLAlchemy proof of concept remains in `main` until the agreed migration is implemented and tested.

## Problem and proposed solution
Information about local activities is scattered across social media, messaging groups, university communities, posters and websites. ActivityMap proposes one mobile application to discover activities by location/category, inspect details, join or leave, and communicate with participants through an activity-specific temporary chat.

## Official proposed technology
| Layer | Technology | Responsibility |
|---|---|---|
| Mobile UI | React Native (Expo), TypeScript | Map, authentication, details, participation, organizer screens and chat UI |
| Backend API | Python, FastAPI | REST/HTTP requests, validation, authorization and application operations |
| Business logic | FastAPI service layer | Users, activities, participation, chat, moderation |
| Data access | Supabase Python client (`supabase-py`) | Controlled backend persistence access |
| Database | Supabase (managed PostgreSQL) | Persistent relational records and Row Level Security |
| Design | Figma | UI wireframes |
| Tests | pytest | Backend unit/integration tests |
| Collaboration | Git, GitHub | Version control |

**Intended flow:** React Native mobile UI → REST/HTTP → FastAPI → Service layer → Supabase client → Supabase (PostgreSQL).

The official proposal also mentions `supabase-js` for applicable client-side Supabase services. Client credentials and RLS must be designed carefully; no service-role secret belongs in mobile code. Actual implementation decisions must be reviewed with the team.

## Core user journey (proposed)
Open app → discover activities on map → view details → join → participation saved → participant chat access → activity ends → chat stays available for 24 hours → chat closes.

Registered users can discover, join/leave, and see joined activities; organizers can create/edit/complete their own activities; basic moderation is planned. Advanced AI, payments, advertising, audio/video calling, marketplace, web client and production-scale deployment are outside the initial proposal scope.

## Instructor-requested hardware extension
For physical meetups, ActivityMap now includes a planned ESP32 check-in integration: a joined attendee can scan an approved NFC/test credential (or QR on a camera-capable station), FastAPI validates the station and Supabase updates the participation to `CHECKED_IN`. The extension is deliberately scheduled after the core MVP so hardware availability cannot block the mobile application. See `docs/design/HARDWARE_INTEGRATION.md`.

## Team responsibilities
| Area | Responsible member |
|---|---|
| Backend and system architecture | Zhansaya |
| Database engineering | Anna |
| Frontend and security | Paul |
| Testing, integration, documentation and presentation | Shared |

## 13-week course plan
Weeks 1–6: proposal, SRS, SDLC, estimation/WBS, design and project planning. Week 7: core foundations. Week 8: targeted working MVP integration. Week 9: discovery, participation and My Activities. Week 10: security. Week 11: organizer functions, chat, moderation and UI. Week 12: integration and review. Week 13: final testing.

## Honest implementation status
- **Official proposal:** React Native / FastAPI / Supabase with a 13-week timeline.
- **Existing code in `main`:** Flutter / FastAPI / direct PostgreSQL using SQLAlchemy/Alembic, with an early activity/join/chat-access code slice.
- **This branch:** aligns proposal documentation and adds an [unverified official-stack source prototype](official-stack/README.md) for React Native (Expo), FastAPI and Supabase. It is **not** a complete migrated or tested MVP.
- Complete end-to-end mobile/database verification and real-time messaging are not established by this documentation.
- See [migration and document alignment checklist](docs/project-plan/PROPOSAL_ALIGNMENT.md).

## Migration prototype
The [official-stack directory](official-stack/README.md) contains starter React Native and Supabase FastAPI code plus a candidate SQL/RLS schema. It is isolated from the original app and requires team review, database setup and end-to-end verification before replacement or release.

## Source of truth
The team-provided **ActivityMap_Project_Proposal_Official.pdf** governs the technology, roles, scope and 13-week schedule for this branch. Earlier SRS, design, ERD, WBS, runbooks and implementation may reference the previous Flutter/SQLAlchemy/15-week baseline and require revision. Do not use those older documents as evidence that the new stack is implemented.
