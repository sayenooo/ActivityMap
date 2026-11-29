# ActivityMap Night Edition v339 — release candidate record

Date: 29 November 2026. Status: **demo candidate; remaining acceptance gates open**.

## Version alignment

| Layer | Recorded version |
| --- | --- |
| Mobile source accepted in local testing | `83df5c804bea6d0dd82b3eed407d453ce60c43b5` |
| Prior Night Edition source | `d6eea9d7bc6fb57b3ad7668cab16dd9b02ca3bb2` |
| Proposal-aligned backend staging deployment and pre-redesign test baseline | `95c4480e128c95bc80dce9d34eea30dc73e1d5b7` |
| Mobile integration | PR #60, target PR #59 feature branch |
| API origin | https://activitymap-api-staging.onrender.com |

This record reports team-provided Windows terminal output, earlier staging inspection and team-reported Expo Go acceptance. It does not embed private logs, account credentials, IDs, tokens or production data. Documentation-only commits after the tested source are not new test runs.

## Recorded results

| Gate | Evidence | Result |
| --- | --- | --- |
| Night Edition syntax and dependency reproducibility (64ae7d2) | 352/352 syntax checks; lockfile READY; npm ci completed | PASS at earlier snapshot |
| Navigation smoke (64ae7d2) | 5/5 | PASS at earlier snapshot |
| Night Edition regression (d6eea9d) | 4,672 passed; 0 failed; 0 skipped | PASS |
| Final UI polish (83df5c8) | tsc --noEmit completed; 4,675 passed; 0 failed; 0 skipped; 38,615.1152 ms | PASS |
| iPhone interface | Team provided five-tab screenshots and reported final polish satisfactory | User-confirmed UI, not exhaustive feature verification |
| Earlier offline acceptance (95c4480) | OFFLINE_GATES_PASS, nine gates; isolated fixtures and backend/mobile regression | PASS at baseline |
| Earlier restored-lab HTTP tests (95c4480) | 7/7 scenarios including group and private messaging, membership, media byte transfer, access revocation | PASS in restored lab; playback not established |
| Cloud smoke | Earlier /health and /ready responses, activities HTTP 200, authenticated reads, event creation and group message POST 201 recorded | Limited live smoke |
| GitHub Actions | Failed jobs with missing runner steps/logs; precise cause not established | BLOCKED |

The final UI polish changes were mobile-only. No claim of newly executing backend/database suites at 83df5c8. Prior iOS/Android exports were on an earlier source snapshot and are not native builds.

## Demo sequence

1. Open the pinned mobile source through Expo Go with the HTTPS staging origin. Sign in with an authorized test account.
2. Explore: show real activity results, switch map/list, open an event.
3. My Events: show membership, calendar, an eligible chat shortcut.
4. Chats: show existing group and direct inbox; use test-only conversations.
5. Organize: create a future test event, select location/time and show management.
6. Profile: show account settings, friend controls and card status without exposing secrets.

Use disposable demo events and agreed test accounts. Do not send unsolicited invitations or test destructive actions on real user data. Cancel disposable events when finished.

## Open acceptance gates

- Two-account live tests: join/leave before start, capacity, ownership, membership isolation; group send/reply/edit/delete/react/pin, friend acceptance, DM, block/unblock; expiry and cancellation while open.
- Real iPhone attachment selection, upload, display and video playback; permissions and network errors.
- Username login staging configuration and verification; do not assume availability from the client form.
- Hardware: actual firmware compile/flash, valid/duplicate/revoked/nonmember scans, assignment reuse, TLS/network failures, manual fallback and measured latency. See [hardware acceptance](../hardware/README.md).
- Native build/store and remote push are separate, unaccepted scope.
- Final proposal/SRS/UML/ERD/WBS reconciliation and presentation.
- Explicit review before merging PR #60/#59 or tagging a final release. No automatic deploy or migration.

## Rollback

Use the exact accepted mobile SHA above for the demo. Preserve the earlier validated baseline branch and staging service. No destructive reset, new migration or service reconfiguration is needed for this documentation update.

## Historical context

[Proposal compliance implementation notes](PROPOSAL_COMPLIANCE_V300.md) and [offline acceptance history](ACCEPTANCE_V320.md) are chronological records, not current deployment instructions. The active-only group chat lifecycle in the candidate supersedes the historical 20-hour rule.
