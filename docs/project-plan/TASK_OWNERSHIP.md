# ActivityMap — Task Ownership Plan

**Version:** 1.0  
**Status:** Final — Week 6

## 1. Purpose

This document assigns primary ownership for ActivityMap work by role while keeping review and system understanding shared across the team.

The ownership model follows the existing team structure:

- Backend / Architecture;
- Data / Persistence;
- Security;
- Mobile Frontend / UI/UX.

Names can be mapped to these roles in the team roster without changing the responsibility structure below.

## 2. Ownership Principles

1. Every major subsystem has one primary owner.
2. No critical subsystem should be understood by only one person.
3. Security is reviewed throughout development rather than added only at the end.
4. Backend and mobile owners share responsibility for end-to-end integration.
5. Database changes are reviewed jointly by Backend/Architecture and Data/Persistence.
6. Documentation and testing are shared responsibilities.

## 3. Responsibility Matrix

| Work Area | Primary Owner | Required Review / Support |
|---|---|---|
| System architecture | Backend / Architecture | Data, Security, Mobile |
| FastAPI structure | Backend / Architecture | Security |
| API design | Backend / Architecture | Mobile, Security |
| Business/service layer | Backend / Architecture | Data, Security |
| PostgreSQL schema | Data / Persistence | Backend / Architecture |
| SQLAlchemy models/repositories | Data / Persistence | Backend / Architecture |
| Alembic migrations | Data / Persistence | Backend / Architecture |
| Data integrity/constraints | Data / Persistence | Security |
| Authentication | Security | Backend / Architecture |
| Authorization/roles/ownership | Security | Backend / Architecture |
| Input validation/security review | Security | Backend, Mobile |
| Negative security tests | Security | Whole team |
| Flutter project structure | Mobile Frontend / UI/UX | Backend / Architecture |
| Navigation/screens | Mobile Frontend / UI/UX | Whole team review |
| Map integration | Mobile Frontend / UI/UX | Backend / Architecture |
| Activity details/create/edit UI | Mobile Frontend / UI/UX | Backend / Architecture |
| Chat UI | Mobile Frontend / UI/UX | Backend / Architecture |
| Chat backend/realtime channel | Backend / Architecture | Security, Mobile |
| Message persistence | Data / Persistence | Backend / Security |
| Join/leave business rules | Backend / Architecture | Data, Security |
| Activity lifecycle/chat closure | Backend / Architecture | Data, Security |
| Moderation backend | Security | Backend / Architecture |
| Moderation UI | Mobile Frontend / UI/UX | Security |
| API integration | Backend + Mobile | Data/Security as needed |
| Unit/integration/API tests | Whole team by subsystem | Cross-review |
| Documentation | Whole team | Project lead/reviewer |
| Final demo/presentation | Whole team | Whole team |

## 4. Week 7 Ownership

### Backend / Architecture

Primary tasks:

- create FastAPI application structure;
- define routers/services/repositories boundaries;
- add health endpoint;
- connect service layer to repository interfaces;
- coordinate Flutter ↔ API contract.

### Data / Persistence

Primary tasks:

- configure PostgreSQL connection;
- implement SQLAlchemy base/session;
- create initial ORM models;
- create Alembic migration baseline;
- validate foreign keys/constraints;
- build repository foundation.

### Security

Primary tasks:

- review environment/secrets handling;
- define password hashing strategy;
- define authentication/token approach;
- define reusable authorization dependencies;
- review validation patterns before auth endpoints are implemented.

### Mobile Frontend / UI/UX

Primary tasks:

- create/validate Flutter application structure;
- implement navigation shell;
- establish API client configuration;
- implement initial loading/error patterns;
- prepare map screen shell for later activity integration.

## 5. Week 8 Shared Integration Goal

Backend and Mobile are jointly accountable for the first vertical slice:

```text
Flutter
  ↓
FastAPI
  ↓
Service
  ↓
Repository
  ↓
PostgreSQL
```

No subsystem is considered successful if it works only in isolation but cannot participate in the end-to-end flow.

## 6. Review Rotation

To reduce knowledge silos:

- Backend changes should periodically be reviewed by Data or Security;
- database changes should be reviewed by Backend;
- auth/security changes should be reviewed by Backend;
- Flutter API integration should be reviewed together by Mobile and Backend;
- important PRs should include at least one reviewer outside the primary ownership role where practical.

## 7. Escalation Rule

If a task blocks the critical path for more than one project work session, the owner should raise it to the whole team rather than continuing indefinitely in isolation.

Blocking categories include:

- database connection failure;
- incompatible API contract;
- map SDK/platform issue;
- authentication design conflict;
- realtime chat integration failure;
- schema migration conflict.

## 8. Ownership vs. Collaboration

Ownership means accountability, not exclusive access.

Every team member should be able to explain:

- the core user journey;
- architecture boundaries;
- database relationships;
- authentication/authorization model;
- join/chat business rules;
- how their component integrates with the rest of the system.

This supports the project requirement that knowledge is shared rather than isolated by subsystem.