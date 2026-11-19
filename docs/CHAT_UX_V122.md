# ActivityMap Chat UX v122 — honest pin navigation and attachment drawer

**2026-11-19 · Reference:** Telegram screenshot supplied by the product owner. We adapt its clarity, not the Telegram identity, branding or backend semantics.

## User problem and result

1. **Old pinned messages:** the server can indicate that a message is pinned even after that row falls outside the last 100 loaded chat messages. Earlier UI dropped the pinned strip altogether. v122 renders the server-backed pinned state with the explicit text **“Older pinned message · Not in recent history”**. Jump is disabled if the actual row is not loaded; no invented fetch or fake scroll. Administrators still have a **separate accessible Unpin button**, subject to existing backend permissions.
2. **Compact + attachments:** opening the attachment menu dismisses the on-screen keyboard, presents only available sticker/GIF/gallery options, and offers **Close**. Choosing Stickers or GIF opens a focused panel, itself dismissible via Close, instead of leaving two crowded panels stacked. Focusing the group message input hides any open media panels. A successful media send closes the menu; a failed send does not pretend success.
3. **Paused gallery:** native iOS photo/video uploads were already temporarily disabled after real device failures (`MEDIA_UPLOADS_PAUSED=true`). v122 never presents the button as functional while paused. When the menu is open, it displays the truthful noninteractive note **“Photo and video upload is temporarily unavailable on iPhone.”** The gallery upload code and authorization stay intact for a separately tested repair.

This is an additive mobile-only interaction improvement. It does **not** enable untested photo/video uploads, full Telegram gallery, cloud files, older-message pagination or voice recordings.

## Security and behavior preservation

- `chatSurface122.ts` is a pure UI model. It cannot fetch, upload, write local files or alter membership.
- A malformed or absent pinned UUID shows no banner. A valid pinned ID from the user's authorized group settings shows the strip even without the loaded row. Deleted or unreviewed media labels reveal no content.
- A jump requires an actual row from the currently loaded and authorized message collection; no claim that an older message exists locally.
- The organizer/admin's Unpin still calls the existing server endpoint, which enforces group rights.
- Reply, reactions, editing, double-send prevention, read-only/expired chat states, 20-hour closure and per-account privacy remain unchanged.
- `onUploadMedia` is never invoked while the gallery is disabled.

## Acceptance — Windows CMD

```bat
cd /d C:\path\to\ActivityMap-demo
git pull --ff-only origin feat/mobile-organizer-workflow-20261116
cd mobile
npm run typecheck
node --experimental-strip-types --test tests/chatSurface122.test.mjs tests/chatChrome121.test.mjs tests/groupMediaUI.test.mjs tests/chatComposerUX.test.mjs
npm test
cd ..
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
```

The last independently supplied full Windows log showed **1834 passing mobile tests before v121**, and a local Expo 58 lockfile audit of READY. The new v121/v122 tests and TypeScript have **not been run on the user's laptop** at the time of this commit. GitHub Actions runner assignment is a separate known issue.

## Phone checks

| Case | How to reproduce | Expected |
|---|---|---|
| P01 | Open group with a loaded pinned message | Compact pinned strip, tap jumps to actual row |
| P02 | Open group with server pinned UUID older than loaded history | Pinned strip stays visible, says “Older pinned message”, jump disabled |
| P03 | Organizer/admin unpins an older message | Independent Unpin works without triggering scroll |
| P04 | Participant views a pinned message | No unauthorized Unpin control |
| P05 | Tap **+** while group keyboard is open | Keyboard dismisses, available attachment actions appear |
| P06 | Tap Stickers, then Close | Sticker options appear in a dedicated panel and can be dismissed |
| P07 | Tap GIF, type a valid/invalid URL | Existing validation and safe send remain; Close returns to composer |
| P08 | Look for Photo/video while iOS media is paused | No broken clickable upload action; honest temporary-unavailability text |
| P09 | Tap message input with attachment menu open | Menu closes; multiline input keeps focus |
| P10 | Send a normal message; temporarily lose network | No duplicate send or invented success; retry remains user-controlled |
| P11 | Switch accounts / events and reopen group | No previous-account private messages, pinned preview or permissions leak |

**Priority after v122:** fix and independently verify native gallery uploads on physical iPhone before enabling the photo/video action. On-demand authenticated fetching of an older pinned message is a separate feature requiring backend design and security review.
