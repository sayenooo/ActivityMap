# ActivityMap — Project Schedule (Official Proposal Baseline)

**Basis:** Team's ActivityMap_Project_Proposal_Official.pdf, section 6 (Detailed Timeline, pages 5–6).  
**Status:** Approved proposal schedule; engineering milestones are targets, **not claims of completion**.  
**SDLC:** Incremental Model (existing planning decision; subject to team confirmation).

## Semester Timeline — 13 Weeks

| Week | Main Activities | Expected Deliverable |
|---|---|---|
| 1 | Project ideation, topic selection, problem definition, team formation, initial roles | Project Proposal and Team Roster |
| 2 | Requirements analysis: actors, functional/non-functional requirements, system boundaries | SRS Draft |
| 3 | Requirements refinement, MVP scope finalization, SDLC selection | Final SRS and SDLC Justification |
| 4 | Work Breakdown Structure, estimation and task planning | COCOMO / Estimation Report and WBS |
| 5 | System architecture, UML/system models, ERD and UI mockups | System Design Specification and UI Mockups |
| 6 | Project schedule, Git workflow, repository organization, development environment | Project Schedule and Git Repository |
| 7 | FastAPI foundation, database connectivity, core modules, React Native foundation | Working Database Connectivity and Core Modules |
| 8 | Integrate React Native, FastAPI and Supabase; implement core user journey | Working MVP |
| 9 | Implement/refine activity discovery, participation and My Activities; add attendance/check-in backend extension | Integrated Functional Build + Check-In API |
| 10 | Authentication and authorization review, input validation, security testing; test device authentication/check-in abuse cases | Security Review and Security Tests |
| 11 | Organizer functions, participant chat, moderation and UI completion; integrate ESP32 check-in demo if hardware is available | Feature-Complete Version |
| 12 | Full system integration, code review, bug fixing and functional review | Release Candidate |
| 13 | Unit, integration, API, UI, negative-path and regression testing | Final Tested Release |

## Architecture for the revised schedule

```text
React Native (Expo) + TypeScript
           ↓ REST / HTTP
Python / FastAPI API
           ↓
Service / Business Logic
           ↓
Supabase client (supabase-py)
           ↓
Supabase-managed PostgreSQL (+ RLS policies)
```

## Current progress — source versus proposal

Historical repository work includes Weeks 1–6 documents, FastAPI/PostgreSQL foundations and an early Flutter-based Week 8 code slice. That code is **not** the official React Native/Supabase architecture and cannot count as a verified official-stack MVP without migration and tests.

The 13-week table describes the team's **expected deliverables**, not verified status. A revised implementation plan and local verification are still required. See [Proposal Alignment](PROPOSAL_ALIGNMENT.md).

## Scope control and verification

The team should confirm any requirement affecting schema, auth, security, chat lifecycle or planned effort against the official proposal before implementation. A milestone is only verifiably complete after its code and required tests have been demonstrated and recorded.


## Hardware check-in scheduling note

The ESP32 check-in station is an instructor-requested enhancement outside the original proposal baseline. Its API/schema/security design is frozen in Week 7, but physical hardware work is intentionally scheduled after the core Week 8 MVP integration so it cannot delay the primary mobile application.
