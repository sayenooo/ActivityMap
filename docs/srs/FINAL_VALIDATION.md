# ActivityMap — Final SRS Validation Record

**Version:** 1.1 — lifecycle clarification applied 2026-09-22  
**Status:** Historical requirements validation, pending reapproval after official proposal technology alignment (updated lifecycle wording)  
**Week:** 3 — SDLC Selection and SRS Validation

---

## 1. Final SRS Definition

The final ActivityMap Software Requirements Specification consists of:

1. `docs/srs/README.md` — principal SRS document;
2. `docs/srs/USE_CASES.md` — detailed use-case specification;
3. this validation record — confirmation that the Week 2 draft was reviewed and accepted as the Week 3 requirements baseline. The activity-chat lifecycle text below incorporates a later clarification (24 hours after completion; immediate closure on cancellation).

The requirements baseline is considered sufficiently stable for Week 4 estimation/WBS and Week 5 system design.

---

## 2. Validation Checklist

| Required Area | Status | Evidence in SRS |
|---|---|---|
| Product purpose and scope | PASS | Purpose and Product Scope sections |
| Stakeholders | PASS | Stakeholders section |
| Actors | PASS | Guest, Registered User, Organizer, Administrator |
| User needs | PASS | UN-series requirements |
| Functional requirements | PASS | FR-AUTH, FR-MAP, FR-PART, FR-CHAT, FR-ORG, FR-LIFE, FR-MOD |
| Non-functional requirements | PASS | Security, performance, reliability, usability, maintainability, platform constraints |
| Business rules | PASS | BR-series rules |
| UI scope | PASS | UI-01 through UI-11 |
| Database storage scope | PASS | User, Activity, Participation, Chat, Message, Report |
| Acceptance criteria | PASS | AC-series criteria |
| MVP scope | PASS | MVP Scope section |
| Out-of-scope features | PASS | Out of Scope section |
| Use cases | PASS | `USE_CASES.md` |
| Core map-to-chat flow | PASS | Map → Activity → Join → Chat → Activity End → Chat Closure |
| Authorization rules | PASS | participant-only chat; organizer/admin protection |
| Lifecycle rules | PASS | completion permits a 24-hour grace period; cancellation closes chat immediately |
| Persistent storage requirement | PASS | persistence and relational integrity requirements |

---

## 3. Consistency Review

The SRS was reviewed for consistency across the project's core concepts.

### Location and Activity

- discoverable activities contain geographic information;
- active activities are shown through map-based discovery;
- completed/cancelled activities are not treated as joinable active activities.

### Activity and Participation

- authenticated users may join eligible activities;
- duplicate participation is prohibited;
- capacity rules are enforced when a capacity exists;
- leaving changes the user's participation state.

### Participation and Chat

- successful Join grants activity-chat access;
- only eligible participants may send messages;
- leaving removes chat participation permission;
- users cannot send messages to a closed chat.

### Activity and Chat Lifecycle

- each activity has exactly one associated participant chat;
- activity completion schedules chat closure for 24 hours after the activity end/completion time;
- eligible participants can continue messaging during that 24-hour grace period;
- activity cancellation closes the chat immediately;
- stored messages do not need to be deleted merely because the chat closes.

### Organizer and Administration

- ordinary users cannot edit another organizer's activity;
- organizer actions are ownership-protected;
- administrative operations require authorization;
- reporting/moderation is included at a basic MVP level.

---

## 4. Requirements Quality Review

The final baseline follows these rules:

- functional requirements describe externally observable system behavior;
- business rules define domain restrictions separately from UI design;
- implementation-specific details are avoided unless they are explicit project/platform constraints;
- important requirements have stable identifiers for future traceability;
- negative paths are represented in requirements and acceptance criteria;
- MVP scope is separated from future/optional functionality.

---

## 5. Core Requirements Baseline

The defining ActivityMap behavior is approved as:

> **A user discovers an activity on the map, views its details, joins the activity, automatically receives access to its participant chat, communicates with other participants, and loses the ability to send new messages 24 hours after the activity ends (or immediately if the activity is cancelled).**

This behavior is part of the MVP and must remain traceable through architecture, database design, APIs, UI design, implementation, security, and testing.

---

## 6. Change Control After Finalization

The SRS is now treated as a baseline rather than an informal draft.

Future changes shall:

1. identify the affected requirement IDs or use cases;
2. explain the reason for the change;
3. evaluate effects on scope, architecture, UI, database, schedule, security, and testing;
4. update the SRS and related design documents when approved;
5. remain traceable through Git history.

Unplanned optional functionality shall not replace or delay agreed MVP requirements.

---

## 7. Validation Result

**Result: PASS**

The previous ActivityMap requirements package was accepted as the **Final SRS v1.0** for Week 3. The subsequently supplied official proposal introduces React Native/Expo, Supabase and a 13-week schedule. This validation record must be reconfirmed by the team before it is treated as approval of that new baseline. **Lifecycle clarification (2026-09-22):** after a completed activity, chat stays open for 24 hours; cancellation closes chat immediately. This record's lifecycle wording was updated accordingly.

The project may proceed to Week 4 estimation and Work Breakdown Structure using this requirements baseline.