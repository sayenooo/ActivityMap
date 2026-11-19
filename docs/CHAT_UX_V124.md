# ActivityMap Chat UX v124 — private fullscreen group photos

**2026-11-19 · Branch:** `feat/mobile-organizer-workflow-20261116` · **Status:** implemented in mobile source; full Windows and physical iPhone acceptance pending.

## Goal

Make group chat photos comfortable to inspect without leaving ActivityMap. This is a **private photo viewer**, not a public image library, remote media search or a new chat-access mechanism. The existing Telegram reference informs the interaction (tap image, dark full-screen viewer, simple navigation); ActivityMap keeps its original design and membership model.

## Implemented

- Tap a **server-visible photo** bubble: the existing message tap opens a native fullscreen React Native `Modal` with a dark backdrop, group title, photo counter, and **Close** button. Hardware/system Back is supported.
- The original image is loaded with `resizeMode="contain"` (not cropped). A loading indicator and an error message make remote failures visible.
- **Previous** and **Next** step between actual visible photos in the currently loaded message window, with appropriately disabled boundary controls. No UI claim that older pages or unknown photos were fetched.
- Only photo media marked `visible` by the authenticated server, with a valid message UUID and no deletion marker, appears in the gallery. Pending/removed/video/local-outbox items are excluded. Duplicate IDs do not create duplicate images.
- The modal's image calls the **existing private endpoint** using the active group ID and an authorization **request header**. The token is **never appended to an image URL** and no public storage URL is created. No new API, RLS, bucket, dependencies or network prefetch.
- If the user switches accounts, activity or JWT, the modal becomes unavailable immediately and its state is cleared. Changes in loaded message history that remove/hide the selected photo also close the modal.
- Existing message long-press menu, replies, reactions, text editing, and v123 manual iOS upload pilot remain intact.

## What is not implemented yet

- **Inline video playback:** video still opens through the existing authenticated `/video-link` and an external viewer. In-app video playback needs a verified native video module (e.g., `expo-video`) and a correctly regenerated Expo 58 lockfile; neither should be enabled by editing the lockfile manually.
- Download/share-to-gallery, pinch-to-zoom, media albums beyond the loaded 100 messages, thumbnail fetching in the background, and new device permissions.
- Saving media copies to public buckets or publishing bearer tokens.

## Windows verification

From the repository root on the developer Windows checkout:

```bat
cd /d C:\path\to\ActivityMap-demo
git pull --ff-only origin feat/mobile-organizer-workflow-20261116
cd mobile
npm run typecheck
node --experimental-strip-types --test tests/groupPhotoViewer124.test.mjs tests/galleryPilot123.test.mjs tests/galleryMedia.test.mjs tests/groupMediaUI.test.mjs tests/chatSurface122.test.mjs
npm test
cd ..
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
```

**Latest previous user-supplied result:** v123 had 1889 PASS / 2 FAIL, both outdated static assertions; their fix was pushed in v123.1, but a new full run confirming zero errors has not yet been provided. The new v124 tests are additive and need to run on Windows before claiming a passing total. CI runner allocation is a separate unresolved infrastructure issue.

## iPhone acceptance

| Check | Scenario | Expected |
|---|---|---|
| M01 | Open a writable test group with an approved photo | Tapping its image opens the full-screen viewer |
| M02 | Tap Close and press native Back | Both exit viewer and return to the same chat/draft |
| M03 | Share two or three approved test photos | Previous/Next and counter follow loaded server order |
| M04 | First and last image | Previous/Next disabled at the appropriate boundary |
| M05 | Photo pending moderation (group with review enabled) | Hidden from the fullscreen gallery; no accidental access grant |
| M06 | Remove/delete a photo while viewing from another account | Photo viewer stops showing that image when refreshed state changes |
| M07 | Switch between two test accounts | No previous user's full-screen media appears in the new account |
| M08 | Disable network, then tap a photo | Visible loading/failure state, no fabricated success |
| M09 | Open a video bubble | Existing authorized external video viewer path still works |
| M10 | Send a text reply / long press a photo | Existing chat actions work, no duplicate send |

Never use private personal photos, tokens or real customers' content in demonstration materials. Backend authorization and RLS remain the authority; these tests do not certify the media storage policies or production readiness.

## Next: in-app video playback (separate increment)

Confirm an SDK 58-compatible native video library and generated `package-lock.json`, create an authenticated short-lived video-link player, cancel playback on account/activity changes, and test a MOV/MP4 on the actual iPhone. Avoid caching signed URLs, making them public or adding features that rely on unverified native modules.
