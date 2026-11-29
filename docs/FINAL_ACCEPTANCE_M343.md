# M343 — final acceptance gate record

Date: 29 November 2026. Status: **infrastructure preflight PASS; complete acceptance OPEN**.

## Verified read-only in this review

- Mobile source `83df5c804bea6d0dd82b3eed407d453ce60c43b5`: recorded 4,675/4,675 and TypeScript PASS; team-confirmed iPhone appearance. Comparison with the current documentation head `e57585259e38a6b5960d590a93bbec974deaf8cc` shows only README/docs differences.
- Render deployment status: LIVE at `95c4480e128c95bc80dce9d34eea30dc73e1d5b7`, automatic deploy disabled. No new deployment triggered.
- Supabase: seven migration entries; 19 public tables, zero with RLS disabled; both ActivityMap media/avatar buckets private; private attendance-audit table present. Source-definition substring checks found the start-time join guard and ACTIVE/end-time chat guard. These are metadata checks, not an exhaustive authorization audit.
- Render app-log sample beginning 07:27 UTC: 66 log entries returned; 61 matched API success lines; no matching non-2xx API lines in this sample. Logs show login 200, refresh 200, discovery 200 and authenticated reads. This is not a complete service history.

| Endpoint category | Observed success count |
|---|---:|
| Login / refresh | 2 |
| Public activities | 3 |
| Own activities / organized | 26 |
| Own identity / social profile / favorites | 6 |
| Friends / blocks | 12 |
| DM inbox / chat notifications | 12 |

- Username lookup private configuration is empty. Treat username sign-in as not yet enabled; use authorized email sign-in for the demo. Do not set a weak or client-visible lookup secret.

No data, settings, database schema or running service were modified. No private account data or credentials are included here.

## Remaining supervised device tests

Use agreed test-only accounts A (organizer) and B (participant); optionally C for outsider/physical station tests. Do not disclose credentials in GitHub or recordings. Use a disposable future activity, with capacity and registration enabled. Record each actual result rather than marking the checklist in advance.

| ID | Scenario | Required result | Status |
|---|---|---|---|
| AT-01 | A publishes; B discovers and opens the activity | Same title, venue and schedule | Pending live two-account |
| AT-02 | B joins; duplicate/capacity negative tests in isolated test environment | One valid membership; unauthorized/invalid requests denied | Pending |
| AT-03 | A and B exchange group text, reply and reaction | Real messages visible to eligible members only | Pending |
| AT-04 | Eligible test friends accept and exchange a DM; block/unblock | Block revokes access; re-friending is deliberate | Pending |
| AT-05 | B leaves before start; A cancels test event | Membership revoked; group chat inaccessible immediately after cancellation | Pending |
| AT-06 | Attach a non-private test JPEG and video | Authorized device upload/display and video playback; outsiders denied | Pending |
| AT-07 | Switch accounts and resume after background | No stale private content from previous account | Pending |
| AT-08 | Physical ESP32/RC522 station | Compile/flash, enrollment, valid and rejected scans, reuse, manual fallback, measured latency | Pending hardware |

Earlier restored-lab HTTP tests are supporting evidence, not substitutes for these physical/live checks. See [hardware checklist](../hardware/README.md), [release record](RELEASE_CANDIDATE_V339.md) and [requirements](REQUIREMENTS.md).

## Release decision

Keep the candidate as an Expo Go demo. Do not declare complete proposal acceptance, merge or publish a final release until the outstanding course-critical gates are resolved or explicitly recorded as limitations. GitHub Actions remains blocked independently of the successful local regression.
