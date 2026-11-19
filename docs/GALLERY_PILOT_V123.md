# ActivityMap Chat v123 — supervised iPhone gallery pilot

**Branch:** `feat/mobile-organizer-workflow-20261116` · **Status:** code prepared for testing, **not verified on an iPhone**.

## Why a pilot?

Photo/video uploads were paused after earlier iOS failures, leaving the normal native picker unavailable. Expo SDK 58 documents uploading a native `File` with `expo/fetch`, so v123 keeps the existing raw upload transport and FastAPI endpoint rather than adding packages or bypassing privacy rules.

References: [Expo SDK 58 FileSystem](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/), [Expo SDK 58 ImagePicker](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/).

This is **opt-in testing**. The default `MEDIA_UPLOADS_PAUSED = true` remains in force. The new **Try gallery upload · beta** button is visible only in the open attachment tray of an authorized writable group conversation with a working upload callback. The user sees an explicit confirmation **before** the native picker. Choosing a photo/video after confirming sends it to the group; there are no hidden or background uploads.

## Engineering changes

- **Synchronous flight guard:** prevent repeated taps from opening two pickers or posting two uploads. Busy state covers the entire picker + network transfer, not just after the file was selected.
- **Account/activity scope:** if the token or activity changes while the native picker is open, abort sending. An old upload completion never shows a success message in a new account.
- **Preflight:** supported local photo/video, group settings and size checks before transferring. Photo limit **40,000,000 bytes**, video **15,000,000 bytes**, matching the current FastAPI raw route. Native `File.size` is checked independently; picker metadata is only a hint.
- **MIME correction:** exported URI takes priority over the original filename; if URI has no extension, use the picker MIME before the original name. Avoid falsely labeling an unknown video as MOV. Preserve HEIC/HEIF conversion for unsupported iPhone photo formats.
- **Verified response:** accept only an actual server-confirmed UUID plus matching media kind and a visible/pending status. Do not silently resend ambiguous network failures; users must review the group history first.
- **No auth changes:** raw media continues through the existing JWT-authenticated `/api/v1/activities/{id}/media/raw` endpoint, private storage bucket, RLS and group moderation. No new SQL, server routes or packages.
- **Honest UI:** normal gallery action remains disabled while paused; beta entry is distinctly labeled and an optional user action.

## Test on a physical iPhone (test accounts and test groups only)

1. Open an event's writable group conversation from My Events and select **+**.
2. Verify there is a note explaining that gallery is normally paused and the new **Try gallery upload · beta** button.
3. Tap it and read the prompt. Choose **Cancel** once — the picker should not open and no message should appear.
4. Tap it again; choose **Choose file** and select a **small, non-private JPEG**. Check that **exactly one** new photo message appears in both the sending account and a second authorized account, or that the server's media review marks it pending.
5. Test a PNG; then HEIC/HEIF converted from Photos if available. A 40 MB+ photo should be declined before transfer.
6. Try a short MP4 or MOV with known MIME below 15 MB. An oversized video must be rejected before transfer.
7. Repeatedly tap beta/picker while busy: only one picker and one request should result.
8. Begin choosing media in account A, switch accounts or events before confirming if the device UI permits it; no upload from A should appear in B's conversation.
9. Disconnect network during a test upload. A timeout or ambiguous status must show **check chat before retrying**, never silently create a second message.
10. Verify a participant without permission to post photos/videos is denied by group settings and backend. Read-only chats must not offer sending.
11. Record **PASS / FAIL / BLOCKED** for each test, along with the device/Expo Go version and safe, non-secret error text. Do not include tokens, private media, file paths, or personal account data in logs.

If the first test fails: **do not repeatedly press Try**. Share the error message after removing sensitive details. We can then fix the specific device/native/storage failure without relaxing backend security.

## Windows acceptance

From repository root:

```bat
cd /d C:\path\to\ActivityMap-demo
git pull --ff-only origin feat/mobile-organizer-workflow-20261116
cd mobile
npm run typecheck
node --experimental-strip-types --test tests/galleryPilot123.test.mjs tests/galleryMedia.test.mjs tests/nativeMediaUpload.test.mjs tests/groupMediaUI.test.mjs tests/chatSurface122.test.mjs tests/messageMutationsUI.test.mjs
npm test
cd ..
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
```

The previous v122 Windows log showed **1867 passed / 1 failed**, caused by an outdated static gallery assertion. v122.1 replaced that assertion, but a full `npm test` after v122.1 or v123 is **not yet verified**. GitHub Actions runner failures remain a separate infrastructure blocker.

**Definition of done:** mobile typecheck and full tests pass, the small JPEG upload is confirmed by *another authorized account*, permission-denied and timeout scenarios behave honestly, and no unapproved private media are accidentally sent. Only after that should the default gallery pause be considered for removal.

## Known limitations

- Image/video attachments are **not** an OS photo library gallery, live video player or broadcast channel like Telegram.
- Picker assets may differ across devices and iCloud Photos; files not available offline can fail to materialize. The client reports an error and never retries automatically.
- Our server currently buffers request bodies subject to its safety caps; the pilot will not bypass those caps or attempt large video uploads.
- No voice-note recording, new OS permission, background queue or remote push notification is included in v123.
