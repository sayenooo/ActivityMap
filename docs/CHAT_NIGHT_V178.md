# ActivityMap Chats v178 — Night Messenger UI

> **Direction changed on 22 November 2026:** Telegram is no longer the primary
> design reference. The new product plan is **ActivityMap Direct**, inspired by
> Instagram Direct. See [CHATS_INSTAGRAM_DIRECT_ROADMAP.md](./CHATS_INSTAGRAM_DIRECT_ROADMAP.md).
> This file preserves earlier implementation and QA history; its Telegram-based
> UI aspirations are historical, not the active design plan.


**Status:** GitHub feature-branch preview, **not merged**, **not device-accepted**.
**Reference:** user-provided iPhone Telegram dark-mode screenshots (conversation list, pinned group messages, keyboard/composer, attachment sheet).
This is ActivityMap's own interface and interaction model; it does not reproduce Telegram branding or claim Telegram-level feature parity.

## Included

- **Inbox:** dark canvas, flat conversation rows instead of rounded white cards, large initial avatars, compact unread badges, dark search, horizontal folders, smaller utility buttons, short unobtrusive footer.
- **Tab integration:** the Chats tab alone receives a night background and dark bottom navigation; Explore, My Events, Organize and Profile retain their previous theme.
- **Group chat:** night message bubbles, day separators, reply previews, pinned strip, header, dark input, one circular send action, and restyled attachment tray.
- **Direct chat:** matching night bubbles, dates, reaction chips, reply preview, dark input, and circular send action.
- **No transport or authorization changes:** same authenticated API, verified membership, 20-hour read-only window, send locks, draft vault, privacy defaults, unread counts, and attachment restrictions.

## v180 — Messenger interactions (22 November 2026)

**User feedback:** A separate "Message options" section is not acceptable. Use Telegram-style contextual actions anchored near the message. Reference: the user's dark Telegram iPhone screenshots.

- Long-press a real, loaded group or DM message to open a **transparent, dimmed contextual overlay** near the tapped location. Tapping the backdrop or pressing Android Back closes it. The overlay is clamped to narrow screen edges and scrolls when actions exceed available space.
- Horizontal reaction choices stay inside the popup; Reply, Copy, Forward and Edit appear as vertical 44pt rows. Save, Pin, Delete and moderation remain behind explicit More, with existing server authorization and destructive confirmations.
- The old inline group menu and the old direct-chat bottom `Message options` panel no longer render. Neither message list grows when choosing actions.
- Ordinary text taps **do not open Edit**. Group photo taps still open the authenticated private photo viewer; swipe-right Reply and swipe-left quick-heart retain existing logic.
- Selecting **Edit** now uses the normal message composer with a context banner and Cancel control. The saved unsent draft stays separate from the edit buffer and is restored after edit/cancel. No extra outbound message is sent.
- Added pure `messagePopoverPosition180.ts` and focused menu-position / inline-composer regression tests, while revising historical tests that had hard-coded the old bottom menu.
- **Not device accepted:** iOS popup alignment, accessibility focus, native keyboard transitions, and all message-action paths still require real iPhone walkthrough and green tests.

### Must verify before merge

From the feature branch run `npm run typecheck` and `npm test`. On iPhone:
1. Hold a received message near top and bottom; popup stays visible beside the bubble and the chat does not jump
2. Hold your own message; Copy/Reply/Edit, reactions, More and Delete all act on **that** message only
3. Tap outside and use iOS swipe back; overlay dismisses, no ghost actions
4. Edit existing text, cancel, and verify a previously unsent draft is still exactly intact
5. Check small screen, keyboard shown, long content, photo/media restrictions, and read-only expired group
6. Switch accounts and groups; no previous account's selected message or edit buffer survives

## v181 — One-step contextual actions & keyboard reliability (22 November 2026)

- Removed the extra **More options** disclosure from both group and private context menus. Available Save/Pin/Delete/moderation actions are immediately visible below Reply/Copy/Forward/Edit in the same scrollable popover. The server permission checks, edit time limit and native delete confirmation remain unchanged.
- Fixed a real group-menu bug: the transferred popup referenced `mine` from the old FlatList row scope. Its media ownership checks now compare `actionMessage.sender_id===userId` against the selected message.
- The popover now measures the actual modal viewport and its height before becoming visible, avoiding a visible jump when long content or extra actions change the menu size.
- Edit composer uses `Modal.onDismiss` to focus the text input after the iOS popup closes; Android still retains normal autofocus.
- Group and direct menu previews use `pinnedMessagePreview121` rather than raw content so deleted/unreviewed media and signed media URLs do not appear in a context-menu preview.
- Added `chatMenu181.test.mjs` and updated legacy tests for direct actions and current permission scope.

**Validation status:** edits were committed and static code paths inspected. Full TypeScript compilation, `npm test`, Expo and physical iPhone acceptance are **still unverified**. Avoid merging into `main` until these complete.

## v182 — Native Photos staging and confirmation (22 November 2026)

**Goal:** make the existing optional, experimental gallery picker safer and more predictable, without pretending to have the fully custom Telegram Recents sheet.

- The iOS/Android native Photos picker now **stages** the chosen image or video. It does **not** immediately transmit it.
- A dark, single-selection review sheet appears: local photo thumbnail when the device can render it, honest video-file placeholder (no playback claim), sanitized filename/size/duration, and explicit **Cancel** / **Send Photo / Send Video** buttons.
- Cancel and switching to another account/activity discard the staged file. The UI checks the current group permissions and message access again before Send.
- Send has a synchronous duplicate-tap lock, retains the existing authenticated raw-file upload, and displays a modest in-chat confirmation after a verified server response. Ambiguous network failures require manually checking the chat rather than auto-retrying.
- The uploader retains server-aligned 40 MB photo / 15 MB video limits and HEIC conversion. No new public URLs, API endpoints, permissions, or native modules were added. The app config's photo-permission description now names group attachments accurately.
- The preview remains **beta opt-in**, because previous iOS picker/upload behavior has not yet passed a real-device acceptance run.
- Added `galleryPreview182.ts` and `galleryPreview182.test.mjs`. The old v123 gallery preflight test was adapted to require the new explicit confirmation.

**Important limitations:** this is **not** a custom Telegram Recents thumbnail grid, there is no multi-select, and only existing group media endpoints support uploading. Direct messages still do not support arbitrary photo/video sending. Video playback is not implemented inside the preview.

### iPhone media test

1. Open a writable group with Photos allowed; choose **＋ → Try gallery upload · beta → Choose file**.
2. Select a small non-private JPEG. Verify preview is shown **without uploading**; cancel and confirm no message is created.
3. Select again and press **Send Photo** once; verify a single message or pending-moderation status, depending on server settings.
4. Try HEIC, MP4/MOV under 15 MB, a disabled-media group, an expired read-only chat, airplane mode and quickly switching accounts while the native picker is open.
5. Verify oversized files are rejected, no file path is shown in the sheet, and a failed network request never silently retries.
6. Run `npm run typecheck` and `npm test` from `mobile` before merging this draft PR.

## v183 — Reply keyboard flow and media-test correction (22 November 2026)

- **Long-press → Reply:** after the contextual menu is dismissed, the existing message composer takes focus on iPhone. The reply target is preserved; the message is **not** sent by focusing.
- **Swipe right → Reply:** group and direct chats now focus the same composer immediately, without a second tap. Private chats avoid focusing behind a still-visible native popup.
- Focus-after-menu is held in a local transient ref and cleared when a user, token, activity or peer changes. Reply uses its own input ref, independent of the Edit text input.
- Updated the v123-era `galleryMedia.test.mjs` assertion to match the v182 opt-in flow: choosing media stages a preview, and **Send** invokes `onUploadMedia(selection.asset)`.
- Added `chatReplyFocus183.test.mjs` covering Reply/menu dismissal, swipe Reply, account reset and unchanged one-Send semantics.

**Status:** code and source-level regression tests were updated in the feature branch. Real iPhone keyboard interaction, full `npm test` and `npm run typecheck` still need local verification; CI has repeatedly failed before runner steps begin.

## v184 — Small-batch gallery selection (22 November 2026)

A bounded Telegram-inspired improvement to the optional system Photos picker, without requesting broad library access.

- **System picker:** up to **4 photos/videos** in their chosen order, with iOS ordered selection when available. No custom library permission, no fake Recents access and no new dependency.
- **Preflight:** all selected files must pass the existing local-file, media-type, group-permission and 40 MB photo / 15 MB video checks. One failure rejects the entire selection; duplicate exported URIs are rejected.
- **Preview:** horizontal numbered thumbnails (video as an honest placeholder), tap to inspect each selection, remove an individual file, cancel the full batch. On small phones, preview contents scroll while **Cancel** and **Send** stay visible.
- **Explicit batch Send:** a single tap starts at most 4 authenticated **sequential** uploads, protected by one synchronous lock. Each file must be server-confirmed before the next begins. Runtime checks before every new file stop the batch on account switch, read-only status, or changed media permission.
- **Partial failures:** after a confirmed prefix followed by an error, show the confirmed count and stop. The preview is closed; no unconfirmed asset is automatically retried, and the user must inspect the chat before another attempt.
- **No full Telegram feature claim:** beta iPhone media uploads are still not device-accepted; multi-selection does not imply simultaneous media album grouping on the backend. Each confirmed file creates its own message.

### Acceptance (v184)

From `mobile`, run `npm run typecheck` and `npm test`; from root run `node scripts/verify_mobile_lockfile_v120.cjs --strict`.

On a physical iPhone, use a non-private set of up to four local photos: verify selection order, thumbnail switching and removal, cancel with no outgoing network request, single Send creating exactly N confirmed messages, and readable partial-failure warnings. Check mixed image/MP4, HEIC, disabled-media groups, group closure during an upload, and account switching. Do **not** merge or mark production-ready before the device and CI acceptance.

## v185 — Authenticated media batch lifecycle safety (22 November 2026)

**Fix:** v184 could keep executing a pending four-file upload queue after the user left the group screen. A stale asynchronous callback could still start subsequent requests using captured credentials. v185 stops this behavior.

- `ChatScreen` receives the real `isForeground` state from both Explore and My Events chat entry points.
- On unmount or app background, the current picker/preview is abandoned and additional batch requests are prevented. Account/token/group changes invalidate the same queue.
- After the native Photos picker returns, the latest group status and photo/video permissions are checked again rather than using old settings captured before the picker opened.
- Before **each next file**, `isActiveGroupGalleryScope185` checks mounted state, foreground state, account token and activity. Current group write access and media permissions are revalidated.
- UI state cleanup after the asynchronous request is guarded against unmounted components.
- Added pure `groupGalleryLifetime185.ts` and `groupGalleryLifetime185.test.mjs`, retaining old v123/v182 gallery tests with updated current-scope expectations.

**Caveat:** an HTTP request that was already started cannot be assumed to have been cancelled, nor can already confirmed files be undone. A partially uploaded batch still requires checking the group chat; no automatic retry occurs.

### Acceptance tests (v185)

Open a four-file selection from a test group. Send, then leave the chat mid-upload; return and inspect the group to confirm **no additional** uploads started after leaving (the in-flight request may complete). Repeat by switching accounts, sending the app to the background, disabling uploads or expiring the group. Confirm no cross-account content disclosure or stale success banner. Run the unit test suite and typecheck before merging.

## v186 — Telegram-style inline group media (22 November 2026)

**User-facing goal:** photos should look like attachments in a messenger, not a plain browser image; videos should be recognizable and easy to open. This iteration updates **display**, not upload transport or group-media authorization.

- Replaced the raw photo `<Image>` and short video button inside the group chat message renderer with `GroupMediaBubble186.tsx`. The component renders an edge-to-edge, rounded photo tile (loading indicator, offline/error text, subtle "View photo" label) or a dark video card with an obvious Play action.
- Added `groupMediaPresentation186.ts`, a pure, fail-closed presentation policy. **Only server-visible and undeleted media** can request a private photo or activate video playback. Pending photos/videos show "awaiting organizer review"; removed ones and deleted messages show status placeholders. This also prevents accidentally displaying media bytes from a deleted chat message.
- Private group photos still use `privateGroupPhotoSource124` with bearer credentials **only in request headers**, not in the URL. A photo tap uses the existing, server-visible, bounded fullscreen gallery. Video opens through the existing short-lived authenticated link endpoint. **The outer message bubble handles both photo/video taps and long-press:** there is no nested video button to steal Telegram-like message actions.
- The fullscreen photo viewer now shares the night palette with the conversation. Authenticated media, moderator controls, reply threading, message reactions, and group read-only policy remain unchanged.
- New `groupMediaBubble186.test.mjs` protects visible-only media, URL/header privacy, pending/deleted states, fullscreen navigation and video signed-link wiring. Historical media presentation tests were updated without deleting access-control assertions.

### v186 device acceptance

1. Open group chats on iPhone with confirmed visible photo and video messages. Photo should show a compact preview and open the existing private fullscreen viewer; video card should open only a server-authorized video link.
2. Test pending group media with a sender, organizer and ordinary recipient; status labels must appear, and no hidden files should render. Then approve/remove as organizer and verify the next refreshed message state.
3. Test invalid/expired login, media request failure, deletion and switching to another account: no private URL/token appears in the UI or a new unauthenticated request.
4. Verify tap, long-press, swipe Reply, keyboard and reactions still function when the selected bubble is a photo or video.
5. Run local `npm run typecheck` and `npm test`, then test on physical iPhone. Do not merge this draft PR before full acceptance.

**Limitations:** No automatic Telegram album grouping, inline video playback, or DM photo/video upload was added. Backend access policies and media transport are unchanged.

## v187 — Authorized fullscreen photo filmstrip (22 November 2026)

**Goal:** reduce repeated Previous/Next taps while browsing group photos, closer to a Telegram-style media viewer, without reshaping the message timeline.

- Added `photoFilmstrip187.ts`, a pure, deterministic **at-most-five** nearby-image selector centered around the currently open photo when possible.
- The fullscreen group photo modal renders up to five small thumbnails directly below the main photo; the selected item has a visible border, and tapping another thumbnail uses the existing `movePhoto124` path, resetting pan/zoom safely.
- Each preview is built only from `visibleGroupPhotos124(messages)`: existing **server-confirmed, visible, undeleted** media rows in the currently loaded, authorized group. No fetch of additional history or inferred IDs.
- Every thumbnail uses `privateGroupPhotoSource124` with the JWT **only in the Authorization header**, never a public media URL or query string. The photo strip unmounts when the authorized fullscreen source becomes unavailable.
- Existing swipe left/right, pinch/double-tap zoom, close, Previous/Next and photo counter remain intact. A single-photo conversation has no strip.
- Added `photoFilmstrip187.test.mjs` with seven focused cases: first/middle/last, bounded windows, invalid selections, moderator-hidden/deleted media, private source, accessibility and navigation wiring.
- The group chat FlatList, read state, reply anchors, deletion handling, media uploads, DM screens and backend APIs have not been changed in this iteration.

### v187 manual acceptance

On a physical iPhone in an authorized group, open a visible photo with at least three nearby visible images. Verify the selected thumbnail, navigation to another thumbnail, counter change, automatic zoom reset and swipe browsing. Repeat with a single photo; pending/removed/deleted photos; an account switch; and an expired auth token. Ensure private attachments do not show outside the permitted thread. Check landscape and narrow screens so the filmstrip does not obscure the main image.

**Not yet accepted:** React Native native layout, real iPhone gestures, `npm run typecheck` and `npm test` have not been run successfully through a CI runner.

## v188 — Compact photo albums in the chat stream (22 November 2026)

**Goal:** make adjacent group photographs feel like one compact Telegram-style collection while retaining separate, addressable server messages.

- `photoAlbum188.ts` analyzes **only currently loaded and authorized photo IDs** from `visibleGroupPhotos124(messages)`, alongside the unchanged `visibleMessages` FlatList rows. A run may contain **2–4 visible photos** by the **same sender** within a two-minute total span and the same device-local day.
- Any text/video message, sender change, long time gap, date boundary, unconfirmed/optimistic upload, edit, reply, deleted or pending/removed attachment, or message with reactions breaks the run. No hidden media gets a thumbnail merely by being adjacent.
- Each photo remains its **own keyed FlatList row**, with its own original timestamp, Reply action, long-press menu, reactions, deletion/moderation state and fullscreen opening. **No backend album, single shared message ID, read-receipt change or history rewrite** is implied.
- The rows align into a compact stack with connected corner radii; each image is reduced to a 136-point-height tile. The first tile labels the total photo count, and sender attribution is not repeated on subsequent tiles.
- The visual grouping is conservative: longer sequential uploads may remain independent rather than being incorrectly presented as an album. This is not Telegram's genuine 2-column mosaic, because a mosaic would require rendering multiple independent message actions inside a single row and risk breaking existing scroll-to-message/Reply semantics.
- `photoAlbum188.test.mjs` adds 11 cases for boundaries, privacy, reactions/edits/replies, local date and independent actions. A separate Node.js smoke check verified seven primary pure-helper cases against the exact GitHub blob SHA `8035424289f2c893465f7842698624fae6e54f0d`. This does **not** certify React Native typecheck or physical iPhone behavior.

### v188 device acceptance

1. In a group with 2–4 adjacent confirmed photos from one sender, check the compact connected layout, count pill and sender header.
2. Tap each photo individually; the fullscreen view should open the exact message with its original index, plus the previously implemented v187 photo filmstrip.
3. Long-press a middle photo and use Reply/Copy/reactions (and Delete if authorized). Confirm only the chosen message is targeted, and grouping is recalculated safely after a reaction/deletion.
4. Introduce a text message, different sender, pending media, video, or large time gap. These must break the grouping and preserve each message.
5. Check read-only groups, account switches, search, narrow iPhone widths, accessibility labels and native keyboard.
6. Run the complete mobile `npm run typecheck` and `npm test` suite, plus physical iPhone validation, **before merging**.

## v189 — Two-column shared-photo grid inside the private viewer (22 November 2026)

**Goal:** browse individual images quickly as a true, two-column **thumbnail grid**, without merging message records or introducing another iOS modal.

- The existing authorized group-photo fullscreen modal has a **Grid / Photo** control. Grid shows a virtualized 2-column mosaic of the currently loaded, server-visible, undeleted group photos (up to 100). Selecting an image goes back to the same fullscreen viewer with its existing photo counter, pinch/double-tap/swipe and five-photo filmstrip.
- The grid renders only inside the already-active private photo modal; no second modal is stacked on top. Close / Android Back and account changes dismiss both modes. The grid is hidden for a one-photo thread.
- `groupPhotoGrid189.ts` creates rows only from `visibleGroupPhotos124(messages)` and existing authenticated `privateGroupPhotoSource124` URLs with bearer credentials exclusively in headers. Malformed/duplicate IDs, invalid authentication, insecure URLs, and missing scopes fail **completely closed** rather than displaying a partial subset.
- A virtualized `FlatList numColumns={2}`, limited initial and batch rendering, distinct accessibility names and selection markers keep photos easy to find while avoiding mounting 100 remote images at once.
- The header is explicit about the grid showing **loaded history only**. There is no claim that the user is seeing every past group photo or a server-wide media library.
- No group-message row, per-photo long-press, Reply, reaction, moderation or deletion is changed. The v188 compact visual photo stacks remain independent messages; this grid is a **separate browsing mode**, not true server-side Telegram albums.
- New `groupPhotoGrid189.test.mjs` adds nine focused tests: private image headers, visibility exclusions, fail-closed inputs, 100-photo bound, two-column UI/virtualization, account-scoped reset and unchanged chat gestures. Updated the legacy fullscreen viewer tests to reflect closing the grid.

### v189 iPhone acceptance

Open an authorized group with at least three visible photos, tap one, then tap **Grid**. Verify a two-column grid, correct original ordering, selected highlight and count. Tap another image and verify its fullscreen photo and counter. Switch Grid / Photo repeatedly, zoom and swipe, close using both X and iPhone/Android system navigation. Repeat after switching accounts, while a photo is deleted or pending moderation, and when the session expires. No token may appear in a URL or visible UI.

**Validation outstanding:** local mobile `npm run typecheck`, `npm test`, GitHub Actions runner availability, and physical-device gesture checks.

## v190 — Shared photos shortcut and foreground-safe private viewer (22 November 2026)

- The group header now offers an accessible **Browse shared group photos** shortcut (a compact grid glyph) as soon as **at least one** already-loaded, server-visible photo exists. The shortcut opens the existing private viewer directly in its two-column Grid mode, starting at a confirmed loaded photo. It is hidden in the member directory, in background screens, or when no authorized photos exist.
- The viewer's private fullsize image, grid data and filmstrip thumbnails become unavailable **synchronously on foreground loss**. Photo open/next/previous functions now also reject non-foreground use.
- When the currently selected photo disappears from visible authorized history (e.g., deletion, moderation removal, switching activity/account, or token invalidation), the photo modal and grid state are cleared, zoom reset and loading/error flags discarded. The previous selection cannot silently become an accessible new image.
- No additional media endpoint is used: the shortcut and grid only use `visibleGroupPhotos124(messages)`, `groupPhotoGrid189` and the existing bearer-header-only `privateGroupPhotoSource124`.
- Added `photoViewerScope190.test.mjs` with seven security/navigation checks; updated the v187 thumbnail test to expect foreground scoping. The group chat messages, uploader and backend remain unchanged.

### v190 verification

Open a group with a visible photo and use the header grid icon to browse without searching the chat for a photo first. Check empty/read-only group, long event title, small iPhone, the Members view, selection of photo 1/2/3, switching back to Photo, and fullscreen gestures. In another account or after the selected image is removed by moderation, the prior viewer should close and private photo content should not remain on-screen. Run the full `npm run typecheck` / `npm test` suite and a physical iPhone walkthrough before merging.

**Unverified in this environment:** full mobile test run, iPhone layout and native photo request cancellation (a previously started network request may still finish). This change hides and invalidates stale viewer UI; it does not claim to cancel already-started HTTP requests.

## v191 — Reject late private photo load callbacks (22 November 2026)

**Stabilization fix:** switching between private photos quickly could allow a delayed `onLoadStart`, `onLoadEnd` or `onError` callback from photo A to alter the loading/error UI for photo B.

- Added `photoLoadSession191.ts`, a small **pure guard** requiring the same selected photo ID, authorized activity/account scope, and viewer generation. A different photo, account, group, session, or closed viewer always rejects an old callback.
- The fullsize `Image` captures the load identity at render time and validates it before changing spinner/error state. Opening another photo, selecting a thumbnail, reopening the same photo, or closing with X / system Back invalidates prior native callbacks.
- Viewer exit and account/group reset now share one `closePhotoViewer191` path. Backgrounding or moderation deletion already removes the private source; the new guard also prevents late callbacks from altering the cleared UI.
- The Image React key includes the photo ID and local generation, **not the bearer token**. Existing private media URLs continue carrying credentials only in HTTP Authorization headers.
- Added eight `photoLoadSession191.test.mjs` cases (photo/account/generation mismatch, late error, reopen, malformed inputs, event wiring, reset paths and TSX parse). Updated older v124, v126, v189 and v190 viewer expectations.
- A standalone Node.js check against the **exact Git blob** SHA `95deefee8a0616e25909cff1c4042a4b4170ab4a` passed eight core identity assertions. This is not the full React Native test suite.

### v191 manual acceptance

In an authorized group, switch rapidly between photos A and B while photo A is still loading. If A fails or finishes later, **B** should keep its own spinner/error state. Repeat with the same photo reopened, Grid/Photo switching, thumbnail navigation, system Back, account change, app background, and moderator removal. No old image loading callback should revive a closed private viewer or show an error for another photo. Full `npm run typecheck`, `npm test` and physical iPhone validation remain required before merging.

## v192 — Windows feature branch launcher and independent CI quality gate (22 November 2026)

**Verified GitHub Actions blocker:** the latest backend workflow jobs (api/mobile/database) completed in about three seconds with `runner_id:0`, an empty runner name, and zero executed steps. The mobile checks workflow also failed without executing its setup/test steps. The workflow YAML already requests `ubuntu-latest`. Therefore the results **do not demonstrate test failures**, and switching to another runner label or weakening checks is not justified by this evidence. Investigate GitHub repository Settings → Actions → General, billing/usage limits and runner allocation. Actions remain separately blocked until a real runner executes the jobs.

**Windows testability fix:** `scripts/start_mobile_demo_windows.ps1` previously accepted only `main` or the legacy organizer branch, so the active Chats v191 feature branch could not use the existing verified iPhone Expo launcher.

- The launcher now accepts exactly `feat/telegram-inspired-chat-v178-20261122` in addition to the two existing allowed branches. Unknown/detached branches still fail, and no implicit `git switch` or `git reset` is performed.
- For the unmerged Chats branch it checks for real v191 source wiring and unit test files, not only a version label. A mixed or outdated checkout fails before an Expo QR is shown.
- On that feature branch, Expo SDK and lockfile mismatches or missing `expo-image-picker` fail clearly; the launcher **does not silently rewrite** tracked package dependencies. The original legacy/main branch behavior remains available.
- `scripts/verify_windows.ps1` now supports `-MobileOnly`, which omits backend/Python/database entirely. It checks Node.js 22, Expo SDK 58, committed lockfile integrity (`--strict`), `npm run typecheck`, `npm test` and `npx expo install --check`. The script exits on the first failure and does not print a false PASS.
- A normal invocation of `verify_windows.ps1` still runs Python backend, offline checks, PGlite and mobile tests. `-CheckRender` / `-CheckSupabase` remain explicit read-only live opt-ins, disallowed alongside `-MobileOnly`.
- Twelve new static regression checks in `mobile/tests/windowsDemoBranch192.test.mjs` and `mobile/tests/windowsQualityGate192.test.mjs` verify branch allow-list, v191 source markers, no silent upgrade, test ordering and local-only behavior.

### Recommended Windows acceptance

From the repository root in CMD, inspect the branch and local modifications first:

```bat
git branch --show-current
git status --short
git pull --ff-only origin feat/telegram-inspired-chat-v178-20261122
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify_windows.ps1 -MobileOnly -SkipInstall
```

If mobile dependencies have not yet been installed or `-SkipInstall` fails, run the same verification without `-SkipInstall` to perform a clean `npm ci`. The script must not be interpreted as a substitute for physical iPhone confirmation or an actual green GitHub Actions run.

After PASS, launch the branch-verified iPhone Expo preview:

```bat
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
```

**Not yet claimed:** these PowerShell paths have not been executed on the user's Windows machine; the repo cannot be cloned to this tooling environment due network/DNS restrictions. Do not merge PR #58 until local/mobile, device and GitHub CI acceptance succeeds.

## Intentionally not claimed

- Photo/video library grid with live thumbnails is **not** implemented. Native gallery sending remains an explicit **beta** with opt-in confirmation; no fake media picker is added.
- Dark presentation of deeply nested moderator, event-preview, invitation and editing panels is not yet complete.
- Real-time push with the app closed, in-app video playback, server-side full history search and physical iPhone end-to-end tests remain pending.
- The inbox initially hides preview text according to its existing account-scoped privacy preference; tap the preview control to show previews.

## Validation

- GitHub commits and changed-file comparison verified. The new `chatNight178.test.mjs` contains source, privacy, behavior-wiring and TSX parse regressions.
- Previous color-specific tests `chatVisual113`, `chatChrome121` and `chatsTitleHighlights173` were updated for the new visual contract without deleting their safety checks.
- **CI and an actual device test have not been confirmed.** Current GitHub Actions jobs can fail before any runner steps execute. A green `npm test`, `npm run typecheck` and manual device walkthrough are required before merge.

### Windows preview — safe workflow

From the ActivityMap repo root:

```bat
git status --short
git fetch origin
git switch --track origin/feat/telegram-inspired-chat-v178-20261122
cd mobile
npm ci --no-audit --no-fund
npm run typecheck
npm test
cd ..
node scripts\verify_mobile_lockfile_v120.cjs --strict
```

If the first `git status --short` has modifications, **save or commit them before switching**, and do not force-switch or reset. If the branch already exists locally, `git switch feat/telegram-inspired-chat-v178-20261122` instead.

The v175 Windows launcher intentionally accepts only `main` and the named legacy branch; **do not weaken that fail-closed rule** for this unmerged preview. After checking `mobile/.env` has the correct HTTPS staging API, preview with:

```bat
cd mobile
npx expo start --clear --port 8093
```

### Physical iPhone acceptance checklist

1. Open Chats; check title, folders, avatar initials, badges and legibility on narrow iPhone.
2. Search Cyrillic/Kazakh/Korean names; toggle preview privacy, change folders, pin/archive without losing unread counts.
3. Open a group: verify pin text and jump, date separators, replies, reactions, scroll-to-latest and one send action.
4. Open DM: verify reply/edit/delete/send, keyboard covering neither draft nor send, failed-send recovery, and account switching without leaking drafts.
5. Confirm archived/muted/invitation flows and 20-hour group closure still follow server rules.
6. If testing media, use only a non-private test photo and opt into the labeled beta; do not claim success unless it actually uploads.

## Next iteration

Complete dark styling for secondary panels, implement a genuinely reliable photo/video picker only after supervised iPhone acceptance, improve adaptive list virtualization, and finish CI runners and actual two-account smoke tests.
