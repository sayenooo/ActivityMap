# ActivityMap — Git Workflow

**Proposal migration rule:** Develop the official React Native/Supabase stack on a review branch. Preserve the legacy Flutter/SQLAlchemy `main` until the team reviews tests; do not merge unverified replacements.

**Version:** 1.0  
**Status:** Final — Week 6

## 1. Purpose

This document defines how the ActivityMap team shall use Git and GitHub during implementation, review, integration, and release work.

## 2. Branch Strategy

ActivityMap will use a lightweight feature-branch workflow.

### `main`

`main` is the stable integration branch.

Rules:

- no unfinished experimental work should be committed directly to `main`;
- feature work should normally be completed on a short-lived branch;
- changes should be reviewed before merge when another teammate is available;
- `main` should remain runnable or return to a runnable state quickly after integration.

### Feature branches

Naming convention:

```text
feature/<short-description>
fix/<short-description>
docs/<short-description>
test/<short-description>
refactor/<short-description>
```

Examples:

```text
feature/auth-login
feature/activity-map
feature/activity-chat
fix/duplicate-join
Docs/system-design
```

Branch names should remain short, lowercase, and hyphen-separated.

## 3. Work Flow

For implementation work:

```text
Create/choose task
      ↓
Pull latest main
      ↓
Create feature branch
      ↓
Implement small coherent change
      ↓
Run relevant checks/tests
      ↓
Commit with clear message
      ↓
Push branch
      ↓
Open Pull Request
      ↓
Review / fix comments
      ↓
Merge to main
      ↓
Delete completed feature branch
```

## 4. Commit Convention

Preferred commit format:

```text
<type>: <short imperative description>
```

Recommended types:

- `feat:` new functionality;
- `fix:` bug fix;
- `docs:` documentation;
- `test:` tests;
- `refactor:` internal restructuring without feature change;
- `chore:` setup, dependency or maintenance work.

Examples:

```text
feat: add activity join endpoint
feat: add map marker loading
fix: prevent duplicate participation
test: cover closed chat authorization
docs: add database schema
refactor: move activity rules into service layer
```

Commits should represent understandable units of work. Avoid vague messages such as `update`, `changes`, or `final`.

## 5. Pull Request Rules

A pull request should contain:

- a clear title;
- what changed;
- why the change is needed;
- relevant requirement/use-case reference where useful;
- tests or verification performed;
- screenshots for meaningful UI changes when practical.

A PR should be kept small enough to review.

## 6. Review Checklist

Before merge, reviewers should check:

- behavior matches SRS/business rules;
- UI does not contain database logic;
- route handlers do not contain duplicated core business logic;
- authorization is enforced on the backend;
- user input is validated;
- database changes preserve integrity;
- no secrets or credentials are committed;
- tests are added or updated when appropriate;
- documentation is updated when architecture or requirements change.

## 7. Merge Policy

Preferred merge method: **Squash merge** for short-lived feature branches where multiple work-in-progress commits form one logical change.

A normal merge may be used when preserving separate commits provides useful history.

Do not force-push shared branches unless the team explicitly agrees.

## 8. Conflict Handling

When a branch conflicts with `main`:

1. update the local copy of `main`;
2. merge or rebase the latest `main` into the feature branch;
3. resolve conflicts locally;
4. rerun affected tests;
5. push the resolved branch;
6. complete review before merge.

## 9. Database Change Workflow

Database schema changes require special care.

For every schema change:

- update the ORM model;
- create/update the migration;
- review foreign keys and constraints;
- verify existing development data behavior;
- update `docs/design/DATABASE_SCHEMA.md` if the logical schema changes.

Manual production-style database edits that are not represented in code/migrations should be avoided.

## 10. Secrets and Configuration

Never commit:

- database passwords;
- JWT/private secrets;
- map API secrets;
- personal credentials;
- `.env` files containing real secrets.

The repository should contain an example environment file such as `.env.example` with placeholder values only.

## 11. Definition of Done for a Development Task

A task is done when:

1. implementation is complete;
2. code follows architecture boundaries;
3. relevant tests/checks pass;
4. negative paths are handled where applicable;
5. no secret is committed;
6. documentation is updated if needed;
7. code has been merged to `main`;
8. the integrated application remains runnable.

## 12. Traceability

Important changes should be traceable from:

```text
Requirement / Use Case
        ↓
Task or GitHub Issue
        ↓
Feature Branch
        ↓
Commit(s)
        ↓
Pull Request / Review
        ↓
main
```

This workflow supports the course requirement for visible configuration management and shared team understanding.