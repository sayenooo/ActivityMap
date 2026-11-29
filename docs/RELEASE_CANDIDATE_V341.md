# ActivityMap Night Edition v341 — demo release candidate

29 November 2026 · [PR #62](https://github.com/sayenooo/ActivityMap/pull/62)

## Candidate identity

- Source/test baseline: [ba3d7b7](https://github.com/sayenooo/ActivityMap/commit/ba3d7b786f4b8d842818749414652660cdcfd780).
- Current candidate branch: `feat/night-category-ux`.
- Parent: Night Edition v340, PR #60; proposal-aligned integration: PR #59.
- Earlier v339 fallback: [83df5c8](RELEASE_CANDIDATE_V339.md).
- PR #61 is an older-main category prototype, not the current demo path.

## Evidence

| Gate | Result | Scope |
|---|---|---|
| Test-file syntax | 355/355 PASS | Initial v341 Windows run |
| Committed lockfile and npm ci | READY / PASS | Initial Windows run |
| TypeScript | PASS | Windows before dependency update |
| Full unit regression | 4,683/4,683 PASS, 0 failed/skipped | Corrected Windows run, 38.297 s, before Expo update |
| Expo compatibility | Dependencies updated interactively | expo ~58.1.0; expo-file-system ~58.0.15 requested by Expo |
| Android Metro export | PASS; 929 modules, two output files | After dependency update; not a native APK |
| iPhone Expo Go | Launch user-confirmed ("working") | Not exhaustive functional acceptance |
| Hosted GitHub Actions | BLOCKED | Prior runs failed with zero executed job steps |
| npm audit | 3 moderate findings reported | Not resolved; no forced upgrade |
| Post-update TypeScript / full tests | Pending evidence | Local changed manifest/lock not yet confirmed in Git |
| Live two-account and physical RFID acceptance | Pending | No new acceptance claim |

These are user-supplied Windows test results, not independent hosted runs.
The exact HEAD was not printed alongside the last log; ba3d7b7 is the
source baseline provided before that run. Do not claim the post-update
dependency tree is identical to the committed lockfile. Record
`git status --short`, `git rev-parse HEAD` and dependency versions,
review the package diff, and rerun typecheck/tests before release tagging.
Do not use npm audit fix --force.

## Scope

Eleven presets (Sports, Study, Social, Arts, Outdoors, Technology, Music,
Food & Drink, Gaming, Volunteering, Career), actual category counts, exact
filter matching, category-colored map pins, one-shot category viewport fit,
compact category picker and custom categories. Existing Night Edition tabs,
calendar, authorized chat, organizer and profile workflows are preserved.

## Remaining gates

Confirm all category interactions on iPhone; reproduce dependency alignment
and tests; inspect audit findings; complete authorized two-account live
walkthrough and actual RFID acceptance. Native distribution is outside the
accepted demo scope. Do not merge or deploy database changes just to prepare
the defense.

See [defense demo](DEFENSE_DEMO_V341.md), [acceptance runbook](NIGHT_CATEGORY_ACCEPTANCE_V341.md)
and [documentation index](README.md).
