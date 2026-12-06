- 2026-12-07 — ActivityMap stations: one event per station (a new assignment moves the station), station owner via `stations.managed_by`, organizer Participants tab for scans to review (not registered and unknown cards, link and register), reviewed migration `20261207_station_single_event_participants.sql` to apply after the 3 December migrations; documentation updated, firmware unchanged.
- 2026-11-17 — Explore 18.0: account-synced Favorite Activities with ⭐ save/unsave in Activity Details, Explore Favorites filter in Map/List, strict active-visibility checks, stale cleanup, account isolation and regression tests.
- 2026-11-17 — DM 17.0: persistent emoji reactions with safe own selection and counts, account-authorized SQL toggle, no direct table grants, client action and regression tests.
- 2026-11-17 — DM 16.0: true same-thread message replies with swipe, quote preview, cancel and preserved draft; authenticated friend-scoped RPC and source UUID verification.
- 2026-11-17 — Chats 15.0: per-chat Mute/Unmute of foreground in-app banners, validated per-account preferences, badge-preserving filtering, visible muted indicator, regression tests; no OS push notification changes.
- 2026-11-17 — Chats 14.0: per-account local Archive/Unarchive for group and friend chats, Archived folder, durable SecureStore preferences, no deletion or muting, account-safe validation and tests.
- 2026-11-17 — Chat 13.0: cloud-synced private Saved Messages, authorized text snapshots from groups and DMs, searchable Saved panel, copy/remove, strict owner isolation and 200-item guard.
- 2026-11-17 — Chat 12.0: copy and explicit one-at-a-time text forwarding between active group and existing friend conversations, authenticated recipient checks, Expo clipboard and regression tests; no changes to deferred media uploads.
- 2026-11-17 — Chat 11.0: owner-only edit within 48h and soft delete for group/DM text, client long-press menus, edit markers, tombstones and unchanged photo/video uploader.
- 2026-11-17 — Reliable iPhone gallery upload: raw authenticated Expo File body (no multipart), 3 MB image cap removed, 40 MB infrastructure bound, preserved photo detail and dedicated endpoint tests.
- 2026-11-17 — iPhone gallery usability: automatic HEIC/HEIF to JPEG conversion, adaptive photo compression, compatible asset picker, MOV/MP4 detection with missing MIME and medium-quality video export; native dependency guard and tests.
- 2026-11-17 — Fix Expo SDK 58 iOS group photo/video uploads: native Blob-backed expo-file-system File + expo/fetch multipart, startup dependency alignment and regression tests for the unsupported FormDataPart error.
- 2026-11-17 — Group Chat 10.0: fix friend re-request after block/unblock; group message pins; organizer settings with optional media review; JWT private photo/video uploads (JPEG and MP4/MOV), approval/removal, 40/day upload guard and dedicated security/regression tests.
- 2026-11-17 — Mobile Chats 9.0 follow-up: encrypted account/conversation-scoped autosaved private and group message drafts; confirmed sends clear stored text; serial writes and regression tests.
- 2026-11-17 — Mobile Chats 9.0: unified private/group inbox, All/Unread/Groups/Private folders, one on-device search, per-account SecureStore chat pins, single refresh, direct chat routes unchanged, 7 new regression tests.
# Social 8.0 — private member reports (17 November 2026)

- Authenticated group members can report harassment, spam, unsafe behavior or other concerns from a verified activity member profile.
- A database RPC validates group access and the reported participant, deduplicates reports and enforces a per-user quota.
- Reporting does not change group chat, friendship, blocks or DMs. No member receives identifying information about who reported them.
- This only collects reports; there is no automatic moderation or operated review queue. Deploy the API and apply the reviewed SQL on staging before testing the button. See [reporting setup](SOCIAL_REPORTING.md).

# Repository cleanup — 15 October 2026

The revised proposal is the baseline for current work.

- Promoted the React Native/FastAPI/Supabase prototype into the main `mobile/` and `backend/` directories.
- Removed the legacy Flutter/SQLAlchemy/Alembic implementation and its obsolete CI/setup instructions from the active tree.
- Removed the redundant `official-stack/` wrapper and duplicated proposal-alignment/runbook material.
- Consolidated long overlapping SRS, design, ERD, UML, schedule, WBS and SDLC documents into requirements, architecture, UI, plan and verification guides. Preserved the historical COCOMO calculation with its uncertainty stated.
- Added the current proposal PDF once under `docs/proposal/`.
- Aligned code with reusable station assignment, RFID-only scans, private attendance, preserved arrival history and current chat rules.
- Added an installable Expo project, API/database tests and a single CI workflow with three jobs.
- Removed premature “final”/“completed” claims. See [status](STATUS.md) for actual evidence and remaining work.

## Earlier work

The pre-cleanup commit is [`569e2acb9b1d1335a19b8f6a9da4bfc8c6c77024`](https://github.com/sayenooo/ActivityMap/tree/569e2acb9b1d1335a19b8f6a9da4bfc8c6c77024). Git history retains the older code and course documents. No history rewriting is required to recover them:

```sh
git show 569e2acb9b1d1335a19b8f6a9da4bfc8c6c77024:docs/project-plan/WBS.md
```

No completed pull-request discussion or existing commit was deleted.
