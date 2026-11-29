# Night Edition — category UX acceptance (v341)

This branch extends Night Edition v340 (PR #60), not the earlier main baseline.
PR #62 is a draft until verification succeeds. PR #61 must not replace the
Night Edition code. The 11 preset categories and dark theme are retained.

## Recorded evidence

At source commit 86a8cdff0728b2a45b57a6f8044463cbaa418c89, 55 targeted
checks passed in an isolated JavaScript evaluator using fetched repository
sources and explicitly stripped TypeScript annotations. These include
category discovery/counts, visual contracts, organizer wizard, and Night
Edition contracts. Two TypeScript parser checks were not executed.
Hosted CI returned failure with zero job steps. Neither result is a full
Node/TypeScript, Metro, live API or iPhone acceptance verdict.

## Windows local verification (new checkout)

Prerequisites: Git, Node.js 22, compatible Expo Go, network access.
Run in PowerShell from the directory where the new clone should be created.
Use a new folder; do not reset or overwrite the tested Night Edition copy.

```powershell
git clone --branch feat/night-category-ux https://github.com/sayenooo/ActivityMap.git ActivityMap-Night-Categories
if ($LASTEXITCODE -ne 0) { throw 'Clone failed' }
Set-Location ActivityMap-Night-Categories
git rev-parse --short HEAD
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify_windows.ps1 -MobileOnly -CheckExpoBundle
if ($LASTEXITCODE -ne 0) { throw 'Verification failed; do not launch Expo' }
```

This runs the mobile test syntax gate, dependency installation, TypeScript,
full mobile tests, Expo dependency validation and an Android Metro export.
Record the exact checkout and test totals. Do not infer iOS-native acceptance
from the Android export.

## Expo Go

Only after the local gate passes, use the existing authorized demo API or
configure a separately provisioned isolated HTTPS test API. The shared
staging example is suitable for browsing with authorized access; do not
seed synthetic events into it. The legacy Windows launcher does not allow
this new branch; use the direct Expo command below.

```powershell
Set-Location mobile
$env:EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL = "https://activitymap-api-staging.onrender.com"
npx expo start --clear --port 8101 --tunnel
```

## iPhone checklist

- All Activities shows all 11 presets, even when no events match.
- Select a category, verify actual count and list, clear selection.
- Map: same filter, correct marker color, viewport fit; no stale pin.
- Empty category: truthful empty state and Clear filters.
- Organize: compact category selector, standard and custom category, back
  and forward between wizard steps; restore a draft and edit an existing
  activity without losing its category.
- With separate authorized test accounts and an isolated test backend,
  publish an event and join from the second account; confirm server state.
- Check existing Chats, Calendar and Profile without changing real data.

No demo events are published by this document. Do not merge or claim release
acceptance until the relevant gates pass.
