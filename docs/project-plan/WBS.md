# ActivityMap — Work Breakdown Structure (WBS)

**Version:** 1.0  
**Status:** Final — Week 4  
**Project:** ActivityMap mobile application

---

## 1. Purpose

This document decomposes the ActivityMap project into manageable work packages for estimation, ownership, scheduling, implementation, testing, and delivery.

The WBS is aligned with the approved SRS and the Incremental SDLC selected in Week 3.

---

# 2. WBS Overview

```text
1. Project Management and Configuration
2. System Design
3. Backend Foundation
4. Authentication and User Accounts
5. Map and Activity Discovery
6. Activity Management
7. Participation and My Activities
8. Activity Chat
9. Moderation
10. Integration
11. Security and Testing
12. Deployment, Documentation and Final Delivery
```

---

# 3. Detailed Work Breakdown Structure

## 1.0 Project Management and Configuration

### 1.1 Repository and Branching
- maintain repository structure;
- define branch/commit conventions;
- maintain `.gitignore` and environment templates;
- keep Git history traceable.

### 1.2 Project Tracking
- maintain project roadmap;
- track tasks and dependencies;
- review scope changes;
- update documentation when requirements or design change.

### 1.3 Environment Setup
- define local development setup;
- define React Native (Expo/TypeScript) environment;
- define Python/FastAPI environment;
- define database environment;
- document required configuration variables.

**Deliverables:** repository workflow, environment guide, project tracking structure.

---

## 2.0 System Design

### 2.1 Architecture Design
- define mobile/backend/database boundaries;
- define layered backend responsibilities;
- define client-to-API communication rules;
- define chat/lifecycle architecture.

### 2.2 UML and System Models
- context diagram;
- use-case diagram;
- class/domain model;
- key sequence diagrams;
- activity lifecycle/state model.

### 2.3 Database Design
- identify entities and relationships;
- produce ER diagram;
- define keys and constraints;
- define activity/chat lifecycle fields.

### 2.4 UI/UX Design
- map screen wireframe;
- activity preview/details wireframes;
- create/edit activity screens;
- chat screen;
- My Activities;
- authentication/profile;
- basic moderation UI.

**Deliverables:** System Design Specification, UML diagrams, UI mockups, ERD.

---

## 3.0 Backend Foundation

### 3.1 FastAPI Project Setup
- application entry point;
- routing structure;
- configuration management;
- dependency setup.

### 3.2 Database Connectivity
- configure Supabase project access, database connectivity, and environment-safe keys;
- Supabase client/repository adapter;
- repository/data-access foundation;
- migration strategy.

### 3.3 Shared Backend Infrastructure
- request/response schemas;
- validation conventions;
- error handling;
- service-layer structure;
- common utilities.

**Dependencies:** 2.0 System Design.

**Deliverables:** running FastAPI backend with Supabase DB connectivity.

---

## 4.0 Authentication and User Accounts

### 4.1 User Persistence
- User entity/model;
- unique email constraint;
- role field;
- profile fields.

### 4.2 Registration
- registration API;
- validation;
- secure password hashing;
- registration UI.

### 4.3 Login and Authentication
- credential validation;
- token/session strategy;
- protected API dependencies;
- login UI;
- logout flow.

### 4.4 Profile
- profile retrieval;
- supported profile update;
- profile screen.

### 4.5 Authorization Foundation
- authenticated-user checks;
- organizer ownership checks;
- administrator role checks.

**Related requirements:** FR-AUTH series, NFR-SEC series.

**Deliverable:** complete authenticated user flow.

---

## 5.0 Map and Activity Discovery

### 5.1 Map Integration
- integrate selected map SDK/package;
- map rendering;
- permissions/location handling where required;
- map camera/navigation behavior.

### 5.2 Activity Markers
- retrieve discoverable activities;
- render markers from coordinates;
- handle marker selection.

### 5.3 Activity Preview
- show summary after marker selection;
- navigate to full activity details.

### 5.4 Activity Details
- display title, description, category, location, organizer, timing, status, capacity and participant information.

### 5.5 Search and Filters
- keyword search;
- category filter;
- supported location filtering;
- refresh map/list results.

**Related requirements:** FR-MAP series.

**Deliverable:** user can discover and inspect activities through the map.

---

## 6.0 Activity Management

### 6.1 Activity Data Model
- activity entity/model;
- organizer relationship;
- coordinates/location data;
- start/end time;
- capacity;
- status.

### 6.2 Create Activity
- creation form;
- location selection;
- API endpoint;
- service validation;
- persistence.

### 6.3 Edit Activity
- ownership validation;
- edit screen;
- update endpoint/service.

### 6.4 Cancel Activity
- organizer authorization;
- activity state transition;
- associated chat closure.

### 6.5 Complete Activity
- automatic end-time processing;
- optional permitted manual completion;
- lifecycle consistency.

### 6.6 Organizer Participant View
- participant list retrieval;
- organizer participant screen.

**Related requirements:** FR-ORG and FR-LIFE series.

**Deliverable:** organizer can create and manage activity lifecycle.

---

## 7.0 Participation and My Activities

### 7.1 Participation Data Model
- Participation entity/model;
- User–Activity relationship;
- uniqueness constraint.

### 7.2 Join Activity
- authentication check;
- activity-state check;
- capacity check;
- duplicate check;
- create participation;
- grant chat eligibility.

### 7.3 Leave Activity
- validate active participation;
- update/remove participation state according to design;
- remove chat messaging permission.

### 7.4 My Joined Activities
- retrieve joined activities;
- mobile UI.

### 7.5 My Created Activities
- retrieve organizer-owned activities;
- mobile UI.

**Related requirements:** FR-PART series.

**Deliverable:** complete participation lifecycle and My Activities screen.

---

## 8.0 Activity Chat

### 8.1 Chat Data Model
- one Chat per Activity;
- chat status;
- created/closed timestamps.

### 8.2 Message Data Model
- Message entity/model;
- sender relationship;
- chat relationship;
- content;
- timestamp.

### 8.3 Chat Access Control
- verify current participation;
- deny non-participants;
- deny users who left;
- deny sending to closed chat.

### 8.4 Message Retrieval
- retrieve activity chat messages;
- order messages consistently;
- expose sender/time metadata.

### 8.5 Message Sending
- validate sender authorization;
- validate active chat;
- persist message;
- deliver/refresh messages using selected communication approach.

### 8.6 Mobile Chat UI
- message list;
- message input;
- send action;
- loading/error states;
- closed/read-only state.

### 8.7 Chat Lifecycle Integration
- activate/associate chat with activity;
- schedule closure 24 hours after activity completion;
- close on cancellation;
- preserve stored history.

**Related requirements:** FR-CHAT series, BR-02 through BR-12.

**Deliverable:** participant-only activity chat tied to activity lifecycle.

---

## 9.0 Moderation

### 9.1 Reporting
- Report entity/model;
- report activity flow;
- reason/validation;
- persistence.

### 9.2 Admin Report Review
- protected admin endpoint;
- report list/details;
- moderation UI.

### 9.3 Admin Activity Action
- disable/remove problematic activity;
- maintain authorization;
- keep lifecycle/chat state consistent where applicable.

**Related requirements:** FR-MOD series.

**Deliverable:** basic MVP moderation flow.

---

## 10.0 Integration

### 10.1 React Native ↔ FastAPI Integration
- define API contracts;
- connect mobile service layer;
- authentication token handling and approved Supabase identity flow;
- error mapping.

### 10.2 Vertical Slice Integration
Verify an early end-to-end path:

```text
Login
→ Open Map
→ Select Activity
→ View Details
→ Join
→ Participation persisted
→ Open Chat
→ Send/View Message
```

### 10.3 Lifecycle Integration
Verify:

```text
Activity reaches end time
→ Activity is no longer joinable
→ Chat remains ACTIVE for 24 hours, then becomes CLOSED
→ New messages are rejected after closure
```

### 10.4 Negative-Path Integration
- duplicate join;
- full activity;
- unauthenticated join;
- unauthorized edit;
- non-participant chat access;
- closed-chat message attempt.

**Deliverable:** working end-to-end MVP flows.

---

## 11.0 Security and Testing

### 11.1 Unit Testing
- service/business-rule tests;
- validation tests;
- lifecycle tests.

### 11.2 Repository/Database Integration Testing
- persistence tests;
- relationship/constraint tests;
- duplicate participation test;
- referential integrity tests.

### 11.3 API Testing
- authentication;
- activity CRUD;
- participation;
- chat;
- moderation;
- authorization failures.

### 11.4 Mobile/User-Flow Testing
- authentication flow;
- map discovery;
- create/join/leave;
- chat;
- My Activities.

### 11.5 Security Review
- password handling;
- protected endpoints;
- ownership checks;
- admin checks;
- chat participant authorization;
- malformed input handling.

### 11.6 Regression Testing
- rerun critical flows after integration/refactoring;
- fix release-blocking defects.

**Deliverables:** security review notes and final test report.

---

## 12.0 Deployment, Documentation and Final Delivery

### 12.1 Backend Deployment / Run Package
- production/run configuration;
- environment setup instructions;
- database startup/migration instructions.

### 12.2 Mobile Build
- build runnable mobile package or emulator-ready app;
- verify installation/run procedure.

### 12.3 Documentation
- README updates;
- backend run guide;
- mobile run guide;
- user guide;
- maintenance notes.

### 12.4 Final Demonstration
Prepare demonstration of:

- authentication;
- map discovery;
- activity details;
- join;
- chat;
- activity creation;
- My Activities;
- lifecycle/chat closure;
- selected security/testing evidence.

### 12.5 Final Presentation
- problem and solution;
- requirements;
- SDLC;
- architecture;
- database;
- implementation;
- security;
- testing;
- challenges and lessons learned.

**Deliverables:** runnable package, documentation, final presentation and live demo.

---

# 4. Priority Classification

| Priority | Work Packages |
|---|---|
| Critical | 3 Backend Foundation, 4 Authentication, 5 Map Discovery, 6 Activity Management, 7 Participation, 8 Chat, 10 Integration |
| Required | 2 System Design, 11 Security/Testing, 12 Deployment/Documentation |
| Basic MVP | 9 Moderation |
| Ongoing | 1 Project Management and Configuration |

---

# 5. Major Dependencies

```text
Final SRS
   ↓
System Design
   ↓
Backend + Database Foundation
   ↓
Authentication
   ↓
Activity Data / Map Discovery
   ↓
Participation
   ↓
Chat
   ↓
End-to-End Integration
   ↓
Security + Testing
   ↓
Deployment + Final Delivery
```

Some work can proceed in parallel after interfaces and data contracts are stable. For example, React Native UI implementation can proceed alongside backend service implementation once the relevant API contract has been agreed.

---

# 6. Increment Mapping

The WBS supports the Incremental SDLC selected in Week 3.

| Increment | Main WBS Areas | Working Result |
|---|---|---|
| Increment 1 | 3, 4 | backend foundation + authentication |
| Increment 2 | 5, 6 | map discovery + activity details/create/manage |
| Increment 3 | 7 | join/leave + My Activities |
| Increment 4 | 8 | participant group chat + lifecycle rules |
| Increment 5 | 9, 10, 11 | moderation + integration + security/testing |
| Increment 6 | 12 | deployment, documentation and final release |

---

# 7. Week 4 Completion Criteria

Week 4 is complete when:

- project size has a documented estimation baseline;
- COCOMO assumptions and calculations are recorded;
- work is decomposed into manageable packages;
- dependencies are visible;
- WBS maps back to the approved requirements;
- the team has enough decomposition to proceed to detailed system design and later scheduling.

This document, together with `COCOMO_ESTIMATION.md`, constitutes the Week 4 primary deliverable.

---

## 13.0 Hardware Check-In Extension — Instructor Requested

This enhancement must not block the core mobile MVP.

### 13.1 Requirements and Security Contract
- define `JOINED → CHECKED_IN` attendance semantics;
- define station authentication;
- define privacy rules for NFC/QR credentials;
- define negative paths.

### 13.2 Supabase Data Model
- attendance fields on participation;
- check-in devices;
- credential mapping;
- check-in audit events;
- RLS/RPC review.

### 13.3 FastAPI Hardware Endpoint
- `POST /api/v1/hardware/check-in`;
- validate device key;
- call atomic Supabase RPC;
- normalize success/error response.

### 13.4 ESP32 Prototype
- Wi-Fi connection;
- RC522 or PN532 reader;
- HTTP(S) request;
- OLED/LED/buzzer feedback.

### 13.5 Optional QR Prototype
- ESP32-CAM or external QR scanner;
- generated QR credential;
- same backend endpoint.

### 13.6 Testing
- invalid device;
- wrong activity;
- user not joined;
- duplicate scan;
- successful check-in;
- offline/network failure.

**Target:** Weeks 9–11 after the Week 8 core MVP path is stable.
