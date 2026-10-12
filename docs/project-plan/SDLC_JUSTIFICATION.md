# ActivityMap — SDLC Selection and Justification

**Alignment note:** The official proposal selects React Native/Expo + FastAPI + Supabase with a 13-week schedule. The original Incremental SDLC choice is retained as an existing project decision; this document is revised to fit the official proposal.

**Version:** 1.0  
**Status:** Final — Week 3  
**Project:** ActivityMap mobile application  
**Selected SDLC:** Incremental Model

---

## 1. Purpose

This document compares the SDLC approaches considered for ActivityMap and records the development-process decision required for Week 3 of the project roadmap.

The evaluated models are:

- Agile;
- Incremental;
- Waterfall;
- V-Model.

The selected model for ActivityMap is the **Incremental Model**. Agile practices may be used inside each increment for team coordination, but the formal SDLC choice is Incremental.

---

## 2. Project Characteristics Affecting the Decision

ActivityMap is a semester-scale mobile software project with several connected subsystems:

- React Native mobile UI;
- map-based activity discovery;
- FastAPI backend;
- persistent relational database;
- authentication and authorization;
- activity participation;
- activity-specific participant chat;
- organizer functionality;
- moderation;
- testing and deployment.

The core product flow crosses several layers:

> **Map → Activity Details → Join → Participation → Chat Access → Activity End → Chat Closure**

Because this flow depends on mobile UI, backend services, database state, permissions, and lifecycle rules working together, integration risk is significant. The project therefore benefits from building and validating working end-to-end pieces before the entire feature set is complete.

The course also has staged deliverables across a fixed 13-week schedule, making it useful to produce measurable working increments rather than postponing integration until the end.

---

## 3. Evaluation Criteria

The SDLC alternatives are compared using the following criteria:

1. **Requirements fit** — suitability when requirements are mostly known but may still be refined.
2. **Early integration** — ability to test React Native, FastAPI, database, map, and chat together before final delivery.
3. **Risk control** — ability to discover technical and architectural problems early.
4. **Course fit** — compatibility with the 13-week staged roadmap.
5. **Testing support** — ability to test each completed part continuously.
6. **Team coordination** — suitability for a small student development team.
7. **Change handling** — ability to incorporate justified requirement or design changes without restarting the entire project.
8. **Documentation fit** — compatibility with required SRS, design, estimation, testing, and final documentation.

---

## 4. Alternative Comparison

| Model | Strengths for ActivityMap | Weaknesses for ActivityMap | Overall Fit |
|---|---|---|---|
| **Waterfall** | Clear sequential phases; strong documentation; easy to explain | Working integration appears late; requirement/design mistakes may be expensive to discover; map/chat/backend issues could surface near the end | Medium-Low |
| **V-Model** | Strong relationship between requirements and testing; good traceability; disciplined validation | Relatively rigid; changes are costly; heavy for a small semester project; still encourages a largely sequential process | Medium |
| **Agile** | Flexible; frequent feedback; good for evolving UI and priorities; encourages continuous collaboration | Pure Agile/Scrum may add process overhead; course deliverables require formal documents and fixed phase outputs; less explicit about staged architectural increments | High |
| **Incremental** | Delivers working portions progressively; supports early integration; reduces technical risk; fits staged semester milestones; each increment can be tested independently | Requires careful decomposition and stable interfaces; poorly planned increments can create rework | **Very High** |

---

## 5. Waterfall Analysis

Waterfall would organize ActivityMap into a strict sequence such as requirements → design → implementation → testing → deployment.

### Advantages

- requirements and documentation are completed before implementation;
- milestones are simple to understand;
- suitable when requirements are completely stable;
- matches some academic documentation expectations.

### Disadvantages for ActivityMap

ActivityMap contains integration-heavy features. For example, joining an activity must update persistent participation data and immediately affect authorization for the activity chat. If implementation and integration are delayed until a late phase, errors in the data model, API boundaries, or mobile flow may be discovered too late.

The project also includes map interaction and real-time or near-real-time chat behavior, both of which are easier to validate through early working prototypes.

### Decision

Waterfall is **not selected** because it creates too much late-integration risk for this project.

---

## 6. V-Model Analysis

The V-Model extends a sequential development process by pairing development stages with corresponding testing stages.

### Advantages

- strong test planning;
- clear traceability from requirements to validation;
- useful for systems where requirements are highly stable and verification is critical.

### Disadvantages for ActivityMap

The V-Model is more rigid than necessary for a student mobile application. UI decisions, map behavior, API details, and chat interaction may need refinement after early implementation. A strict V-Model would make such changes more expensive and process-heavy.

ActivityMap will still use the V-Model's useful principle of connecting requirements to tests through acceptance criteria, but the V-Model itself will not be the primary lifecycle.

### Decision

V-Model is **not selected** as the main SDLC.

---

## 7. Agile Analysis

Agile development supports short feedback cycles, changing priorities, frequent communication, and iterative product improvement.

### Advantages

- suitable for UI/UX refinement;
- encourages frequent team communication;
- supports requirement changes;
- enables continuous testing and integration;
- encourages delivery of working software.

### Limitations for This Course Project

The course roadmap requires explicit formal artifacts including an SRS, SDLC justification, COCOMO estimation, WBS, system design documentation, security review, testing report, and deployment documentation.

A pure Scrum-style process is therefore less suitable as the formal project model because the course itself imposes several sequential documentation checkpoints.

### Decision

Agile is **not selected as the formal SDLC**, but selected Agile practices may be used inside increments, such as:

- short planning cycles;
- task boards/issues;
- frequent commits;
- code review;
- continuous integration;
- regular team review of completed work.

---

## 8. Incremental Model Analysis

The Incremental Model divides the complete system into a sequence of functional increments. Each increment goes through analysis, design, implementation, integration, and testing and produces a more complete version of the system.

This matches ActivityMap well because features can be grouped around end-to-end user capabilities rather than implemented as isolated technical layers.

For example, instead of implementing the entire database first, then the entire backend, and finally the entire mobile app, the team can build a thin vertical slice where a React Native screen calls FastAPI, which accesses Supabase-managed PostgreSQL via the Supabase client and returns data to the UI.

### Main Advantages for ActivityMap

- early validation of the full technology stack;
- early discovery of API/database/UI integration problems;
- usable software appears before the end of the semester;
- testing happens throughout development;
- high-risk functionality can be implemented earlier;
- changes can be isolated to later increments when possible;
- progress is visible and measurable;
- fits the course's staged roadmap.

### Main Risk

Incremental development requires careful interfaces and dependency planning. For example, the activity entity and participation rules must be stable enough for later chat functionality to build on them.

This risk will be controlled through the SRS baseline, Week 5 architecture/design work, API contracts, database constraints, and continuous integration.

---

# 9. Selected SDLC

## Decision: Incremental Model

ActivityMap shall use the **Incremental Model** as its formal Software Development Life Cycle.

Each implementation increment shall deliver a coherent, testable extension of the previous system rather than a disconnected technical component.

Agile practices may be used for day-to-day task execution, but they do not replace the formal Incremental lifecycle decision.

---

## 10. Planned ActivityMap Increments

The implementation increments below align with the existing course roadmap. Detailed task decomposition will be produced during Week 4 WBS work.

### Increment 0 — Requirements, Planning, and Design Foundation

**Weeks:** 1–6

Outputs include:

- project proposal;
- SRS and use cases;
- SDLC decision;
- estimation and WBS;
- system architecture;
- UI design;
- ER model;
- project schedule and Git workflow.

This increment establishes the stable foundation required before significant implementation.

### Increment 1 — Core Vertical Slice

**Target:** Weeks 7–8

Primary goal: demonstrate the first complete mobile-to-backend-to-database journey.

Expected capabilities include a subset of:

- React Native application structure;
- FastAPI connectivity;
- Supabase-managed PostgreSQL persistence and policy review;
- authentication foundation;
- activity retrieval;
- basic map/activity display;
- activity details.

The result should prove that the main technology stack works end to end.

### Increment 2 — Participation and Activity Chat

**Target:** Weeks 9–10

Expected capabilities include:

- Join and Leave;
- duplicate participation protection;
- capacity validation;
- chat authorization based on participation;
- activity chat messaging;
- activity/chat lifecycle synchronization;
- security controls for protected operations.

This increment delivers ActivityMap's defining interaction:

> **Join Activity → Gain Chat Access**

### Increment 3 — Organizer, Moderation, and Feature Completion

**Target:** Weeks 10–11

Expected capabilities include:

- create/edit/cancel activity;
- participant viewing;
- My Activities;
- reports and basic moderation;
- improved UI/UX;
- integration fixes and refactoring.

### Increment 4 — Stabilization and Delivery

**Target:** Weeks 12–13

Expected work includes:

- unit testing;
- integration testing;
- API and UI testing;
- negative-path testing;
- defect fixing;
- deployment/package preparation;
- user and maintenance documentation;
- final presentation and live demo.

---

## 11. Development Cycle Inside Each Increment

Each increment shall follow a small complete engineering cycle:

1. **Select requirements** from the approved SRS.
2. **Refine design** for the selected functionality.
3. **Implement** the mobile/backend/database changes.
4. **Integrate** the increment with the existing system.
5. **Test** normal and negative paths.
6. **Review** the result against acceptance criteria.
7. **Document** important changes and decisions.

An increment is not considered complete merely because code exists. It must integrate with the existing system and satisfy its relevant requirements and tests.

---

## 12. Requirements Change Control

The Week 3 SRS is treated as the project requirements baseline.

After the baseline is approved:

1. MVP scope shall not be changed casually.
2. A proposed requirement change shall identify the reason and affected requirements.
3. The team shall evaluate its effect on scope, architecture, database design, UI, testing, and schedule.
4. Accepted changes shall be reflected in the SRS and relevant design documents.
5. Git history shall provide traceability for documentation and implementation changes.

Optional features shall not displace required MVP functionality.

---

## 13. Testing Strategy Under the Incremental Model

Testing shall occur throughout development rather than only after all features are implemented.

Relevant testing includes:

- unit tests for service/business rules;
- repository/database integration tests;
- API tests;
- authorization and negative-path tests;
- mobile user-flow tests;
- regression testing after new increments are integrated.

Examples of requirements that must be tested early include:

- duplicate Join attempts are rejected;
- users cannot join completed/cancelled activities;
- non-participants cannot send messages to an activity chat;
- leaving an activity removes chat participation permission;
- closed chats reject new messages;
- organizers cannot modify another organizer's activity;
- persistent data remains after restart/redeployment.

---

## 14. Why the Selected Model Fits the Core Product Flow

ActivityMap's most important product behavior crosses multiple subsystems:

```text
Map Marker
    ↓
Activity Details
    ↓
Join Request
    ↓
Participation Stored
    ↓
Chat Authorization Granted
    ↓
Participant Messaging
    ↓
Activity End
    ↓
Chat Closed
```

An Incremental process allows this chain to be implemented and validated progressively. Problems in permissions, lifecycle logic, persistence, API design, or mobile navigation can therefore be discovered before final delivery.

---

# 15. Final Decision

**ActivityMap will use the Incremental SDLC Model.**

The choice is based on the project's integration risk, semester schedule, staged course deliverables, need for continuous testing, and need to produce working end-to-end software before the final weeks.

Waterfall and V-Model provide useful discipline but are too rigid for the expected refinement and integration needs. Agile provides useful working practices, but the Incremental Model better expresses the formal lifecycle required by the course while still allowing Agile practices within each increment.

This decision shall guide Week 4 estimation/WBS, Week 5 system design, and subsequent implementation planning.