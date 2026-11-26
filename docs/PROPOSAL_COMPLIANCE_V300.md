# v300 — Proposal compliance: lifecycle (candidate, not release)
Source of truth: ActivityMap Project Proposal, revised 15 October 2026, §§4, 5, 6, 7. Base 34b6d499c4da796b41c08c7b9ceda70c8f2cd210.

## Draft
- SQL candidate restricts participant Join and voluntary Leave to before scheduled start. Existing row locks, capacity and duplicate membership checks retained.
- Membership-protected chat available only while activity ACTIVE and before scheduled end. Cancellation/early completion closes access immediately. Treating COMPLETED as terminal is an explicit interpretation of the proposal's completion workflow.
- Isolated PostgreSQL test fixture covers positive, boundary and negative cases. Tests not yet run. It does not test actual deployed schema, all storage policies, API, mobile cache or hardware.
- No migration applied, no main/Render change, no change to legacy baseline/tests. File intentionally outside auto-run migration directories. Do not run on shared staging yet.

## Verify
From repository root: cd database; npm ci; node --test tests/proposalLifecycleV300.test.mjs
Full existing tests intentionally still reflect v298. Before integration, reconcile actual live RPC signatures and definitions, all chat/media/read/write policies, triggers and grants; migrate baseline and legacy regression expectations; align mobile eligibility/copy, expiry timers and cached/private data handling. Test role isolation, organizer removal and rejoin permissions, cancellation during pending messages, boundaries and storage access. Isolated database first, then backed-up ActivityMap staging only after review. Never use Linko.

## Remaining gates
P0: attendance corrections with audit reason and actor; one active card per user + unlink/revoke; station last_seen/status; distinct firmware responses; physical card enrollment, station assignment/reuse and scan flow; duplicate/invalid/network failure tests; measure API acceptance to app display (target <=5s).
P0: backend/mobile/DB deployment alignment, full tests and real two-account iPhone walkthrough.
P1: unified UI and attendance status UX; review SRS/UML/ERD/WBS and final documentation.
No public reliability penalties or feature expansion. Preserve demo cards, manual fallback and optional hardware per event. One working physical station remains a semester deliverable.

## v301 mobile alignment (draft)
Client entry points now use scheduled-start Join/Leave and active-only chat eligibility; shared helper covers inbox, My Events, Organizer and Calendar. Activity details and App request guards updated. Changed direct regression expectations for these helpers. Remaining: audit all legacy assertions and any separate event discovery filters, open group history expiry and cached/media cleanup; full TypeScript, mobile, SQL and live two-account test runs. Until SQL is deployed on the correct verified project the client/server policies differ. Do not release the branch yet.

## v302 attendance audit candidate
SQL review file: database/proposal/attendance_audit_v302.sql. Adds revision and last attendance update time to the existing participation; private append-only-by-client audit records; logs first RFID/manual confirmation, not duplicates; corrections require owner, reason, current revision and active membership. Resetting a mistaken arrival after closure is allowed; new confirmation after the window is not. Existing historical rows keep revision 0; no invented audit events. A reset may be followed by a new valid scan while the window remains open. No membership changes, no NO_SHOW state or penalty.
FastAPI correction/history endpoints use caller JWT and no-store on successful responses. UI not yet wired. SQL not applied, API tests not yet run, actual Supabase schema and all alternative update paths not inspected. Before enabling, run isolated real PostgreSQL tests covering original scan, duplicate, stale revision, reset, rescan, wrong organizer, closed window, no direct audit access, history paging and transaction rollback. Verify every route on actual ActivityMap staging only after review. Full integration and current main remain unchanged.

Isolated v302 regression fixture added: `cd database`, `npm ci`, `node --test tests/proposalAttendanceAuditV302.test.mjs`. It covers first/duplicate scan, negative roles, reason, audit cursor, stale correction, closure and manual correction. Fixture invokes the trusted internal arrival function, not the production station-auth path; concurrent operations, original manual arrival, transaction rollback and complete schema integration still need verification. No test execution claimed.

## v303 card lifecycle and station heartbeat candidate
- Review SQL: database/proposal/rfid_card_lifecycle_v303.sql. Partial unique index enforces one active tag per user; existing card hash PK enforces one account per tag. Duplicate legacy mappings block migration; review manually, no silent deletion.
- Supervised admin enrollment; current user unlink or administrator revoke by versioned link UUID; no UID/hash in status RPCs. Revoked cards excluded from scan lookup; row lock serializes scan and revoke. Admin can explicitly reuse revoked tags; re-enrollment overwrites old card binding metadata (not a full card audit history). Attendance history is separate and retained. Hashing is not identity assurance.
- Station last_seen updated by successful authenticated assignment poll and accepted scan; 30-second recent/stale heuristic is not proof of continuous connectivity. No new credentials or client grants to card table. Firmware feedback, UI and physical checks still pending.
- API contracts added. SQL candidate not applied; tests not run; compare actual deployed signatures and permissions before integration. Test duplicate users/tags, revoke, stale link, concurrent scan/revoke, valid station poll, disabled station and wrong credentials. Do not deploy until all gates pass.

Isolated v303 fixture: `cd database`, `npm ci`, `node --test tests/proposalCardLifecycleV303.test.mjs`. Uses the real v303 SQL but a test-only arrival recorder; tests do not cover full v302 integration, concurrent scan/revoke or physical device. Not executed in this review.

## v304 firmware feedback candidate
Hardware-only exact SQL error allowlist and Serial feedback mapping added, with fail-closed assignment validation and strict successful check-in payload validation. Revoked/unknown tag intentionally share one response; no private identifier or SQL detail returned. Failed/uncertain POST clears local assignment confirmation. Serial RTT is not the proposal's API-to-display latency; hardware README documents measured acceptance scenarios and reporting protocol. API tests and host C++ feedback test prepared; actual execution and board compile not yet confirmed. No migration, deployment or hardware flash performed. Need correct ActivityMap Supabase access, integrated SQL review/tests, real ESP32 and two-account phone before release.

### v304 host verification
Executed the host C++ feedback mapping test with g++ -std=c++11 -Wall -Wextra -pedantic. Both test/header Git blob hashes matched the committed files (bb9de0644748af54403e8a753fded0abbbff915e and 274557fd35a53403aaf2b39af98466cbcd2908ee). Exit code 0, all nine assertions passed. This is a host-only mapping test, not firmware compilation or API/DB/physical validation. Arduino CLI unavailable and direct GitHub clone DNS failed in this environment.

## v305 UI foundation (draft)
Shared spacing/type tokens, original blue/ink/lime identity, compact branded auth hero, form surfaces, search-first Explore header, native-view tab icons and cleaner cards. No new packages, auth flow changes, backend edits or invented event content. Retains five tabs, real activity facts, existing accessibility labels, guest/sign-in/recovery and unread badges. The dark chat theme is only adjusted at the tab bar in this stage. Full typecheck, regression run, small-screen/dynamic type and real iPhone visual acceptance pending; no screenshot or device test claimed. Next: attendance/card/station management UI and remaining screens.

## v306 attendance and RFID mobile UI (draft)
Organizer roster now exposes private history and revision-checked correction via v302 endpoints, with reason, explicit confirmation, pagination and server-confirmed refresh. Missing revisions on legacy API disable correction. Manual check-in retained. Station heartbeat shows recent/stale/unknown based on last_seen and device clock (not proof of connectivity). Profile has explicit own-card status refresh and confirmed unlink via v303. Supervised admin enrollment remains via authenticated API/Swagger. No automatic enrollment or UID storage. Correction UI unmounts with roster/event/account and on background; pending network results scoped to current component. Must verify token refresh/switch race, concurrent operations, full typecheck/tests and real two-account acceptance before merge. APIs are not deployed; no hardware or phone test claimed.

### v306.1 session hardening
Both new private UI panels remount on token epoch change without putting credentials in React keys. Old alert/network callbacks check the current epoch; correction confirmation rechecks current disabled/eligibility/saved state. Tests and actual runtime acceptance remain pending. No main merge or backend deployment.

## v307 Map & Activity Details (draft)
Map-first layout inside existing Explore map mode; real filtered pin count, selected event category/title and accessible Details/Save controls. Existing provider, coordinates, marker filter, list navigation, attribution and callbacks retained. Details cover made more compact; shared typography and spacing; local one-second time refresh and tap-time active-only chat gate so expired event chat is not advertised while staying on screen. Existing server authorization still required; live status changes and already-open chat/cache require separate acceptance. Updated relevant legacy visual assertions and added map ordering/time guards. No packages, backend deployment, database migration or physical-device verification. Full suite/typecheck and map behavior on actual phone pending.

## v308 — stale group entry guards (draft)
Recheck the existing v300 local chat-window rule at the moment of navigation from Chats, My Events, Organize, People, and the unread group banner (after its optional fetch). Returning from Details no longer attempts a known-expired chat and instead falls back to ordinary navigation. People membership must match the selected event. Updated two stale v96 source assertions for v307 and added focused boundary/wiring regression cases. No policy change from this branch's v300 candidate, SQL execution, main merge, or deployment. Source replacement preconditions verified; Node suite, strict TypeScript, server alignment, already-open chat expiry/cache and native acceptance still pending. No QR until the integrated milestone.
