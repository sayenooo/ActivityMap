# ActivityMap — System Design Specification

**Official Proposal baseline:** React Native/Expo + TypeScript, FastAPI, Supabase client (supabase-py), Supabase-managed PostgreSQL. This is a **target design**, not a verified migrated implementation. Supabase Auth integration and realtime delivery transport require explicit team decisions. A Supabase service-role key bypasses RLS and must never be embedded in the mobile app.

**Version:** 1.0  
**Status:** Final — Week 5  
**Project:** ActivityMap mobile application

---

## 1. Purpose

This revised document describes the official 13-week Project Proposal architecture for ActivityMap. It translates the approved requirements baseline into a concrete architecture that can guide database design, API implementation, React Native development, security, testing, and integration.

The defining product flow is:

> **Map → Activity → Join → Participant Chat → Activity ends → Chat remains open for 24 hours → Chat closes**

---

## 2. Architectural Style

ActivityMap uses a layered client-server architecture.

### Main runtime components

1. **React Native (Expo / TypeScript) Mobile Client**
   - mobile UI;
   - navigation;
   - client state;
   - map rendering;
   - API communication;
   - chat UI and realtime connection.

2. **FastAPI Backend**
   - REST API endpoints;
   - authentication and authorization;
   - business rules;
   - activity lifecycle logic;
   - participation rules;
   - chat access control;
   - moderation logic.

3. **Supabase (PostgreSQL) Database**
   - users;
   - activities;
   - participation;
   - chats;
   - messages;
   - reports.

4. **Optional ESP32 Check-In Station**
   - instructor-requested hardware extension;
   - scans an approved NFC/test credential or QR credential;
   - sends HTTPS check-in requests to FastAPI;
   - receives success/failure status for OLED/LED/buzzer feedback;
   - never receives direct database credentials.

5. **Map Provider / SDK**
   - map tiles/rendering;
   - map interaction;
   - optional geocoding/location services.

5. **Realtime Chat Channel**
   - realtime delivery of participant messages;
   - authenticated connection;
   - backend validation before accepting chat operations.

REST remains the primary interface for CRUD and business operations. The mobile application uses React Native (Expo)/TypeScript, and FastAPI uses supabase-py for data access; Supabase RLS policies must be reviewed in user context. A realtime channel such as WebSocket may be used for live chat delivery.

---

## 3. High-Level Architecture

```mermaid
flowchart LR
    U[User] --> M[React Native Mobile App]
    M -->|HTTPS REST| API[FastAPI Backend]
    M -->|Realtime Chat| RT[Realtime Chat Endpoint]
    M -->|Map SDK| MAP[Map Provider]

    API --> S[Service / Domain Layer]
    RT --> S
    S --> R[Supabase Client / Data Access]
    R --> DB[(Supabase PostgreSQL + RLS)]

    S --> AUTH[Auth / Authorization]
    S --> LIFE[Activity Lifecycle]
```

---

## 4. Mobile Client Design

The React Native application shall separate presentation, application/state, and data-access responsibilities.

### 4.1 Presentation Layer

Contains screens and widgets such as:

- Login;
- Registration;
- Activity Map;
- Activity Preview;
- Activity Details;
- Create/Edit Activity;
- Activity Chat;
- My Activities;
- Profile;
- Moderation screens where applicable.

Presentation code shall not access the database directly and shall not implement server-side authorization rules.

### 4.2 Application / State Layer

Responsible for:

- current authenticated user state;
- map/activity state;
- join/leave state;
- chat connection state;
- loading/error states;
- navigation decisions based on authenticated state.

### 4.3 Data Layer

Responsible for:

- REST API client;
- request/response models;
- authentication token handling;
- realtime chat connection;
- map integration adapter.

---

## 5. Backend Layering

The FastAPI backend shall follow clear dependency boundaries.

```text
API Routes / Controllers
        ↓
Application / Service Layer
        ↓
Domain Rules
        ↓
Repository Interfaces
        ↓
Database / Infrastructure
```

### 5.1 API Layer

Responsibilities:

- HTTP routing;
- request parsing;
- schema validation;
- authentication dependency resolution;
- mapping service results to HTTP responses.

API handlers shall remain thin and shall not contain core business logic.

### 5.2 Service / Domain Layer

Contains business rules such as:

- whether an activity can be joined;
- capacity validation;
- duplicate participation prevention;
- organizer ownership checks;
- whether a user can access a chat;
- whether a chat is active;
- activity completion and 24-hour post-activity chat closure;
- moderation permissions.

### 5.3 Repository Layer

Responsible for persistent access to:

- users;
- activities;
- participation records;
- chats;
- messages;
- reports.

The service layer shall depend on repository abstractions rather than direct SQL in route handlers.

### 5.4 Infrastructure Layer

Contains:

- Supabase project/client configuration;
- database schema and mapping models;
- Supabase SQL migrations and RLS policies;
- password hashing utilities;
- authentication token utilities;
- realtime transport implementation;
- external map/geocoding adapters where backend-side integration is required.

---

## 6. Core Backend Modules

### 6.1 Authentication Module

Responsibilities:

- registration;
- login;
- password hashing and verification;
- authenticated-user resolution;
- protected route support.

### 6.2 User Module

Responsibilities:

- profile retrieval;
- supported profile updates;
- role information.

### 6.3 Activity Module

Responsibilities:

- create activity;
- edit activity;
- cancel activity;
- retrieve details;
- map/search/filter queries;
- lifecycle state.

### 6.4 Participation Module

Responsibilities:

- join activity;
- leave activity;
- duplicate prevention;
- capacity checking;
- My Activities queries.

### 6.5 Chat Module

Responsibilities:

- resolve the chat belonging to an activity;
- verify participant access;
- store messages;
- retrieve message history;
- publish realtime messages;
- reject messages to closed chats.

### 6.6 Lifecycle Module

Responsibilities:

- determine when activities end;
- transition ended activities to completed;
- close associated chats;
- keep activity and chat states consistent.

### 6.7 Moderation Module

Responsibilities:

- submit reports;
- review reports;
- administrator-only actions;
- remove/disable inappropriate activities.

---

## 7. API Boundary

The exact endpoint naming may be refined during implementation, but the API shall expose logical groups equivalent to:

```text
/auth
/users
/activities
/activities/{activity_id}/participants
/activities/{activity_id}/chat
/chats/{chat_id}/messages
/reports
/admin
```

### Example operations

```text
POST   /auth/register
POST   /auth/login
GET    /activities
POST   /activities
GET    /activities/{id}
PATCH  /activities/{id}
POST   /activities/{id}/join
DELETE /activities/{id}/join
GET    /activities/{id}/chat
GET    /chats/{id}/messages
POST   /reports
```

Realtime chat may use a dedicated authenticated endpoint equivalent to:

```text
WS /chats/{chat_id}/ws
```

---

## 8. Authentication and Authorization Design

**Proposal security gap:** The PDF lists Supabase access/auth tools, but does not fully define identity propagation, credential scopes, or RLS policy design. These must be specified and tested. Backend business authorization must not rely on client UI checks.

The backend is the authority for security decisions.

### Authentication

- passwords are stored only as secure hashes;
- authenticated requests carry a server-verifiable credential/token;
- protected endpoints reject unauthenticated requests.

### Authorization

Backend checks shall enforce:

- activity ownership for organizer actions;
- administrator role for moderation actions;
- active participation before chat messaging;
- active chat state before message creation.

The React Native client may hide unavailable actions for UX purposes, but UI visibility is not security enforcement.

---

## 9. Activity and Chat Lifecycle

### Activity states

```text
ACTIVE → COMPLETED
ACTIVE → CANCELLED
```

An implementation may represent a future activity as `UPCOMING`, but it must become non-joinable after completion/cancellation.

### Chat states

```text
ACTIVE → CLOSED
```

### Synchronization rule

```text
Activity ACTIVE      => Chat ACTIVE
Activity COMPLETED   => Chat ACTIVE for up to 24 hours after end (current participants only), then CLOSED
Activity CANCELLED   => Chat CLOSED immediately
```

A completed activity may accept participant chat messages only during the defined 24-hour post-activity window. A cancelled activity never accepts new chat messages.

---

## 10. Key Flow: Join Activity

```text
1. User opens Activity Details.
2. React Native sends Join request.
3. Backend authenticates user.
4. Participation service loads activity.
5. Service verifies activity is active.
6. Service checks capacity.
7. Service checks duplicate participation.
8. Participation record is created.
9. User is now authorized for the activity chat.
10. Client displays Chat access.
```

The chat does not require a separate user-registration step; chat access derives from participation.

---

## 11. Key Flow: Send Chat Message

```text
1. User opens an activity chat.
2. Client establishes/uses authenticated chat connection.
3. Backend resolves authenticated user.
4. Backend verifies current participation.
5. Backend verifies chat is ACTIVE.
6. Message is validated and stored.
7. Message is delivered to connected participants.
8. Clients update the chat view.
```

If participation is missing or the chat is closed, message creation is rejected.

---

## 12. Key Flow: Activity Ends

```text
1. Activity end time is reached.
2. Lifecycle logic marks activity COMPLETED.
3. Associated chat stays ACTIVE for 24 hours for eligible participants.
4. Join operations are rejected.
5. At end time + 24 hours, associated chat becomes CLOSED and rejects new messages.
6. Existing persisted messages remain stored according to retention rules.
```

---

## 13. Error Handling

The backend shall return consistent errors for important failure cases, including:

- invalid credentials;
- unauthenticated access;
- forbidden organizer/admin operation;
- activity not found;
- inactive activity;
- duplicate join;
- activity at capacity;
- chat not available;
- closed chat;
- validation error.

React Native shall convert these errors into understandable UI feedback rather than exposing raw server exceptions.

---

## 14. Data Integrity Rules

The database and service layers shall enforce:

- unique user email;
- valid organizer foreign key;
- one chat per activity;
- unique participation per user/activity pair;
- message sender must reference a valid user;
- message must reference a valid chat;
- activity end time must be later than start time;
- capacity, when present, must be positive;
- lifecycle transitions must not reopen a completed/cancelled activity without an explicit future design change.

---

## 15. Dependency Rules

1. React Native never connects directly to PostgreSQL.
2. UI widgets never contain SQL/database logic.
3. FastAPI routes call services instead of directly implementing core rules.
4. Services use repositories for persistence.
5. Repositories do not decide user-facing business policy. Supabase access is mediated through a reviewed server-side client with least privilege.
6. Chat authorization is checked on the backend.
7. Map-provider details are isolated behind client/integration code and do not enter the core domain model.
8. Activity lifecycle owns the rule that completion schedules chat closure 24 hours later, while cancellation closes the chat immediately.

---

## 16. Deployment Boundary

The logical deployment is:

```text
[Mobile Device / Emulator]
        |
        | HTTPS / Realtime
        v
[FastAPI Application]
        |
        v
[Supabase (PostgreSQL) Database]

[Mobile App] ---> [External Map Provider]
```

Secrets such as database credentials and signing keys shall be supplied through environment configuration rather than committed source files.

---

## 17. Testing Implications

The architecture supports:

- unit testing service/domain rules;
- repository integration testing with a database;
- API testing of authentication and authorization;
- lifecycle tests for activity/chat synchronization;
- UI flow testing for Map → Join → Chat;
- negative tests for duplicate join, full activity, unauthorized chat, and closed chat.

---

## 18. Week 5 Architecture Decision Summary

The approved architecture is:

**React Native (Expo)/TypeScript → REST/HTTP → FastAPI → Service Layer → Supabase Client (supabase-py) → Supabase PostgreSQL (RLS)**

The central domain relationship is:

**User → Participation → Activity → Chat → Messages**

The central lifecycle rule is:

> **Joining an activity grants chat access; completion keeps the chat open for 24 hours, while cancellation closes it immediately.**


---

## Hardware Check-In Boundary

The instructor-requested hardware extension follows the same server-authoritative architecture:

```text
ESP32 + NFC/QR
    ↓ HTTPS / device secret
FastAPI hardware endpoint
    ↓
Supabase RPC + PostgreSQL
    ↓
Participation attendance status
```

A hardware scan never creates a new participation. It may only change an existing joined participant's attendance state to `CHECKED_IN`.

The station is treated as an external device actor, not a trusted database client. Device authentication, credential privacy, idempotency and activity-device binding are mandatory design rules.

See [HARDWARE_INTEGRATION.md](HARDWARE_INTEGRATION.md).
