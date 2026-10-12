# ActivityMap — Official Project Proposal Defense Preparation

**Primary source:** Team-provided `ActivityMap_Project_Proposal_Official.pdf` (6 pages).
**Course:** Software Engineering.
**Status:** Proposal preparation, not claim of completed React Native/Supabase MVP.

## What to say in one minute
**Problem:** Information about local activities is fragmented across social networks, university groups, posters and websites, and people struggle to coordinate with participants.
**Solution:** ActivityMap is a mobile application for discovering activities on a map, viewing details, joining or leaving, tracking joined activities and accessing temporary participant group chats.
**Value:** Unifies discovery, participation and coordination.

## Page-by-page presentation
| Official PDF | Explain | Important details |
|---|---|---|
| p.1 Team/Architecture | Roles and client-server flow | Zhansaya backend/architecture, Anna database, Paul frontend/security; React Native (Expo)/TypeScript → FastAPI → service → Supabase client → Supabase PostgreSQL |
| p.2 Tools and description | Technologies and system behavior | Figma, Git/GitHub, pytest; discover/map → details → join → participant chat → closes 24h after end |
| p.3 Workflow and distribution | Main request sequence and ownership | Backend validates Join, stores participation, grants chat access, My Activities; shared testing/docs |
| p.5 13-week timeline | Milestones and deliverables | W1–6 planning/design, W7 foundation, W8 MVP target, W9 features, W10 security, W11 full features, W12 integration, W13 final tests |
| p.6 Problem/scope | Users, functional boundaries, exclusions | Students, young adults, communities, organizers; no payments, advanced AI, calling, ads, marketplace, web client or production-scale deployment |

## Architecture explanation (English)
"Our proposal uses a client-server architecture. The React Native mobile app communicates with the FastAPI backend through REST over HTTP. FastAPI validates requests and applies business rules in the service layer. Data is accessed using the Supabase client and stored in managed PostgreSQL. Supabase policies and backend authorization protect restricted operations."

## Technical questions and safe answers

**Why React Native?** TypeScript-based cross-platform development with one codebase and an Expo workflow.  
**Why FastAPI?** REST interface and a separate Python business/service layer.  
**Why Supabase?** Managed PostgreSQL and an API/client ecosystem. RLS must be explicitly configured and tested; it is not automatic proof of secure access.  
**Why not direct DB calls from the mobile app for Join?** Join contains business rules (auth, capacity, duplicates, closed events) that require trusted backend validation.  
**What happens after Join?** The server validates conditions, stores a participation relationship, and permits chat access for the participant.  
**What if the activity ends?** Per p.2 of the official PDF, participant chat remains available for 24h after activity end, then closes.  
**What is WBS?** Work Breakdown Structure: decomposition of work into manageable packages.  
**What is COCOMO?** An estimation model for effort based on assumed software size; original 5 KLOC / 13.01 person-month estimate needs revalidation after stack change.  
**Why Incremental SDLC?** Validates small integrated sections early and allows staged work under semester deadlines.  
**What remains outside MVP?** AI recommendations, payment processing, advertising, video/audio calling, marketplace, web client, production-scale deployment.

## Critical truthfulness point
The official proposal uses **React Native + Supabase**. Existing GitHub `main` code was written in **Flutter + SQLAlchemy**. A proposal is a design target; the new app and full official-stack integration are **not yet demonstrated**. Do **not** say the new stack, real-time chat or full security audit are complete.

## Source discrepancy for team review
Page 2 explicitly states chat closes **24 hours after** the activity ends; page 3's abbreviated workflow says it closes when activity ends. Present the explicit 24-hour specification and ask teammates to confirm final wording.

## Practice prompt
"Can you explain how a Join Activity request travels from the React Native UI to the Supabase database, and which checks happen on the backend?"
