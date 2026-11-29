# ActivityMap Night Edition v339 — draft release notes

**Status:** demo release candidate, not a published release. Prepared 29 November 2026.

## Highlights

- Consistent dark design across Explore, My Events, Chats, Organize and Profile.
- Compact category shelf, unified navigation accents and streamlined organizer/profile surfaces.
- Proposal-aligned participation and chat lifecycle: Join/Leave before start; group chat ends at scheduled end or terminal state.
- Membership-controlled group messaging, friendship-controlled direct messaging, moderation and attendance workflows.

## Reproducibility

- Accepted mobile snapshot: `83df5c804bea6d0dd82b3eed407d453ce60c43b5`.
- Recorded staging backend: `95c4480e128c95bc80dce9d34eea30dc73e1d5b7`.
- Node.js 22, committed npm lockfile, Expo SDK 58-compatible Expo Go.
- Local TypeScript PASS; 4,675/4,675 mobile tests passed, zero failed or skipped.
- iPhone five-tab UI and final polish confirmed by the user.
- Earlier restored-lab HTTP tests and staging read-only inspection support the candidate; see [test report](RELEASE_CANDIDATE_V339.md) and [M343](FINAL_ACCEPTANCE_M343.md).

## Known limits and release gates

Comprehensive live multi-account acceptance, device media playback, username login configuration and physical RFID validation are open. No native store release or closed-app push delivery is claimed. GitHub Actions has not passed; local test evidence is separate.

PR #60 targets the proposal-aligned PR #59 branch. Review and resolve the course-critical acceptance gates, or explicitly agree on documented demo limitations, before merging. A merge or tag does not certify hardware or runtime behavior. Keep Render automatic deploy disabled until a separate deployment review. Do not rerun the baseline SQL against staging.

## Demo and rollback

Follow [the current defense runbook](DEFENSE_DEMO_V339.md). If a later change breaks the demo, launch the accepted mobile SHA in a separate checkout, using the recorded staging API. Do not reset shared branches or restore the database simply to roll back a mobile design. No production secrets or real private messages belong in a demonstration.
