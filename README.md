# ActivityMap

**Discover activities. Join people. Make plans together.**

ActivityMap is a mobile-first social discovery app for nearby activities. It combines an OpenStreetMap-powered map, event registration, a personal calendar, group and direct messaging, and organizer tools.

> **Status — 22 November 2026:** Advanced **Expo demo / pre-release prototype**, **not** an app-store release. The merged `main` branch contains Chats UX improvements through **v173** and lockfile recovery guidance through **v174**; full current Windows/mobile acceptance remains pending. Committed Expo SDK 58 manifest vs SDK 57 lockfile mismatch still blocks reproducible mobile CI. See the [release-readiness checklist](docs/DEMO_FINAL_V120.md).

## Product journey

**Explore → View details → Join → Chat → Attend → Keep in touch.**

| Area | Implemented in the feature branch |
|---|---|
| Explore and Map | OpenStreetMap markers, list/map navigation, search, filters, favorites, event details and directions |
| Activities | Create/edit/cancel, location pin, calendar date/time picker, capacity, 14-day publication limit and draft autosave |
| My Events and Calendar | Today, upcoming/history, next-up cards, date agenda, conflict detection and chat shortcuts |
| Group messaging | Membership-gated chat, replies, reactions, message edit/delete, photo/video upload, pinned messages, unread counts, search and 20-hour closure |
| Social and DMs | Email/username login, profiles, friend requests, private messages, blocking, saved messages and chat folders |
| Organizer | Dashboard, roster and check-in, manual attendance, moderator roles, member removal and rejoin controls |
| Hardware pilot | ESP32 + RC522 RFID station code; **physical board/end-to-end acceptance is not yet confirmed** |

**v121–v124 messenger UX:** compact chat headers, account/activity initials, truthful pinned-message previews even when an older pin is outside the loaded history, an accessible attachment drawer with clear close controls and honest iPhone upload availability, and local-day separators in direct messages. [Chat UX v121](docs/CHAT_UX_V121.md) · [v122 reliability and acceptance](docs/CHAT_UX_V122.md) · [v123 gallery pilot](docs/GALLERY_PILOT_V123.md) · [v124 private photo viewer](docs/CHAT_UX_V124.md). These are ActivityMap visual conventions inspired by familiar messengers, not a copy of Telegram branding or wallpaper.

**Private viewer v124:** tapping an approved group photo opens a fullscreen in-app preview, with Previous/Next limited to the loaded, server-visible photo history. Photos use the existing authenticated media endpoint and keep the JWT in a request header, never in a URL. **Video still opens externally through the authenticated video-link route**; in-app video playback is not yet implemented or validated on iPhone.

**Gallery pilot v123:** the normal iPhone photo/video action remains paused. The attachment tray offers a clearly labeled, **manual beta test** with an explicit confirmation before choosing a file. It is for authorized test chats and should first be tested with a small non-private photo. There are no automatic retries after ambiguous results. Server photo and video size limits (40 MB / 15 MB) are now checked in the mobile path too. This is **not** confirmation that gallery uploads work on the physical device.

The **group chat window** is based on verified event state: normally until **20 hours after event end**, or, for cancelled events, until **20 hours after cancellation** (read-only). Authenticated backend and PostgreSQL RLS decide actual access; a client-side shortcut does not grant membership.

**Not confirmed as released:** OS push notifications with the app closed, physical-device end-to-end acceptance, store builds, or a fully finished 1Fit-inspired visual redesign. Messages use foreground polling, not WebSockets.

## Architecture

| Layer | Technology |
|---|---|
| Mobile | React Native, TypeScript, **Expo SDK 58** |
| Maps | OpenStreetMap / react-native-maps |
| API | FastAPI / Python |
| Authentication/database | Supabase Auth, JWT-scoped PostgreSQL, RLS |
| Storage | Supabase Storage; secure device session storage |
| Deployment | Render staging |
| Quality | pytest, Node.js test runner, TypeScript, GitHub Actions |

See [mobile](mobile/README.md), [backend](backend/README.md), [database](database/README.md), [hardware](hardware/README.md) and [documentation](docs/README.md).

## Quick start — Windows + iPhone Expo Go

1. Install **Node.js 22**, Git for Windows, and SDK 58-compatible Expo Go. Verify with `node -v` and `npm -v`.
2. Use the latest merged [main branch](https://github.com/sayenooo/ActivityMap/tree/main). The original `feat/mobile-organizer-workflow-20261116` branch remains launchable for **legacy demos**, but may lack newer Chats changes. Preserve local edits when switching branches. Use an HTTPS staging API origin in `mobile/.env` (see `mobile/.env.example`).
3. From the **repository root**, run:

    ```powershell
    git status --short
    git switch main
    git pull --ff-only origin main
    node scripts\repair_mobile_lockfile_v174.cjs
    powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
    ```

   The launcher accepts `main` (preferred) or the explicitly named legacy organizer branch; it rejects other/detached branches and verifies actual source markers before showing Expo QR. It checks SDK compatibility and app configuration, runs typecheck and mobile tests, then launches Expo. If `git switch main` refuses because of local edits, **do not force, reset, or delete them**. If Node is not found, repair Node.js 22 / PATH.

**Repository dependency reproducibility blocker:** `mobile/package.json` targets Expo 58, but the **committed** `mobile/package-lock.json` still references Expo 57. The Windows launcher may repair this **locally**; it does **not** update GitHub automatically. Recreate and commit the lockfile before claiming reproducible CI:

```powershell
cd mobile
npm install --no-audit --no-fund
npx expo install --fix --npm
npm ci --no-audit --no-fund
npm run typecheck
npm test
cd ..
node scripts\verify_mobile_lockfile_v120.cjs --strict
git status --short
```

Commit the **npm-generated** lockfile and never manually change its version numbers. The v120 verifier is offline and read-only. The last Windows checkout reported READY, but the committed GitHub lockfile still needs to be pushed.

## Verification status

- **Backend:** last confirmed Render Docker build: **203 pytest tests passed** on v117; staging backend commit `151945a` is LIVE and contains v107 moderator routes.
- **Supabase:** v107 moderation migration applied, project healthy. Authenticated multi-account role testing remains.
- **Mobile:** latest full Windows log before v121 showed **1834/1834 passed** and local v120 lockfile audit READY. The latest supplied Windows log for v123 showed **1889/1891 passed**, with two obsolete media assertions that were corrected in v123.1 (`e4bff82`). A full zero-failure run after v123.1 and the additional v124 tests is **not yet confirmed**. Gallery upload still needs a supervised physical iPhone check.
- **CI:** Recent GitHub Actions jobs report failures with unavailable steps/logs (some historical checks showed `runner_id=0`); the cause of every job failure is not confirmed. Independently, the committed mobile lockfile is verified to be out of sync with SDK 58 and must be regenerated with npm.
- **Device acceptance:** iPhone and two-account chat/role tests still need a recorded walkthrough. See [final runbook](docs/DEMO_FINAL_V120.md).

**Current integration happens on `main`** (v131–v174 merged). The original organizer feature branch and [legacy Draft PR #2](https://github.com/sayenooo/ActivityMap/pull/2) are retained for older demo work; they are not the latest integration target.

## Core rules

- Event end follows start; there is no limit on the chosen dates.
- Join/leave honors registration, capacity and organizer ownership.
- Chats honor server-authorized membership and the event-specific 20-hour cutoff.
- Check-in uses the configured window; an RFID tap does not prove ongoing attendance.
- Private direct messages require accepted friendship; blocking revokes DM access.
- Private operations use authenticated APIs and RLS, not trusted client-side flags.

## Origins and hardware

ActivityMap originated as a Software Engineering campus project. The ESP32/RC522 physical station is a **separate acceptance requirement** from the mobile app demo. See the [original proposal](docs/proposal/ActivityMap_Project_Proposal.pdf), [hardware notes](hardware/README.md) and [project status](docs/STATUS.md).

*Keep ahead with your ActivityMap.*
