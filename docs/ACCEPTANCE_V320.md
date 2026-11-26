# v320 — consolidated ActivityMap acceptance

**Status: BLOCKED; not a release candidate.** Keep PR #59 draft. No live migrations, deploys, or QR testing until the technical gates below are satisfied.

## Reproducible checks (fresh checkout of this PR)

Use Node 22 and Python 3.12. The database scripts use an isolated in-memory PostgreSQL engine, not the live Supabase instance. Do not supply production credentials.

```powershell
Push-Location database
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run test:proposal
Pop-Location
Push-Location mobile
npm ci --ignore-scripts --no-audit --no-fund
npm run test:syntax
npm run test:smoke
npm run typecheck
npm test
Pop-Location
Push-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest -q
Pop-Location
python -m unittest discover -s scripts/tests -v
```

Each command must exit zero before proceeding. Record exact HEAD (`git rev-parse HEAD`), tool versions, failures and totals. Do not interpret a successful helper test as a mobile runtime or database pass.

## Required integration gates
- [ ] Full mobile typecheck, regression suite, Android/iOS export.
- [ ] Backend pytest and routing tests.
- [ ] Baseline and proposal SQL fixture suites.
- [ ] Integrate candidate lifecycle, attendance and RFID definitions against a disposable copy of the actual schema and grants; check lock ordering and concurrent writes.
- [ ] Verify participant/nonparticipant/organizer/device roles, closed/cancelled event access, media access and storage policies; inspect actual grants/RLS and confirm no cross-account data leakage.
- [ ] Validate API contract and database lifecycle consistency against two isolated accounts. No production migration from this PR.

## Consolidated device acceptance (only after technical gates)
- [ ] Login, switch account, profile/name/avatar and privacy persistence.
- [ ] Explore, filters, map, activity creation/edit, join/leave, attendance, cancellation and scheduled completion.
- [ ] Personal/group chats: send, edit, delete, reply, reaction, media, unread and expiry.
- [ ] Requests, accept/decline/remove, block/unblock/re-add and chat authorization.
- [ ] Navigation, keyboard, layout, background/resume, relaunch and network failure.
- [ ] Physical RFID station enrollment, assignment, scan, duplicate and revoked card; measure latency.

## Evidence at entry
Previous head a2cc3e7. Actions runs 45838118085 and 45838117819 finished with failure; all four jobs report empty step arrays. Root cause is not established. Local GitHub DNS resolution failed; no installed PGlite/PostgreSQL or full checkout available. Re-ran 13 focused Node tests from retained local v314/v316/v317/v318 files (13 passed); the Git blob hashes match the earlier recorded evidence. This is not a full checkout or integration acceptance.

Do not merge or declare stable until actual evidence exists for every gate. Keep Linko separate.
