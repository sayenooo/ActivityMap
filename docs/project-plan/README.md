# ActivityMap — Project Planning Documents

**Official proposal:** React Native/Expo + TypeScript, FastAPI, Supabase-managed PostgreSQL, 13-week plan. [Migration checklist](PROPOSAL_ALIGNMENT.md). The source implementation in legacy Flutter/SQLAlchemy is **not** proof of the new stack.

Planning and management deliverables for the 13-week Software Engineering project. Requirements and system design are linked from [the documentation index](../README.md).

## Planning deliverables

| Week | Deliverable | Document |
|---|---|---|
| 3 | SDLC comparison and Incremental Model selection | [SDLC_JUSTIFICATION.md](SDLC_JUSTIFICATION.md) |
| 4 | Basic COCOMO Organic-mode estimation | [COCOMO_ESTIMATION.md](COCOMO_ESTIMATION.md) |
| 4 | Work Breakdown Structure | [WBS.md](WBS.md) |
| 6 | Milestones, 13-week timeline, dependencies | [PROJECT_SCHEDULE.md](PROJECT_SCHEDULE.md) |
| 6 | Branch/commit/review rules | [GIT_WORKFLOW.md](GIT_WORKFLOW.md) |
| 6 | Development environments/configuration | [ENVIRONMENT_PLAN.md](ENVIRONMENT_PLAN.md) |
| 6 | Responsibility matrix | [TASK_OWNERSHIP.md](TASK_OWNERSHIP.md) |
| 8 | MVP local verification steps and expected results | [WEEK8_MVP_RUNBOOK.md](WEEK8_MVP_RUNBOOK.md) |

The detailed implementation-ready relational model is [DATABASE_SCHEMA.md](../design/DATABASE_SCHEMA.md). For presentation preparation use [MIDTERM_PREP.md](../MIDTERM_PREP.md).

## Current progress — 10 October 2026

- **Weeks 1–6:** documentation, requirements and design foundation completed.
- **Week 7 (legacy):** FastAPI/PostgreSQL and Flutter foundations committed; React Native/Supabase replacement is not verified.
- **Week 8 (legacy):** registration/login, map/details, Join/Leave and chat-access source exists in the former stack; official-stack integration and local verification remain outstanding.
- **Weeks 9–11:** real-time messages, message persistence, My Activities, organizer/lifecycle functions and security hardening.
- **Weeks 12–15:** integration, final tests, packaging, handover and presentation.

The full MVP requirements include real participant messaging and a 24-hour chat grace period after activity completion; neither should be presented as finished merely because they appear in design documents.
