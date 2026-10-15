# Repository cleanup — 15 October 2026

The revised proposal is the baseline for current work.

- Promoted the React Native/FastAPI/Supabase prototype into the main `mobile/` and `backend/` directories.
- Removed the legacy Flutter/SQLAlchemy/Alembic implementation and its obsolete CI/setup instructions from the active tree.
- Removed the redundant `official-stack/` wrapper and duplicated proposal-alignment/runbook material.
- Consolidated long overlapping SRS, design, ERD, UML, schedule, WBS and SDLC documents into requirements, architecture, UI, plan and verification guides. Preserved the historical COCOMO calculation with its uncertainty stated.
- Added the current proposal PDF once under `docs/proposal/`.
- Aligned code with reusable station assignment, RFID-only scans, private attendance, preserved arrival history and current chat rules.
- Added an installable Expo project, API/database tests and a single CI workflow with three jobs.
- Removed premature “final”/“completed” claims. See [status](STATUS.md) for actual evidence and remaining work.

## Earlier work

The pre-cleanup commit is [`569e2acb9b1d1335a19b8f6a9da4bfc8c6c77024`](https://github.com/sayenooo/ActivityMap/tree/569e2acb9b1d1335a19b8f6a9da4bfc8c6c77024). Git history retains the older code and course documents. No history rewriting is required to recover them:

```sh
git show 569e2acb9b1d1335a19b8f6a9da4bfc8c6c77024:docs/project-plan/WBS.md
```

No completed pull-request discussion or existing commit was deleted.
