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

## v321 — local offline runner
GitHub runs 45838497826 and 45838497805 at 72c2429 failed after three seconds; all four jobs had empty step arrays, sampled job logs returned 404 BlobNotFound. Exact failure cause remains unknown. Direct GitHub clone still fails DNS in the local execution environment; PGlite and Supabase Python client not installed. Added scripts/run_acceptance_v321.py and five runner unit tests. Local Python 3.13.5 unit tests passed 5/5, source blob hashes 005cc3766490ac89e7591b2c85a0f3d2494598af and 31e3cab9fbc794a27f00b5cad5fee4d95401a6b2. Actual full runner requires Python 3.12 and Node 22, a clean checkout and dependencies; not run against full repository. Run `py -3.12 scripts/run_acceptance_v321.py --install` from a separate clean Windows checkout. It records exact HEAD, tool versions and step exit codes in a temporary JSON report, stops on first failure, removes known project credential environment variables, and never launches Expo or applies migrations. `OFFLINE_GATES_PASS` is not native export, actual DB integration or release acceptance. Keep PR draft; no QR, main merge or live deployment.

## v322 — fresh-schema repair (not applied)
Found malformed repository schema.sql (blob c2ef3f6cea0e9d6e6cdd9472a9710c0e3d097ab9): five repeated core table blocks, one BEGIN/five COMMIT markers and truncated username fragments. Reconstructed the fresh-only baseline from b6369260's core schema, replaced the single-dollar member RPC with the checked-in activity_members_rpc.sql body, appended username_login.sql inside the one transaction, and revoked direct execution of the private signup trigger. Legacy 20-hour lifecycle semantics retained; proposal SQL remains separate. Updated the PGlite auth fixture to model email and raw_user_meta_data and use valid dollar quoting; the negative send test now uses the actually non-member admin instead of joined Bob. Added username role tests and dependency-free structure checks. Structural counts and source inspection passed; actual SQL engine and full integration have not run. Latest v321 CI runs 45838852541/45838852537 failed. No live DB, deployment or QR. Keep PR draft.

## v323 — core integration fixture (draft)
Added database/tests/proposalIntegrationV323.test.mjs to compose the repaired fresh baseline, reply RPC and all three candidate SQL files in one disposable PGlite database. It checks membership/capacity/RLS, text and reply access, real (not stubbed) RFID arrival, duplicate scan, audit revision/correction/manual arrival, card revocation and cancellation. Candidate chat_access now checks current locked activity metadata, wall-clock expiry, membership and an existing chat row before returning access metadata. Existing baseline and production DB are unchanged. The existing test:proposal glob includes the new fixture. Full deployed-schema updates (including media, moderation and private chat), concurrency and actual Supabase/API validation remain separate gates. SQL fixture execution is not confirmed because the local runtime has no PGlite/PostgreSQL; no PASS claim. No live migration, main merge, deployment or QR.

## v330 — full regression attempt (BLOCKED)
At 789d8434ce65a3d2c038a5fd808e6ac78036bd07, repository tree contains 347 mobile test modules (756 files total). Latest CI runs 45842407848 / 45842407847: four failed jobs, zero recorded steps, empty runner names; exact infrastructure cause unknown. Direct GitHub access via git ls-remote failed DNS; local Python 3.13.5 lacks Supabase/PostgREST; no full checkout. Reconstructed six exact files for v327–v329 (all six Git blob hashes matched current tree), executed Node 22.16.0 focused tests 11/11 PASS, strict no-emit TypeScript check of three helper modules PASS. Checked 35 literal smoke-test source assertions against GitHub content (35/35 matched; not a test execution). Parsed both committed npm lockfiles: root dependency specs match both manifests, resolved Expo 58.0.26 and PGlite 0.5.10; this is not npm ci. Aligned local acceptance runner with CI by adding strict mobile lockfile gate before dependency installation; changed runner unit assertions accordingly, not yet executed. Do not mark full regression complete. Next action: run `py -3.12 scripts/run_acceptance_v321.py --install` in separate clean checkout with Node 22; inspect JSON report and first failing command. No QR, production secrets, live database changes, deploy or merge. No new product feature added in this stage.

## v330.1 — first Windows acceptance evidence
User supplied Windows runner output: Python 3.12.10, Node 22.23.5, npm 10.9.9; mobile syntax 347/347 PASS, smoke 4/5 PASS. Failing exact multiline joined read-position assertion is present in the GitHub LF source; simulated CRLF source reproduces the failure, normalization restores the match. Added LF checkout attributes for source/tests and normalized smoke source reads without relaxing the authorization assertion. The user's actual checkout line endings were not directly inspected; rerun on fresh checkout required. No native changes. Later acceptance gates not reached.

## v330.2 — Windows baseline fixture repair
User Windows run after v330.1: syntax 347/347, smoke 5/5, lockfile READY, npm installs and backend dependency installation successful. Baseline PGlite 3/4; SQLSTATE 42601 in auth.uid fixture at single dollar delimiter, before schema execution. Corrected all four single-dollar delimiters in schema.test.mjs using literal replacements. Added dependency-free guard for all five SQL fixture modules. No production SQL change; rerun actual database tests on Windows. Later gates remain pending.

## v330.3 — first mobile regression triage
User supplied a truncated tail of mobile regression output, containing 50 fully named failing cases (plus a preceding partial failure). Exact suite totals absent. The runner reached mobile regression, implying earlier baseline/proposal/typecheck gates did not stop that run; request complete log to confirm. Two commits 5e1c977 and 73079a7 update 15 test modules: scheduled-end/terminal closure rules for My Events/Organizer, route and profile refresh wiring, explicit username label, current map layout and atomic coordinate updates, scoped roster read guard and mobile-only workflow gate ordering. No tests skipped or removed; product files unchanged. 11/11 targeted source checks matched GitHub content; revised suites not executed. Full suite still BLOCKED; remaining chat, settings, Windows launcher and other failures require triage. No deploy, production database or QR.

## v330.4 — autonomous mobile regression triage
Commits 7c8dca7, ec9e2dd and 8f6dc54 update 20 test modules against the current composer, canonical server row actions, scoped reactions/reply navigation, member profile/report, media expiry, post-join chat and launcher guards. No product source or database migration changes, no intentionally skipped tests. Source inspection only; actual full mobile regression and revised test outcomes not confirmed. Prior Windows log is truncated; earlier failures may be absent. Keep acceptance BLOCKED, PR draft, no QR or deploy. Batch remaining checks before requesting a single complete Windows acceptance log.
