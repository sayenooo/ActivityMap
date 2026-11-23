# ActivityMap Direct — Instagram-inspired messenger roadmap

**Decision: 22 November 2026** — Pivot the chat *experience* from Telegram-inspired toward **Instagram Direct-inspired**. Product name remains **ActivityMap**. Do not imitate Instagram branding, logos, proprietary assets, or claim an Instagram connection.

> This replaces the previous **Telegram-as-primary-design-reference** plan. Existing chat functionality, privacy, authorization and tested workflows remain assets; they should NOT be deleted or rebuilt.

## Product goals

1. **Direct messages first:** quickly find a real friend, open their chat, send/reply/react without searching through event screens.
2. **Visual simplicity:** a clean **Messages** inbox with circular people shortcuts, readable recent conversations, clear unread count and a minimal composer. Start in a dark, high-contrast theme with ActivityMap's own indigo accent.
3. **Warm social interactions:** quick ❤️ reactions, emoji/GIF/sticker affordances and intuitive photo sharing when supported by the backend.
4. **ActivityMap identity:** groups are for events, with safety, capacity and organizer moderation. They share design patterns but need not pretend to be regular DMs.
5. **Safety and reliability before feature count:** no fabricated presence, Stories or Notes; no cross-account preview, hidden images, duplicate sends or misleading delivery states.

## What is already usable

- Existing **UnifiedChatsPanel**, **DirectChatPanel**, and **ChatScreen**, backend authenticated group and private messages.
- Inbox sorting, unread badges, search, pinned/archived chats, account-scoped drafts, notifications/badge flows.
- Long-press contextual actions, Reply, message edit, reactions, save/delete/forward where authorized, friend blocking and privacy checks.
- Existing group photos, media moderation, authenticated gallery/filmstrip and v184–v191 beta upload safeguards.

These are **implementation building blocks**, not claims of complete iPhone acceptance. Native gallery and runners remain unverified.

## Phased delivery (finish and verify each milestone)

| Phase | Scope | Acceptance |
| --- | --- | --- |
| **D1 — Direct inbox foundation (v193)** | Messages title, People shortcuts from real non-archived private chats, indigo outgoing DM style. Preserve all existing inbox folders as accessible secondary controls. | Shortcuts only appear from authenticated inbox rows, unread indicator uses server count, account switch and archive remove a shortcut, search and regular rows still work |
| **D2 — Comfortable private conversation** | More profile-focused private header, fewer visual distractions, clear sent/seen/failed states using only confirmed server data, simple compact rounded bubbles. | Reliable keyboard positioning and send/Reply, no duplicate send, no fake online / read statuses |
| **D3 — Instagram-like interactions** | Quick heart on double tap, reachable reply/edit/emoji actions, compact reaction chips, sticker/GIF chooser for existing allowed media types. | One gesture → one intended action, server-confirmed reaction, no gesture conflict with scroll or long-press |
| **D4 — Photos and videos** | Stable picker → preview → explicit Send in allowed group contexts; evaluate **DM media** only after confirming authenticated backend/storage API. | No unsupported upload controls, no public media links, cancellation/partial failure clear, iPhone tested |
| **D5 — Personalization** | Optional per-chat color themes and safe UI preferences stored account-scope; pinned and muted chat entrypoints without crowding Inbox. | No server schema change for purely local UI preferences; no preference bleed across accounts |
| **D6 — Hardening and release** | Windows mobile checks, iPhone UX acceptance, backend/API/database tests, fix Actions runner allocation, split/review oversized changes before main merge. | Green local/npm typecheck/tests, physical iPhone walkthrough, genuinely executed green CI, user-approved release |

## Explicit non-goals

- Pixel-perfect clone of Instagram; use original ActivityMap visual identity.
- Fake Story/Note/online circles or read receipts. **People** is labeled “Recent private chats” and uses only existing private conversations.
- Voice/video calling, ephemeral/vanishing messaging and DM file uploads without server capabilities and privacy review.
- Introducing new public storage URLs, weakening moderation, auto-merging PRs, replacing backend or rewriting existing messages.
- Recreating Telegram's deep folder/power-user workflows as the primary screen. Existing power features may remain accessible instead of being prioritized.

## Implementation rules

- **Keep current GitHub feature branch** `feat/telegram-inspired-chat-v178-20261122` for continuity with Windows checkouts and PR #58; the historical branch name does NOT represent the new product direction.
- Continue in draft PR #58. Before merging, evaluate splitting the large PR into smaller reviewable changes; do not force push/reset or merge automatically.
- Make each iteration small and testable. Preserve current group/DM backend contracts, authenticated scope, individual message actions and available accessibility semantics.
- Use only server-authorized rows for shortcuts, not a separate contacts enumeration or cached previews.
- On real device verify keyboard, voiceover/accessibility, tapping private chats, group membership changes, hidden/archived privacy, and small-screen layout. Avoid statements of tested success until tests actually run.

## v193 initial implementation (committed)

- `directQuickPeople193.ts`: at most 8 recent non-archived, server-authorized private conversations; no presence or Stories.
- `UnifiedChatsPanel.tsx`: **Messages** header, `People` horizontal avatar shortcuts with actual unread dots; existing search/filters/actions preserved.
- `DirectChatPanel.tsx`: new indigo outgoing bubbles, incoming dark neutral surface and send composer accent.
- Tests: `directQuickPeople193.test.mjs` and updated old night palette checks.

**Next:** D2 private chat screen polish and actual Windows + iPhone acceptance for the D1 changes.

## D2 progress — v194 read-state integrity and dark failure feedback (22 November 2026)

- Private **Read** checks use `confirmedDirectRead194`: only a valid, ISO-formatted `read_at` supplied with an authenticated server message can show a read receipt. A truthy malformed value no longer becomes “Read.”
- The message timestamp has a concise, accessible announcement of its time, sent/read state, and edit/deletion information. Neither online presence nor delivery receipts are inferred from a local draft.
- Private chat load errors and ambiguous send-failure copy controls now use a readable dark palette rather than low-contrast red or bright warning strips. The existing safe failed-send handling is unchanged.
- Added `directReadReceipt194.test.mjs` for valid/invalid timestamps, accessibility wiring, dark warnings and TSX parse; updated legacy memo tests for the new guard.

**Acceptance still open:** GitHub Actions jobs have been failing without executed steps or downloadable logs; no claim of a green TypeScript build, green full mobile tests, or physical iPhone verification. Do not merge the draft PR into `main` solely on source-level checks. Validate locally using `cd mobile && npm run typecheck && npm test`, then test Read/Sent, airplane mode/failed send, copy unsent text, and screen-reader announcements on a real iPhone.


## Group Direct preview — v195 (22 November 2026)

The owner chose to prioritize **group-chat visual UX** before more private-chat features. The intent is an original ActivityMap experience that feels as straightforward as Instagram Direct, without reproducing Instagram assets.

- Group header now shows the verified activity name and avatar, Search, and a single **More group options** menu. Authorized **Members**, **Shared photos** (only when already loaded/visible), and **Group settings** remain accessible; the menu closes on account/activity changes or opening an action.
- Incoming group bubbles are neutral dark and outgoing bubbles indigo. A member's verified sender name has a compact initials avatar; existing profile access is preserved.
- Composer, event-information strip, in-chat search, reply-return banner and failure prompts use a coherent dark palette, with the existing one-tap Send guard and iPhone keyboard overlap workaround unchanged.
- No new API, group permission, media availability, online/seen state, or public photo URL was introduced.
- Updated older source assertions and added `mobile/tests/groupDirectStyle195.test.mjs` for group options, visual scope and send safeguards.

**Expo preview from Windows:** Use the feature branch `feat/telegram-inspired-chat-v178-20261122` (the branch name is retained for continuity despite the new Instagram Direct-inspired design), then run the root `scripts/start_mobile_demo_windows.ps1` launcher. It checks the Expo 58 dependencies, TypeScript and mobile tests before showing a new QR. Use `-Tunnel` only when the phone cannot reach the computer's LAN server. **Physical iPhone and CI green acceptance remain pending; do not merge PR #58 yet.**


## Milestone-based group chat workflow — v197/v198 (22 November 2026)

The owner explicitly requested **no Expo QR or launcher command after each small change**. The current branch/PR remains the single source of work. Research and milestone acceptance are documented in `docs/INSTAGRAM_DIRECT_GROUP_UX_AUDIT.md`.

- **v197:** Group tools now appear in an absolute, dismissible overlay sheet (tap outside, close button, accessibility Escape). Unlike the v195 inline panel, the overlay does **not** resize or scroll the thread, and avoids iOS nested-native-modal presentation conflicts when handing off to shared-photo view. Authorized actions and visibility checks remain the same.
- **v198:** Regular consecutive message bubbles display their visual timestamp at the **end** of each safe cluster, rather than repeating it on every bubble. Edited/deleted/replied/media/reaction/pending/failed messages retain their footer, and every individual message still has an accessible timestamp.
- **Tests:** `groupOptionsOverlay197.test.mjs` and `groupBubbleFooter198.test.mjs`. Pure group footer + existing grouping logic were exercised on Node 22 with 15 focused cases passing and no TS syntax diagnostics in the two helper modules. Full mobile TypeScript/unit suite and native iPhone acceptance **are not yet confirmed**; GitHub Actions runners still require investigation.

**Next:** focus on message interaction affordances and stable composer/media handling, then one coordinated milestone review. Do not request Expo Go until the user-visible checkpoint is substantial and the applicable test gates have evidence.


## Group message interaction — v199 (22 November 2026)

- **Double-tap ❤️ on a group text bubble**: two taps on the **same confirmed message**, inside the **same authorized activity/account scope**, within **40–340 ms** and close in screen location, produce a single existing backend reaction request. The first tap does not open Edit or send anything; the matched pair is consumed.
- **No accidental reactions**: requires a writable group, authenticated confirmed message, available reaction handler, unlocked reaction request and no existing own ❤️. Disabled for pending, deleted, media, and GIF messages. Swipes and long presses cancel the pending tap pair; photo/video single taps retain their existing viewer.
- Added `groupDoubleTap199.ts` (pure, no network) and `groupDoubleTap199.test.mjs` (8 unit/source tests, plus **12 focused runtime checks** of the actual helper in isolated JS).
- This increment is **not** the Expo review milestone. The full Node/TypeScript suite still needs an executable CI or Windows runner; retain PR #58 as draft and do not request a QR now.


## Group composer & Reply reliability — v200 (22 November 2026)

- **Stale Reply handling:** reconcile the selected reply against **current server-authorized messages**, not a stale client snapshot. A deleted, absent or optimistic/local original cannot be submitted as a reply.
- **No lost typing:** when the original disappears, the composer keeps the user's typed draft, visibly warns `Reply unavailable`, and disables **Send** until the user cancels that reply. No auto-retry, silent dropping of `reply_to_id`, or accidental reply to another chat.
- **Account/activity isolation:** reset selected Reply and local optimistic outbox rows on account, activity or authentication-scope changes. Do not overwrite the parent-managed draft.
- **Keyboard and permissions unchanged:** existing focused Reply flow, Edit, guarded send, read-only chat state and 2000-character limit remain.
- **Tests:** new `groupReplyState200.test.mjs` (8 source/model tests). Isolated implementation checks passed **9/9**, and five legacy UI tests were updated to assert the new explicit disabled-Send guard rather than the old unsafe condition.

**Still outstanding:** no executed green CI/mobile TypeScript suite or real iPhone acceptance. Do not describe this as a final milestone, merge draft PR #58, or ask the owner for another Expo QR yet.


## Group failed-send recovery — v201 (22 November 2026)

A real Instagram-Direct-quality chat must let someone recover from a failed send **without destroying newer typing**.

- **Empty composer**: failed outgoing message shows an accessible **Restore unsent message** action. It restores exact text and any still-available reply target without sending anything automatically, removes only the recovered local failure bubble, and focuses the existing group input.
- **Composer already has text**: the same failed bubble changes to **Copy unsent message**. Copies failed content to the sensitive clipboard and confirms the *newer* draft was not changed. The failed bubble stays visible; it cannot silently replace what the person is currently writing.
- **Network ambiguity remains explicit**: no automatic retry. A possibly committed POST stays labelled **Not confirmed** and the person is told to check chat before manually sending again.
- New pure `failedGroupAction201.ts` and 6 targeted tests in `mobile/tests/failedGroupAction201.test.mjs`; old outbox test updated to the new accessible action. **14 isolated runtime decision checks passed**. Full native TypeScript/tests and physical iPhone acceptance remain outstanding due to unavailable CI runners.

**Milestone gate:** still in progress. Do not ask for Expo QR on every commit; continue with user-visible interaction and reliability polish until a meaningful complete review candidate is ready.


## Group asynchronous send ownership — v202 (22 November 2026)

**Issue:** a pending group POST can resolve after the user changes chats, accounts or auth session. A simple `setOutbox([])` on a React effect is insufficient to guarantee no transient cross-scope rendering, especially during A → B → A navigation.

- Each send captures a **monotonically increasing render-session revision**; an A → B → A cycle gives the new A a distinct revision, even though its visible scope string matches the earlier A.
- Optimistic messages hold a small numeric `ownerRevision202`, **not an auth token**. The UI immediately filters out every pending row whose revision differs from the active group.
- Before a queued `onSend` dispatch and after both successful or failed responses, the callback checks the original revision. Late responses are ignored in the new session; already-dispatched POSTs are **not retried or falsely cancelled**.
- Existing server-ID reconciliation, explicit failed-send recovery, reply handling, permissions and keyboard behavior stay in place.
- New pure `groupSendOwner202.ts` and 8 test scenarios in `mobile/tests/groupSendOwner202.test.mjs`. **18/18 isolated helper and code-wiring checks passed**. Full mobile compilation, node tests and native iPhone walkthrough remain unverified.

This is a reliability increment, **not** a native/Expo milestone. Continue in draft PR #58; do not request a new QR until the milestone gate.


## Group reactions: add-only gestures and visible outcome — v203 (22 November 2026)

- **Gesture consistency:** group double-tap and left swipe both have *add-only* ❤️ semantics. If the user's own ❤️ is already present, neither quick gesture removes it; deliberate reaction-chip/context-menu taps still toggle or replace reactions through the existing authorized API.
- **Media safety:** quick gestures are text-only: they do not attempt to react to pending/optimistic rows, deleted messages, GIFs, photos, or videos. Those messages keep existing long-press/context interactions.
- **Feedback without fake counts:** a pending reaction gets a subtle, accessible **Updating reaction…** status on its actual group bubble. On a failed or unconfirmed API result, a dismissible **Reaction not saved** notice appears by the bubble; if the long-press reaction popover is still open, an accessible retry hint also appears **inside the popover**, so failure is not obscured. No optimistic reaction count is invented, and no automatic retry occurs.
- **A → B → A session protection:** reaction success/failure/lock cleanup checks both the group scope and the monotonically increasing v202 session revision. A delayed response from the old A cannot clear the new A's lock, close its actions, or leak a failure notice.
- New `groupQuickHeart203.ts`, 9 added tests in `mobile/tests/groupQuickHeart203.test.mjs`, and updated the v199 source assertions to recognize the shared add-only guard. **16/16 isolated runtime gesture and helper scenarios passed.** All RN TypeScript/mobile tests and native iPhone acceptance remain unverified; GitHub Actions currently fails before running any test steps.

Continue building toward the full group milestone. **No new Expo QR per iteration.**


## Immediate Send and verified group navigation — v204 (22 November 2026)

**Finding:** v202 queued the `onSend` POST in a microtask after clearing the composer. A rapid activity/account switch could cause that microtask to return without sending, silently discarding the already-cleared draft. **v204 fixes the dispatch lifecycle**, without weakening v202 ownership.

- **Send happens on press:** `dispatchGroupSend204(()=>onSend(content,replyToId))` calls the sender immediately and converts a synchronous throw into a rejected promise. It never retries. Once the user taps Send, moving to another group does not cancel that initiated POST.
- **Late result isolation preserved:** the original send-owner revision still guards both successful and failed optimistic bubble updates. A → B → A callbacks cannot change the new A's outbox.
- **Rapid multi-send:** existing optimistic, per-message local IDs, draft updates, reply targeting and no-keyboard-dismiss behavior remain. The same-frame duplicate-send guard now also resets when the activity or account scope changes.
- **My Events chat entry:** the standalone `JoinedChatPanel` now binds fetched history, verified member access, incoming read tracking and late results of send/edit/delete/reaction/upload to the actual account/group session. Previous private history is not rendered while the new session is being authorized. **Foreground → background → foreground increments the verification session**, preventing a one-frame flash of cached history on resume before renewed access checks. The app's existing authenticated API is still the only permission authority.
- **Regressions:** added `mobile/tests/dispatchGroupSend204.test.mjs` (10 scenarios); updated the v202 Send assertion, v200 scope-reset assertion and v135 scoped-outbox assertion. **7/7 isolated dispatch scenarios passed**. GitHub Actions is still failing with *zero executed steps*, so RN typecheck/full Node suite and device keyboard acceptance are not yet proven.

The **Group Chat Experience** milestone remains open; **do not ask for a per-commit Expo QR**.


## Conversation-scoped chat drafts — v205 (22 November 2026)

**Finding:** `useChatDraft` previously kept its previous `draft` React state until the post-navigation `useEffect` cleared it. On first render of a different group or account, this could temporarily display the **previous conversation's unfinished text** in the new composer. A late secure-store read also needed a per-scope typing guard.

- **No old-draft flash:** local text carries its originating `accountId | kind | threadId` scope. The render-time value is immediately empty when that scope is not the one being displayed; it never passes the old group's text as the new chat's draft.
- **No stale loader state:** `draftReady70` and `draftLoadError70` also belong to the current scope. This matters for Direct's invitation prefill safety as well as group drafts.
- **No overwrite of active typing:** a delayed `chatDraftVault106.load` only applies to the same still-mounted scope if the user has not already typed. A late callback created for the old chat cannot update a newly selected account/group.
- **Persistence unchanged:** `chatDraftVault106` and encrypted `ChatDraftStore` remain the sole draft persistence mechanism; still separated by account and group/peer. Never send drafts to the server or introduce an unencrypted cache.
- Added `mobile/scopedChatDraft205.ts`, hooked it into `mobile/useChatDraft.ts`, and added `mobile/tests/scopedChatDraft205.test.mjs` (9 tests), updating old `chatDrafts.test.mjs` and `chatKeyboard.test.mjs` source checks. **12/12 isolated runtime cases passed**, but full TS compilation, Node test suite and native iPhone keyboard behavior still need a functioning runner.

**Milestone remains open.** No QR review requested for these internal improvements; consolidate a substantial group messaging checkpoint first.


## Read-only reaction correctness & runnable helper checks — v206 (22 November 2026)

**Regression closed:** historical group chat reactions were visible as expected, but their reaction chips and long-press emoji menu still allowed a tap after chat state changed from `ACTIVE` to `READ_ONLY`. The visual disabled state was missing, and the local reaction dispatcher did not independently check closed/foreground/authorized status.

- Created pure `groupReactionEnabled206.ts`: requires **ACTIVE** chat, foreground view, authenticated handler, no pending reaction, and a current confirmed nondeleted server message.
- Added the gate to **double-tap ❤️, left-swipe ❤️, existing emoji chips, long-press emoji menu, and the `reactToMessage` handler**. Historical counts remain readable, and closed controls are visibly muted with accessibility-disabled state and an explanation.
- Hardened **both actual group entry points**: `App.reactChatMessage` now requires an active foreground group; `JoinedChatPanel.react` additionally requires a current verified session. The backend remains authoritative.
- Discovered two pre-existing helper compatibility errors while verifying against the actual `mobile/package.json` runner: Node 22's `--experimental-strip-types` cannot resolve extensionless runtime imports. Both `groupQuickHeart203.ts` and `groupReactionEnabled206.ts` now import `./messageGestures128.ts`, supported by `allowImportingTsExtensions` in the project's tsconfig.
- Discovered and fixed strict TypeScript null-narrowing in `groupQuickHeart203.ts`.
- Added **14 automated test cases** to `groupReactionEnabled206.test.mjs`; updated `messageGestures128.test.mjs`, `chatCompactActions140.test.mjs` and `joinedChatResilience118.test.mjs` source assertions. **30/30 isolated runtime/connection checks**, plus an **actual standalone strict `tsc --noEmit` PASS** and **Node 22 native TypeScript import PASS** for the two reaction helpers.
- **Still blocked:** GitHub Actions jobs fail before assigning a runner (all jobs expose zero executed steps). The full mobile TypeScript suite, all 236+ Node test files and native Expo acceptance have not passed.

Do **not** claim the group milestone is fully verified or ask for an Expo QR yet. Keep draft PR #58 separate from `main`.


## Editing and deletion across group navigation — v207 (22 November 2026)

**Finding:** `ChatScreen.saveGroupEdit` and `confirmGroupDelete` could close the new chat's action menu/edit composer after an old group mutation resolved. A native Delete confirmation could also remain visible after navigation and dispatch the request to the **former** group if tapped later.

- **Session-safe Edit:** capture the original mutation revision and message ID before submitting. Success only dismisses the original message's editor/menu when still in the correct chat; errors and busy cleanup also ignore responses from a former session.
- **Session-safe Delete:** capture a revision *when the confirmation opens*, re-check it **before** the user-triggered delete POST, then re-check on success/failure/finally. Only dismiss the matching message's action UI; never close another message's menu.
- **Unmount and foreground protection:** the separate mutation owner includes group+account+auth+foreground, and its revision is invalidated on component unmount. Native alerts left over after leaving a chat, as well as late A → B → A callbacks, cannot launch a stale mutation. This is separate from the v202 send owner so outgoing sends retain their existing behavior.
- **No stuck Save state:** reset the local mutation busy flag after chat/account changes and foreground transitions, preserving unsubmitted `editingText` when backgrounding. The backend remains authoritative for already-dispatched writes.
- **Tests:** new `mobile/tests/groupMutationScope207.test.mjs` with 13 cases, plus an update to one stale v180 photo-tap assertion. **19/19 isolated session logic and source-integration checks passed.** Native TypeScript compilation, the complete mobile Node test suite and on-device acceptance remain outstanding because GitHub Actions jobs currently fail before executing steps.

Milestone gate remains open. Keep **draft PR #58** unmerged and do not request an Expo QR for this incremental change.


## Group menu async actions and media rights — v208 (22 November 2026)

**Finding:** after the v207 Edit/Delete lifetime fix, the long-press menu still had async `Save message`, `Pin/Unpin`, `Group settings`, `Approve/Remove media`, `Copy` and video-link operations capable of applying results in another group or closing another message's currently open menu. Native **Remove attachment?** alerts could also stay open after leaving the original group.

- **One mutation owner, separate from Send:** v208 applies the v207 foreground-, account-, activity-, auth- and unmount-sensitive mutation revision to those menu callbacks. Late successes, failures and busy cleanup cannot update a new conversation, display obsolete alerts or open a stale video link.
- **Menu identity matters:** Pin, Save, Copy and moderation dismiss **only the original message's menu**, never a different message selected while the request was pending.
- **Stale native confirmations are inert:** Remove attachment captures its revision **when the alert opens**; the user-triggered confirmation checks it before dispatching the existing authorized moderation POST.
- **Preserved member rights:** `groupMediaPermissions208.ts` checks the server-loaded message: organizers/managers can approve pending media and remove media; regular authors may remove their **own** pending/visible photo or video, but cannot approve it or remove another user's attachment. Deleted, removed, missing and optimistic local items are rejected. The server remains the ultimate authorization authority.
- **Recoverable controls:** Save and group mutation busy indicators reset when group/account/foreground changes, while old network results do not clear the next group's newer actions.
- **Coverage:** 11 pure permission tests in `mobile/tests/groupMediaPermissions208.test.mjs` and 12 menu/session integration tests in `mobile/tests/groupMenuAsyncScope208.test.mjs`; old v129 and v181 menu tests updated for current UI. **20/20 isolated runtime permission scenarios and 8/8 source-wiring assertions passed**. The complete mobile Node/TypeScript suite and device testing remain unverified while GitHub Actions runners execute zero steps.

Keep draft PR #58 unmerged. This is a group-chat reliability increment, **not** the finished Expo QR review milestone.


## Group milestone stabilization: legacy tests and render-time settings isolation — v209 (22 November 2026)

**Scope:** rather than adding more chat actions, this pass aligns older static UX tests with the current v199–v208 implementation and closes an initial-render organizer-settings disclosure after A → B or A → B → A navigation.

### Real implementation
- Added a **monotonic owner revision** for fetched group settings, scoped to activity ID, account ID and auth token. A new conversation immediately sees `groupSettings=null`, even before the old `useEffect` cleanup runs. Old organizer/media permissions and pinned metadata cannot appear in the new group's first render.
- Group settings, editing-settings contents and Settings panel visibility all use the derived **current-revision guard**. Pending periodic settings responses are ignored if they originate from another render-session. The server continues to be the only permission authority.
- Added `mobile/tests/groupSettingsScope209.test.mjs`: 10 targeted tests for group/account/token changes, A → B → A, fetch races and settings/media/pin wiring.

### Legacy test reconciliation
Seven older chat tests had exact-source assertions for previous UI designs; updated **without removing the underlying safety goals**:

- `chatVisual113.test.mjs`: current accessible failed-send action and 48pt purple Send design
- `chatSurface122.test.mjs`: v202 session-scoped outbox reconciliation rather than global local-ID matching
- `groupMediaBubble186.test.mjs` and `groupPhotoViewer124.test.mjs`: v199 safe photo/video tap routing that suppresses accidental double-tap ❤️
- `savedMessages.test.mjs`: current anchored message-menu Save target
- `photoViewerScope190.test.mjs`: Shared Photos entry in v197 group options rather than removed header shortcut
- `messageComposer130.test.mjs`: character counter follows the existing edit text when Edit is open, instead of using the unrelated unsent draft

The static review revisited dozens of group/chat tests and compared **171 literal source expectations** from these eight modified test files against the current group screen; no remaining unconditional mismatch was observed (one old test deliberately uses an OR fallback). This is **not** the same as running Node tests or compiling React Native.

### Release gate still open
- Remote GitHub Actions `Mobile checks` and `ActivityMap checks` fail with **zero job steps and no assigned runner**. Workflow definitions require Node 22 and execute `npm ci`, `npm run typecheck` and `npm test`; there is no evidence of a source-code failure from those runs.
- Existing `scripts/verify_windows.ps1 -MobileOnly -SkipInstall` is the intended local fallback after dependencies are installed. Do not request an Expo QR or merge draft PR #58 until the comprehensive test run and real device UX acceptance have actually succeeded.


## Group settings polling/write race and CI runner triage — v210 (22 November 2026)

### Fixed: late GET reverting a confirmed Settings PUT or Pin POST
The v209 settings fetch protected **conversation identity**, but not **request ordering within the same conversation**. A slow polling `GET /group-settings` could arrive after a successful `PUT /group-settings` or `POST /pinned`, reintroducing obsolete settings or pinned metadata in the UI.

- Added `mobile/settingsReadEpoch210.ts` with a monotonically increasing per-session read/write epoch. Every GET holds its own request ticket; only the **latest**, current-scope, non-write-blocked GET may apply.
- Starting Settings PUT or Pin POST invalidates all older GET tickets **synchronously**, before its POST. Polling skips requests while a settings write is pending; an old write may only release its own lock, never the new chat's.
- Switching group, account, token or foreground state creates a new IO owner. Results from A → B → A or a prior foreground period cannot update the new session.
- The visual settings permission gate additionally requires a successful read from the **current foreground IO owner**. Organizer/media/pin controls remain masked until that fresh response arrives; previously loaded settings are not displayed on return from background.
- Added `mobile/tests/settingsReadEpoch210.test.mjs` with **14 scenarios**. Updated v209 regression assertions to require the epoch and foreground revalidation. **27/27 isolated logic and source-integration checks passed** before the foreground gate was added; full test suite and device testing remain unverified.

### CI diagnosis (confirmed GitHub API evidence)
- Current `Mobile checks` run `45022695414` failed; explicitly retried its failed job, yielding **attempt 2**, which also failed with **zero executable steps / no assigned runner**. `ActivityMap checks` run `45022695421` likewise failed before any job steps.
- GitHub did not provide a job log for the previous zero-step job (log archive returned `BlobNotFound`). Therefore **do not attribute these runs to failed TypeScript or Node assertions**: none of those commands ran.
- Workflow definitions already select `ubuntu-latest`, Node 22, strict `npm ci`, `npm run typecheck` and `npm test`. Modifying workflow source cannot by itself prove or resolve an upstream runner-allocation issue.
- **Repository-owner action:** inspect the failure banner in [Mobile checks run 45022695414](https://github.com/sayenooo/ActivityMap/actions/runs/45022695414), and check repository/org Actions permissions, GitHub-hosted runner availability and Actions billing/usage limits. This is a diagnostic checklist, not a claim that a particular quota is exhausted.
- While runners remain unavailable, use the existing Windows fallback from the repository root:
  `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify_windows.ps1 -MobileOnly -SkipInstall`
  with the correct feature branch, Node 22 and dependencies installed. This runs lockfile validation, TypeScript, the full mobile Node tests, and Expo dependency validation. **No local invocation was performed in this assistant environment.**

Do not merge draft PR #58 or declare the Group Chat Experience milestone complete until a real runner or local test execution succeeds and iPhone UX acceptance is performed. QR review stays deferred.


## Session-scoped stickers/GIF composer and media send — v211 (22 November 2026)

**Finding:** `ChatScreen.sendMedia` awaited a sticker/GIF POST and then unconditionally closed panels, cleared the GIF draft and released busy state, even after switching to another activity. The GIF input and the media tray also held unscoped React state for the first render of the next group. `App.sendChatMedia` always returned `true` after any successful old send and could show error alerts in a newly opened chat.

- **No cross-chat draft flash:** `scopedMediaComposer211.ts` hides a saved GIF link, sticker/GIF panel and expanded attachment tools outside their originating activity/account/token on the very first render; the handler cannot expose the previous group's input during A → B transitions.
- **One synchronous dispatch:** a `mediaInFlight211` request lock prevents a second same-frame Send tap from dispatching another GIF/sticker. The spinner is bound to the active media owner, so an old group cannot disable the new group's controls.
- **Late result isolation:** async media success/error/cleanup are valid only for the original group, account, foreground and chat status. Unmount invalidates media ownership. On failure or an unconfirmed result, retain the GIF input and do not retry automatically.
- **Both entry points:** Explore `App.sendChatMedia` checks the original activity, React chat-open session, foreground, chat ACTIVE/read-only transition and account epoch before reporting success or showing failure. My Events already uses the v204 group send-owner revision; preserved that contract.
- **Tests:** added `mobile/tests/scopedMediaComposer211.test.mjs` (13 scenarios) and updated v122 media-composer assertions. **22/22 isolated helper/runtime and code-wiring checks passed**. Also executed a standalone copy of the pure v211 helper under **Node 22 strip-types** (8/8 isolated assertions pass) and **strict standalone `tsc --noEmit`** (PASS). This does not execute the 13 committed integration tests: full React Native compilation, mobile tests and real iPhone UX remain unverified.

**CI blocker remains:** the latest GitHub Actions runs fail before runner assignment. Neither automatic test success nor application failure can be inferred from them. Keep draft PR #58 open/unmerged and defer QR until a full mobile verification milestone.


## Native gallery session isolation — v212 (22 November 2026)

**Finding:** the optional iPhone beta photo/video picker and sequential upload batch shared one unscoped `uploadInFlight123.current` boolean. After A → B → A, a late picker result from the first A could be accepted if the activity/token matched again. Worse, an old picker/upload's `finally` could clear the new group's busy lock while another batch was in progress. This is a UX and duplicate-send risk.

- **Explicit gallery session epoch:** `gallerySession212` tracks activity, account, JWT, foreground and ACTIVE/READ_ONLY status with a monotonically increasing revision. The session also expires on component unmount, protecting native picker results that arrive after the view is gone.
- **Single dispatch even before rerender:** both picker and batch Send read `uploadLockedNow212()` directly from a ref **at tap time**. Two same-frame taps cannot start separate picker requests or duplicate uploads.
- **Owned lock and busy state:** every picker/batch captures `startedRevision212`; its `finally` releases the lock and spinner only if still owned by that operation/session. A new chat may start its own upload without waiting for the old response, but the old upload is never retried automatically.
- **Staged media is private to its originating session:** selected files carry `sessionRevision212`; the review modal and Send handler require an exact current revision, activity and token match. A → B → A cannot display or send files selected in the former A.
- **Old confirmation inert:** the beta `Choose file` native Alert captures its session before showing, and refuses to open Photos after account/navigation/background changes.
- **No cross-chat status flash:** the upload success notice is revision-scoped, not only cleared by a later `useEffect`. Existing sequential permission preflight remains in place before each POST. Failures stop the queue; no implicit resend of ambiguous transfers.
- **Verification:** 16 new regression cases in `mobile/tests/groupGallerySession212.test.mjs`; updated `galleryPilot123`, `galleryPreview182`, `gallerySelection184`, and `groupGalleryLifetime185` assertions to retain the safety checks under the session-owned lock. **24/24 isolated runtime owner and source-wiring assertions passed**. Full mobile TypeScript/test runner and real device acceptance remain unverified until GitHub Actions runners or a local Windows test run are available.

Do not mark this beta feature as generally released or merge draft PR #58. User-facing Expo QR review remains deferred until the larger Group Chat milestone.


## Group member moderation session safety — v213 (22 November 2026)

**Finding:** unlike Group Edit/Delete (v207), member actions `Make/Remove admin`, `Remove member`, `Allow rejoin` and `Removed members` had unscoped busy state, unguarded async completion and a native **Remove member?** confirmation that could dispatch after A → B → A or account switch. A former group's response could alter the current member directory, close the wrong profile or unlock another moderation action.

- **Owner-scoped member mutation:** `memberActionLock213.ts` implements a synchronous lock keyed by the existing v207 mutation revision. Same-frame rapid actions are blocked immediately; an old callback never releases the new chat's in-flight action. Visible busy status is also revision scoped, so a former group cannot leave the new group's controls disabled.
- **Admin role:** require a verified member from the loaded activity directory and `canAssignGroupAdmin107` before the existing authorized PUT. Check ownership before fetching the updated directory and again before applying it; old errors are silent.
- **Remove member:** capture the revision when the destructive native Alert opens, and verify it **inside the confirmation** before DELETE. Late results change only the originating group, and close the profile only if that same member remains selected. All error and cleanup paths check ownership.
- **Removed directory:** only the latest request for the active revision can apply rows/errors/spinner completion. Background and account changes invalidate older requests; scope-reset also clears an obsolete loading spinner.
- **Allow rejoin:** only the organizer and a user from the authenticated removed-members list may invoke the existing POST. A confirmed rejoin increments the removed-list read ticket so a slower GET cannot make the restored member reappear as removed. No automatic retry is introduced.
- **Coverage:** new `mobile/tests/memberMutationScope213.test.mjs` (**19 cases**) plus pure `mobile/memberActionLock213.ts`; older v107 UI and SQL permission tests remain intact. **26/26 isolated helper/runtime and static integration checks passed**. A standalone copy of the committed helper was also executed with **Node 22 `--experimental-strip-types` (4/4 tests PASS)** and compiled using **strict `tsc --noEmit` (PASS)**. These standalone checks are not a full React Native compilation or execution of the 19 committed integration test cases.

**Verification status:** all changes are on draft PR #58, not `main`. Full CI still requires a GitHub-hosted runner or the established Windows verification script; do not mark Group Chat Experience complete or request an Expo QR yet.


## Scoped member directory and sender nicknames — v214 (22 November 2026)

**Finding:** `ChatScreen` retained the previous group's `members`, `selectedMemberId`, `membersOpen` and `currentNames` state across initial renders of a different group. Its 20-second nickname refresh listened to `userId` and `chat.closes_at`, but **not `activityId` or `authToken`**, so same-account A → B navigation could keep displaying group A's live nickname mapping and apply A's late directory results in B.

- Added pure `mobile/memberViewScope214.ts` with a generic render-time member state mask. The member-list rows, open/closed state, currently selected profile, and refreshed nickname mapping are now tagged with a monotonically increasing group/account/token/foreground revision.
- **No first-frame member flash:** new conversation renders its Members panel closed, verified directory empty, and profile selection unset. No old group data is displayed before React's cleanup effect runs, including A → B → A.
- **Authenticated member directory lifetime:** `openMembers` captures the request owner revision, and checks it as well as the existing generation counter before applying success/error/loading completion. Old results cannot overwrite the current group or dismiss the wrong member profile. Unmount invalidates the member owner.
- **Sender name refresh:** restarts when activity/account/token/foreground changes, using the existing authorized members API and 20-second cadence. Both pre-request and post-response checks reject a stale owner; the verified sender-name stored on the message remains the existing fallback while the current group's directory loads.
- **Member management:** v213 admin/remove/rejoin actions continue to consume only the current render-scoped directory and trusted organizer rights; no new API or expanded permissions.
- **Coverage:** new `mobile/tests/memberViewScope214.test.mjs` (**17 committed scenarios**) and updates to `activityPeople67.test.mjs` to preserve member-fetch and current Members button UX assertions. Scanned **121 direct string expectations** across eight member/name/profile test files against the current group screen: no remaining literal mismatch.
- **Executed locally:** standalone copy of the exact v214 helper under Node 22 `--experimental-strip-types` passed **8/8 runtime tests**, and its strict `tsc --noEmit` compilation passed. This does **not** verify the full React Native app or execute all 17 repository integration cases; GitHub Actions runners remain the full-suite blocker.

Keep draft PR #58 unmerged and defer the Expo QR until the integrated mobile check and native acceptance gate is actually passed.


## Save Message: session-safe one-tap feedback — v215 (22 November 2026)

**Finding:** **Save message** relied on React busy state alone. A rapid second tap before React rerender could issue an unintended duplicate POST; a pending spinner from the previous group could also be shown until effect cleanup.

- Pure `groupSaveLock215.ts` gives each Save a synchronous ref lock tagged with the current mutation revision and message ID. Former group A cannot unlock B, even when navigating A → B → A.
- The `Saving…` state is masked by the current activity/account/foreground revision at render time. Existing authorization, copyability rules, server-confirmed saved ID, alerts and no-retry behavior are preserved.
- Added `mobile/tests/groupSaveScope215.test.mjs` (14 unit and source checks). A separately executed copy of the pure helper passed **6/6 Node 22 runtime checks** and **strict standalone TypeScript compilation**. Full repository tests and React Native/iPhone acceptance are **not yet verified**.

Draft PR #58 stays unmerged. No Expo QR until the integrated Windows/iPhone milestone.


## Group Edit / Delete safety and draft isolation — v216 (22 November 2026)

**Finding:** group Edit and Delete shared a React-only `editBusy` flag. Rapid repeated Save/Confirm actions could dispatch overlapping requests before the next render, and the previous group's edit text could appear on the first frame of another group before effect cleanup.

- Added `groupMutationScope216.ts`: both Edit and Delete acquire one synchronous ref lock before PATCH/DELETE. Lock ownership includes the current mutation revision, action and message ID, so late results cannot release another action in B or a revisited A.
- A late native destructive confirmation now rechecks the session, the live ACTIVE chat status and the shared lock before dispatch. The backend still enforces all permissions.
- Group edit message and typed text now carry the group's monotonically increasing send-owner revision and are masked at render time. The original unsent message draft stays independent; backgrounding expires the mutation lock without clearing typed edit text.
- Added `mobile/tests/groupMutationScope216.test.mjs` (17 focused regression cases), and updated older v207 source assertions to the new scoped lock. Full repository mobile TypeScript/tests and native iPhone acceptance **remain unverified** until executed.

Work continues on draft PR #58, not `main`. Expo QR waits until a substantial verified milestone.


## Group Reply selection: no first-frame cross-chat quote — v217 (22 November 2026)

**Finding:** the selected group reply was stored in unscoped React state, cleared only by a group-change effect. On the first render after navigating A → B or A → B → A, the former group's quote or unavailable-reply banner could briefly appear. A callback from a stale gesture or native context menu could also set Reply or initiate Send after navigation.

- New pure `groupReplyScope217.ts` masks the selected Reply at render time using the monotonically increasing chat send-owner revision. A stale A quote cannot reappear in B or newly revisited A.
- The Reply setter verifies both the group send revision and foreground mutation revision before applying a selection; replies cannot be opened by stale callbacks. Unselect remains allowed for current-session cleanup.
- The Send handler checks the same current epochs before clearing draft or dispatching a POST, and existing v200 server-confirmed reply-target validation remains unchanged. No automatic retry, backend permission change or invented quote data.
- Added `mobile/tests/groupReplyScope217.test.mjs` with **14 scenarios**. Full React Native compilation, all committed tests and iPhone UX remain pending a local Windows/device verification or working CI runners.

Draft PR #58 remains unmerged. QR stays deferred to a substantial verified milestone.

**Executed isolated verification (v217):** a local copy of the committed pure helper passed **14/14 Node 22.16 strip-types runtime checks**; standalone `tsc --noEmit --strict` passed with TypeScript 5.8.3. These are **not** the committed 14 integration test scenarios, nor proof that the full React Native project compiles. Both GitHub Actions workflows for commit `d589705` failed with **zero job steps**, so an actual integrated CI result and iPhone review remain outstanding.


## Group reactions and context menu: session-owned interactions — v218 (22 November 2026)

**Finding:** the old reaction boolean and effect-based reset could leave old busy state visible on the first frame of another group or clear a newer request. The long-press menu was identified only by reusable activity/account/token strings; A → B → A could momentarily revive an old menu before cleanup.

- Added `groupReactionSession218.ts`: synchronous lock owned by reaction revision and message ID; old completion cannot release new operation. Revision captures group/account/JWT, foreground and ACTIVE/READ_ONLY status. Row and menu reaction eligibility share the current in-flight state, and prior failure/busy indicators are masked at render time.
- Action menu uses the current mutation-owner revision to hide old message data before effects, including A → B → A and backgrounding. Stale native popup dismiss/forward/copy and long-press callbacks are scoped to their originating session. Existing server authorization and message permissions remain unchanged.
- Added `mobile/tests/groupReactionSession218.test.mjs` (21 focused tests) and adjusted older source assertions to preserve their original behavioral intent. Full React Native app, existing mobile test suite, and iPhone acceptance are **not yet verified**.

Draft PR #58 remains unmerged. QR stays deferred to a substantial verified milestone.

**Executed isolated verification (v218):** a local byte-for-byte copy of the pure `groupReactionSession218.ts` helper passed **14/14 Node 22.16 `--experimental-strip-types` checks**, and standalone `tsc --noEmit --strict` with TypeScript 5.8.3 passed. These are not the 21 committed integration scenarios or a full React Native build. For the current branch head, GitHub Actions `Mobile checks` and `ActivityMap checks` failed with **zero executed steps in every job**, so no claim of CI green or iPhone acceptance is made. Legacy test assertions were updated to current implementation names; all mobile tests still require an actual runner.


## Verified member profile isolation — v219 (22 November 2026)

**Finding:** member directory/nickname scope was protected in v214, but member bio/avatar, friendship status/loading/errors, and asynchronous friend/block actions still used unscoped local React state. A fast profile pager, A → B → A group switch, or foreground/account change could briefly render old member details or apply a late response. A double tap on a friend action could issue duplicate writes before rerender.

- Added `memberProfileScope219.ts`: render-time member profile visibility bound to a revision generated from the authenticated group directory and selected verified member ID. Bio/avatar/friendship state shows a safe empty placeholder immediately on any revision change.
- Both member bio and friendship fetches apply results only to the exact still-active member epoch; old loading/error/finally callbacks are ignored. No new identity lookup or server permission.
- Friend requests and block/unblock share a synchronous member-owned request lock, preventing overlapping actions. Old requests cannot unlock new member controls or surface stale errors. Reports and the Message-friend callback verify current member scope before dispatch.
- Updated legacy friendship source assertions and added `mobile/tests/memberProfileScope219.test.mjs` (20 cases). Full npm test/typecheck, backend integration and iPhone verification remain pending; GitHub Actions runner still fails before executing any steps.

Keep draft PR #58 unmerged and do not issue a QR before an integrated verification milestone.

**v219 follow-up — friendship GET/write ordering:** a confirmed friend request or block/unblock now invalidates any in-flight friendship status GET (including its error/loading cleanup). A late status response cannot overwrite a newer user action in the same profile. Three further regression cases were added, bringing the new v219 test file to **23 scenarios**; full repository execution remains outstanding.

**Executed isolated verification (v219):** a standalone copy of `memberProfileScope219.ts` was tested with **Node 22.16 `--experimental-strip-types`: 15/15 isolated runtime checks PASS**, and compiled with **TypeScript 5.8.3 `tsc --noEmit --strict --target es2020`: PASS**. This does *not* execute the 23 committed source/integration tests or compile the whole Expo app. Both CI workflows for commit `a12ec9b` failed with **zero executed job steps**, including mobile, API and database jobs. Continue to require an integrated Windows run and physical iPhone UX acceptance before releasing or showing the milestone QR.


## Acknowledged reactions across both group entry points — v220 (22 November 2026)

**Integration finding:** the group reaction endpoint is a toggle. Both `App.tsx` and `JoinedChatPanel.tsx` previously coupled the POST and its follow-up history GET. In My Events, a successful POST followed by failed GET was incorrectly shown as `Reaction could not be saved. Please retry.`, so the next tap could *undo* the reaction. On the main App route, a history refresh failure could trigger a false global error despite POST acknowledgement.

- Added `mobile/reactionWriteAndRefresh220.ts` and integrated it into **both real entry points**. The toggle POST is performed exactly once, synchronously. Only a failed POST is treated as an action failure. A failed follow-up GET is best-effort; normal authenticated polling refreshes history.
- Refresh writes back only while the original group+account session still owns the screen, and never on A → B → A or background. All backend authorization and v218 same-frame reaction lock remain intact.
- Added `mobile/tests/reactionWriteAndRefresh220.test.mjs` (15 cases) including a confirmed POST with broken GET, denied POST, late GET after group switch, non-retry and both entry point wiring. Updated v204 source assertions to the acknowledged-write helper.
- **Release gate stays blocked** until the full Expo TypeScript/test suite and physical device journey are executed; GitHub Actions previously failed before running job steps. PR #58 remains draft and no QR is requested yet.

**Actually executed isolated verification (v220):** the new pure `reactionWriteAndRefresh220.ts` helper passed **12/12 Node v22.16.0 runtime tests** using `--experimental-strip-types` with delayed writes, failed writes, failed refresh, A → B → A and no retry. Standalone strict TypeScript compilation with **tsc 5.8.3** also passed. The committed integration/source suite contains 15 additional tests but **has not been executed in full**. For v220 commit `f130006`, GitHub Actions `Mobile checks` and `ActivityMap checks` both failed with **0 steps** in every job; cannot certify full mobile typecheck, backend/database checks, or device acceptance. Keep draft PR #58 unmerged and defer Expo QR.


## Ordered history GETs and confirmed writes — v221 (22 November 2026)

Integration bug: a slower GET (reaction refresh or 2-second poll) could overwrite a newer accepted history snapshot, or erase a confirmed Send, Edit, Delete or emoji reaction from local display. Both authenticated group entry points were affected.

- New pure `mobile/groupHistoryClock221.ts` tracks current group/account/foreground epoch, GET start order, last accepted GET, and a barrier for confirmed writes. A stale GET cannot overwrite newer accepted data; after a write, an earlier GET cannot erase that result. Fresh subsequent GETs remain allowed.
- Wired polling and reaction fetches in both `App.tsx` and `JoinedChatPanel.tsx` through the shared ordered clock. Confirmed Send/Edit/Delete/media/reaction actions invalidate earlier GETs; old App send callbacks also verify the captured history epoch before updating state. Backend authorization and no-retry semantics remain unchanged.
- Added `mobile/tests/groupHistoryClock221.test.mjs` (18 scenarios) and updated v220 integration source assertions for clock-wrapped GETs.
- **Release is not verified:** GitHub Actions still fails before job steps and no full Expo mobile tests or device milestone has been completed. PR #58 stays draft/unmerged and Expo QR is deliberately deferred.

**Executed isolated verification (v221):** A byte-for-byte copy of the committed pure `mobile/groupHistoryClock221.ts` was checked by Git blob SHA (`af8c4a75702ab5947735e43d785c995564dfd58d`) and passed **18/18 real Node v22.16.0 runtime tests** via `node --experimental-strip-types --test`. Standalone **TypeScript 5.8.3 `tsc --noEmit --strict --target es2022 --module esnext` PASS**. These 18 local unit checks are separate from the 18 committed source/integration tests, which have not run as a full suite. The latest CI workflows for `60f484a` completed with failure **before any job step ran**, across mobile, API and database jobs; job logs unavailable. CI is blocked, not proven to contain a test failure. Full Expo app typecheck, backend tests and iPhone UX acceptance remain pending. Do not merge PR or send milestone QR.


## Authorization independent of history response ordering — v222 (22 November 2026)

**Security regression in v221:** `JoinedChatPanel` updated the verified chat access status only when `applyHistoryRead221(ticket,rows)` accepted the messages GET. After a confirmed local Send/Reply/reaction, the write barrier can correctly reject an earlier GET, but that must *not* suppress the verified transition from `ACTIVE` to `READ_ONLY`. The result could otherwise leave a stale writable chat screen.

- `JoinedChatPanel` now separately applies verified `setChat(access)` and attempts the ordered history update. The authorized session check and validation of `ACTIVE` / `READ_ONLY` remain prerequisites, and denied access still clears private history.
- Updated v221 source assertions and added `mobile/tests/groupAccessHistory222.test.mjs` with 10 cases: read-only after a confirmed write, stale GET rejection, A → B → A, authorized session, access-loss cleanup, both entry points and TSX parsing.
- The independent GitHub Actions blocker persists: previous runs completed before any steps and logs returned missing objects. This does not certify a mobile test failure or success. **Do not merge draft PR #58 or issue milestone QR** until real integrated tests and device checks pass.

**Executed isolated verification (v222):** In a local Node v22.16.0 environment, **8/8 runtime checks passed** for permission transitions across stale write-barrier GETs, A → B → A, refreshed history and malformed tickets, importing the unchanged `groupHistoryClock221.ts` helper verified in v221. Standalone `tsc --noEmit --strict` for that helper passed. These do **not** execute the 10 newly committed integration/source tests or the complete mobile test suite. Corrected a pre-v221 static assertion in `reactionWriteAndRefresh220.test.mjs` that expected an obsolete formatting of App's session gate. Current GitHub Actions attempts still fail with zero job steps (all workflows/jobs); missing logs and the absence of runner execution mean a root cause in TypeScript, npm dependencies, or backend is **not established**. Existing `scripts/verify_windows.ps1 -MobileOnly -SkipInstall` is the full Windows mobile fallback when device/milestone validation begins. No QR yet.


## History revocation and braced writes — v223 (22 November 2026)

**Critical bug found in v221's My Events handlers:** the `if(currentGroupSend202(...))` in four Send/Edit/Delete/attachment handlers lacked braces. Only the history barrier was guarded; `setMessages(...)` was always executed, allowing a late response from a switched-away group to overwrite its replacement. This is corrected in all four handlers with nested checks of both the group owner and the captured history epoch.

A separate access-revocation gap was also closed: `revokeGroupHistory223()` advances the history revision and clears its GET tickets when server access is denied, when Explore chat verification fails, when the user leaves or switches events, or on account clearing. Old reaction GETs and pending writes are now incapable of re-populating private history after it was cleared. Freshly authorized sessions can still load normally. The My Events reaction failure alert is revision-scoped as well.

Added `mobile/tests/groupHistoryRevocation223.test.mjs` (15 regression cases, including a TypeScript AST test that proves `setMessages` is inside both braced guards) and updated outdated v204 reaction assertions to verify the current integration. This does not add endpoints or retry writes. Draft PR #58 remains unmerged; GitHub Actions is still blocked before job steps, and full app tests / iPhone milestone remain unverified.

**Executed isolated verification (v223):** Verified the pure `groupHistoryClock221.ts` in a local Node v22.16 environment against its exact Git blob (`caca5a1e656ebe1afd78d85371f9c206e2ffd5f1`). **15/15 standalone runtime tests PASS** (`node --experimental-strip-types --test`) for GET invalidation, revoked-account transitions, newer snapshots and fresh reauthorization; standalone `tsc --noEmit --strict --target es2022 --module esnext` **PASS**. The 15 committed test scenarios, including AST-based assertion over full `JoinedChatPanel.tsx`, still require the actual mobile test runner. No full Expo compile or device validation is claimed.


## Forward response lifetime / chat history integration — v224 (22 November 2026)

**Confirmed UI bug:** the authenticated group Forward path in `App.tsx` appended a successful message directly into `messages` when `selectedEventId.current===target.id&&chatOpen`, without checking the group chat's open/close revision or the history revocation epoch. Thus A → closed/B → A while the POST was in flight could re-insert an old response after the previously loaded private history was cleared. It also lacked the v221 history write barrier, so an older GET could undo the new forwarded bubble.

- Added `mobile/groupForwardSurface224.ts`: strict pure predicate that only allows immediate local display in the *same* currently open destination group with unchanged chatMediaOwner211 and historyClock221 revisions. The original authenticated POST still completes once for any verified destination. Inactive destination history remains fetched by normal server polling; the inbox refresh remains unconditional after confirmation.
- On a match, the forwarding reply now raises `noteHistoryWrite221()` before adding the unique confirmed message. No new backend endpoint, retry, or storage is introduced. Closing/reopening, foreground changes, logout, revocation and A → B → A all block stale UI insertion.
- Updated two legacy My Events tests that had obsolete string assertions from old refresh and read-position implementations. Added `mobile/tests/groupForwardSurface224.test.mjs` with **16 committed scenarios** (pure unit cases and wiring/source assertions).
- Full `npm test`, `npm run typecheck`, and physical-phone checks remain outstanding while GitHub Actions fails before executing any steps. PR #58 must remain Draft/unmerged; no QR until a confirmed integrated milestone.

**Executed isolated verification (v224):** The exact committed `mobile/groupForwardSurface224.ts` helper was copied locally, and its Git object SHA verified as `165246120e0fff0ed477713a4a76c7c0309a7809` (matching the repository blob). It passed **15/15 real Node 22.16.0 runtime checks** via `node --experimental-strip-types --test`, covering destination mismatch, closed/reopened group, account/session revision, permission-history revocation, malformed identifiers and nonmutation. Standalone **tsc 5.8.3 `--noEmit --strict --target es2022 --module esnext` passed**. The 16 committed `mobile/tests/groupForwardSurface224.test.mjs` source/integration cases and the full Expo suite **have not** been executed as a whole. GitHub Actions on commit `78b887e` is still reported as failing before job steps; no iPhone QR or release sign-off is authorized.


## Offline chat recovery without losing verified history — v225 (22 November 2026)

**Real UX regression:** Explore's 2-second activity/chat poll cleared `chat` and `messages` for *every* catch, including a temporary timeout or HTTP 5xx. Thus a brief Render outage made a confirmed group conversation disappear, even though authorization had not actually been revoked. My Events already had the safer read-only-on-transient behavior.

- New pure `mobile/groupRefreshRecovery225.ts` classifies known authentication/membership loss (401/403/404/410 and the shared API's `Please sign in again.`) versus temporary network/5xx/429/unknown failures. It never turns a denied error into successful access.
- Explore applies this shared policy in **both chat-access/history and activity/participation polling failures**: confirmed denial calls `revokeHistory223()` and clears private rows; temporary errors keep only the *previously verified* history and downgrade its chat to `READ_ONLY` with a connection notice. Existing source/group epoch checks remain. If there is no previous verified chat, no offline history is created. A subsequent successful authorized poll replaces the read-only status with the real server status.
- Updated legacy v223 source assertions (now one central revocation branch) and added `mobile/tests/groupRefreshRecovery225.test.mjs` (**23 cases**) covering the 401/403/404/410 security boundary, 500/503/429/timeout behavior, read-only preservation, session/epoch wiring, and both JSX/TS syntax trees.
- **Isolated verification:** exact pure helper file content was executed in local Node 22.16.0 **17/17 tests PASS** and compiled with strict TypeScript 5.8.3 **PASS** before integration. The committed integration/source cases and full Expo build remain **unexecuted** due to the GitHub Actions zero-step runner blocker. PR #58 remains Draft; no QR/device milestone yet.


## Re-authentication of same event across navigations — v226 (22 November 2026)

**Regression found:** Explore's polling callbacks checked `selectedEventId.current===id` and the account's session generation, but could still accept the *same* activity ID after the user closed/reopened that group or access was revoked. `revokeHistory223` had already advanced the private history revision, yet successful old `chat-access` results could still call `setChat(access)` independently of accepted history, re-enabling stale `ACTIVE` UI. Old timeouts could also downgrade a newly verified chat.

- Each `refresh()` now captures its `historyRevision226` **before** the first API request. Responses must still own that revision before applying participation/selected activity state, before starting the messages GET after chat-access, when accepting the verified access status, and in both failure branches.
- The asynchronous React access setter additionally checks the captured revision when applying its queued state update, so a revoked or reopened group is not re-enabled by a previously authenticated callback. New fresh polls for the new epoch still succeed. Access status remains independent of the chronological messages GET ticket (v222).
- The v225 failure handler now receives the captured revision instead of reading the **new** revision in the catch, preventing a stale timeout from changing the newly opened group. Confirmed 401/403/404/410 still clear history, and temporary network errors still produce read-only state only for the current verified session.
- Added `mobile/tests/exploreAccessEpoch226.test.mjs` with 15 scenarios spanning same-id reopen, A→B→A, stale success and stale error, permission revocation and integration-source checks. Updated v225 and v222 legacy assertions to match the epoch-guarded setter. No new endpoint or automatic retries.
- Full Expo typecheck/test suite, backend CI and device UX remain pending while GitHub Actions jobs fail before any step. Keep PR #58 Draft and do not send QR yet.

**Executed isolated verification (v226):** Twelve standalone **Node v22.16.0 tests passed (12/12)** against the unchanged `mobile/groupHistoryClock221.ts` helper (Git blob SHA `caca5a1e656ebe1afd78d85371f9c206e2ffd5f1`), including same-ID A→closed→A, A→B→A, token/foreground changes, late permission failure, timeouts, and confirmed-write barriers. Standalone `tsc 5.8.3 --noEmit --strict` passed. Programmatic checks against the newly committed `App.tsx` verified the early capture, both pre-GET guards, guarded permission setter, and both failure branches. The **15 committed v226 tests are not claimed as run**, and neither is the complete mobile/Expo test suite. GitHub Actions runs `45033039977` (mobile) and `45033040014` (ActivityMap) failed with **zero executed steps** in every job; this is still an independent CI provisioning blocker, not proof of an application test failure. Draft PR #58 remains unmerged; do not send QR yet.


## Safe chat reopen and immediate access revalidation — v227 (23 November 2026)

**UX/security gap:** the Explore history clock did not distinguish an open versus closed group view, and its two-second refresh effect did not restart when the same event was reopened. A previously verified `ACTIVE` status could appear immediately before the next server access check. The timestamp/generation guard fixed in v226 also needs an open/closed session boundary.

- `historyScope221` now includes the chatOpen state; the polling effect depends on `chatOpen` and also runs when the chat is visible from a non-Explore originating tab. Old GET results from closed/open A or A→B→A become stale.
- New `openExploreChat227()` centralizes entry from activity details, the People shortcut and Back-to-chat. It revokes pending callbacks **synchronously** and downgrades the previously verified chat from ACTIVE to READ_ONLY with an explicit re-verification notice before setting the view open. Already verified message history stays visible for a smooth transition, but the composer remains disabled until authenticated access and history refresh succeed; known denial still purges it.
- Added `pauseGroupChatUntilVerified227` to the existing pure recovery helper, without new endpoints, async retry, or persisted tokens. New `mobile/tests/groupChatReopen227.test.mjs` (16 scenarios) checks session transitions, safe read-only display, all entry routes and TSX syntax. Repaired a broken v223 legacy source test that still sliced only `async refresh()`, missing the relocated central denial handler introduced in v225.
- Integrated mobile suite and device acceptance remain unverified while GitHub Actions jobs fail with zero steps; PR #58 stays Draft and unmerged. Do not send Expo QR until a confirmed milestone.

**Executed isolated verification (v227):** Exact committed `mobile/groupRefreshRecovery225.ts` blob `dbfb7b1231ab55420ce414a7b43688956758899a` was copied to local Node 22.16.0 environment and Git hash-verified. **18/18 isolated runtime tests PASS** with `node --experimental-strip-types --test` (reopen pause, read-only preservation, unchanged chat ID/expiry, event-end notice, 401/403/404/410 denial, transient 503/timeout, idempotency); standalone **tsc 5.8.3 --noEmit --strict PASS**. GitHub source integration checks confirmed the same-activity open/closed epoch, immediate refresh dependency, all 3 chat entry points, and centralized v223 legacy permission test fix. The 16 newly committed source/integration test cases and the full Expo test/typecheck suite **have not been run** as a whole. Latest GitHub Actions runs `45104708376` and `45104708411` failed before any step in every job (API, database, mobile). PR #58 remains Draft and unmerged. No Expo QR yet.


## Forward read-only consistency and legacy test migration — v228 (23 November 2026)

**Behavior corrected:** v227 temporarily locks the normal group Send composer during fresh authorization, but Forward has its own authenticated POST in `App.sendForwardText`. Forwarding to the currently selected group while it is `READ_ONLY` or unverified must follow the same rule. The new `mayForwardToCurrentGroup228` blocks that local write before dispatch. For a different destination, the server remains the actual membership/status authority, and the existing forwarding API is unchanged.

**Test infrastructure regression fixed:** the old `activityDetails.test.mjs`, `postJoinChat97.test.mjs`, and `chatEventPreview99.test.mjs` each expected the removed direct `onOpenChat={() => setChatOpen(true)}`. The v227 entry path is deliberately `onOpenChat={openExploreChat227}`, which invalidates pending history and forces access verification. Updated all three source assertions to expect the safer route.

Added `mobile/tests/groupForwardGuard228.test.mjs` with 13 scenarios covering same-group ACTIVE/READ_ONLY/unverified, different destination, precise POST placement, unchanged private forwarding, three legacy contract migrations, and TypeScript/TSX parse checks. No network, token storage, new endpoint or automatic retries were added. Full Expo CI and device acceptance remain blocked independently (GitHub Actions jobs fail before steps). PR #58 stays Draft; no QR yet.

**Executed isolated verification (v228):** Local Node v22.16.0 ran **13/13 actual runtime checks PASS** against the exact, byte-matched `mobile/groupForwardGuard228.ts` source (Git blob SHA `cfa107550c68b93d9f3bc06dc40959f775478e86`), including same/other group, READ_ONLY, unknown status, malformed values and a deterministic repeated-call case. Standalone TypeScript 5.8.3 strict compilation **PASS**. GitHub integration/source checks verified the guard executes before the existing group Forward POST; there is still exactly one group POST and the private forwarding route is unchanged. All three legacy navigation assertions were updated and their new source verified. **The 13 committed v228 test cases were not executed as a complete mobile suite**, nor was the Expo application typechecked end-to-end. These remain blocked by GitHub Actions runners currently failing before any job steps; do not merge PR #58 or send milestone QR yet.


## Foreground-resume authorization masking — v229 (23 November 2026)

**Important gap fixed:** v227 re-verifies on *manual* group reopen, but a group already on screen could still retain the old React `chat.status='ACTIVE'` during the first render after the app returned from background. The history clock advanced with foreground/background, but nothing masked the composer until the asynchronous GET or React effect completed. A stale callback could also invoke Send/Edit/Delete/media/reaction, and Forward checked raw `chat.status` instead of verified current access.

- New pure `mobile/groupChatAuthEpoch229.ts` provides a safe revision equality check without storing credentials. App holds only `verifiedGroupHistoryRevision229` (integer or null), set **only after validated authenticated access AND messages GET** for the current history revision. A scope change, revocation or transient failure immediately invalidates this write permission.
- Render-time `verifiedChat229` passes a **READ_ONLY** view to ChatScreen and Activity Details whenever this revision is no longer verified. This prevents an ACTIVE composer flash on foreground resume, A→B→A or same-event reopen. Existing confirmed history is not wiped by background or transient outages.
- Main Explore Send, Reply, Edit, Delete, attachment, media and reaction functions all check live authorization revision before starting network writes. Forward to the currently selected group uses verified visible status rather than raw cached status. Successful current-epoch access refresh restores server-reported ACTIVE/READ_ONLY, and bad access/status/history payloads never grant writable access.
- Added `mobile/tests/groupChatAuthEpoch229.test.mjs` with **19 test scenarios** (pure clock behavior, UI and mutation wiring, malformed epochs, TS/TSX parsing). Updated v97 and v228 static integration assertions for the verified chat status path. No new API or retry behavior, no new credential storage. PR #58 stays Draft and unmerged until full mobile checks can execute; Actions jobs currently fail with zero steps and missing log blobs.

**Executed isolated verification (v229):** Exact `mobile/groupChatAuthEpoch229.ts` source was run locally against Node **v22.16.0** with **20/20 real isolated tests PASS** (`node --experimental-strip-types --test`), including foreground→background→foreground, reopen A, A→B→A, revocation, stale GET, invalid/unsafe epochs and same-epoch verification. Local `tsc 5.8.3 --noEmit --strict --target es2022 --module esnext` **PASS**. Verified exact Git blob SHAs for `groupChatAuthEpoch229.ts` (`bf9800fc1b8d4aa287a78e369f022200fa730aff`) and `groupHistoryClock221.ts` (`caca5a1e656ebe1afd78d85371f9c206e2ffd5f1`). GitHub source-level integration verification confirmed the epoch is assigned only after both validated authenticated responses, revoked on transient failures, used in rendering and all six write paths; original v97/v228 source assertions were migrated. **19 committed v229 tests, full mobile TypeScript/Expo build and device UX have not been executed as a complete suite.** GitHub Actions v229 runs `45107654031` and `45107654018` both failed with **zero executed steps per job**; their runner logs were unavailable (earlier jobs returned `BlobNotFound`). Exact root cause remains unknown and cannot be fixed responsibly by rewriting workflow logic without evidence. Draft PR #58 remains unmerged; do not send a milestone QR.


## My Events verified write sessions — v230 (23 November 2026)

Found an authorization-lifetime inconsistency with v229: the My Events Send/Reply, Edit, Delete and upload handlers checked a cached ACTIVE/chat loading state but not the current verified history revision, while reactions checked only the owner epoch. After foreground resume, access denial or a network failure there was a brief stale-closure window where a new write could be attempted. The backend remains authoritative, but the UI must not dispatch requests based on stale verification.

New `mobile/joinedChatAuthorization230.ts` requires the ACTIVE chat status, no loading/error, foreground and matching safe non-negative verified owner **and** history revision. `JoinedChatPanel` synchronously clears history write permission before every new verification cycle, on outages and on known denial; it restores permission only after successful authenticated chat-access + messages GET for that exact history epoch. All six entry paths now share the gate (Send, Edit, Delete, upload, media and reaction). Confirmed history remains visible but read-only during temporary outages; denied users' history is cleared. Added **20 test scenarios** in `mobile/tests/joinedChatAuthorization230.test.mjs`, updated v118/v222 source assertions. Full mobile tests and Expo device validation are still blocked by GitHub Actions jobs failing before any steps. PR #58 stays Draft, no QR.

**Executed isolated verification (v230):** Node **v22.16.0** executed **20/20 standalone runtime checks PASS** against the exact Git-committed `mobile/joinedChatAuthorization230.ts` source. The locally verified file has Git blob SHA `ae06ae93511f926647235630c96a5a81a37b5ce5`, matching the repository; `tsc 5.8.3 --noEmit --strict --target es2022 --module esnext` **PASS**. GitHub source integration checks confirmed all six My Events write paths use the new gate, verified history is marked only after validated access+messages, and v118/v222 legacy assertions are updated. **The 20 committed integration/source test cases and the full 262+ mobile suite were not executed as one runner**, nor was an Expo device build. GitHub Actions on commit `b7d4a1d` failed before any job steps in both the Mobile checks (`45108299126`) and ActivityMap checks (`45108299166`), so these failures do not establish application test results. Draft PR #58 remains unmerged; keep milestone QR withheld.


## Forward from visible My Events rather than stale Explore — v231 (23 November 2026)

The v228 Forward guard was checking `selectedEventId.current` even when the visible chat was `JoinedChatPanel` for another activity. Forward could wrongly use the old Explore group's READ_ONLY status or skip rechecking the current My Events group. The new pure `visibleGroupForward231` chooses the visible standalone group ahead of Explore. Only the actually open Explore group uses its locally verified status; forwarding into the actually open My Events group performs an authenticated `chat-access` preflight requiring ACTIVE before the existing single POST. The backend remains the final authority and other destinations receive no extra GET. A revision-scoped preflight cannot send after A-B-A, foreground changes, or group close/reopen. A confirmed forwarded message is only appended locally when Explore itself is the current view; My Events poll remains authoritative.

Added `mobile/tests/visibleGroupForward231.test.mjs` (22 cases), updated the prior v228 source assertion, and kept PR #58 Draft without merging. The exact pure helper passed 15/15 local Node 22.16.0 runtime tests and strict TypeScript 5.8.3 compilation; full mobile suite/device not yet verified because Actions jobs run 0 steps.

**v231 preflight tightening:** My Events' own send gate (v230) requires both authenticated `chat-access` and `messages` to succeed. The visible Joined-group Forward preflight now likewise requires the **same two existing GET responses** (ACTIVE access and an array of history messages) before the one POST. If either GET fails or returns invalid data, no group POST is attempted. Offscreen destinations still do not perform extra GETs; the unchanged server POST remains final authorization. Updated v231 source regression assertion accordingly. This does not confirm the full Expo suite.

**v231 GET-vs-POST test assertion fix:** the confirmed-Forward source test cases in v224, v228 and v231 previously counted occurrences of the group `/messages` URL. The new authenticated history preflight legitimately adds a second GET URL, so all three tests now count only the exact `POST {content}` call. A single group POST and zero automatic retries remain the required behavior; these source assertions are committed but have not been run as part of the complete mobile suite.


## Forward destination selection reliability and regression syntax — v232 (23 November 2026)

**User-visible bug fixed:** while the Forward modal was open, a chosen group or friend could disappear from the now-eligible destination list (e.g., activity ends, membership changes). The modal kept an old `chosen` object and left Confirm enabled, leading to a guaranteed error on tap. The new pure `currentForwardSelection232` derives the live selected destination from the *current filtered targets* by kind and ID; removed destinations instantly disable Confirm, visually deselect the row, and show a short instruction to choose another. A renamed destination displays the newest title. A search with no matches now says *No matching conversations* rather than suggesting there are no conversations at all. Duplicate-tap prevention, server authorization and exactly-one Send remain unchanged.

**Actual test breakage found:** the prior v231 migration inserted a literal newline in a single-quoted JavaScript assertion inside `mobile/tests/groupForwardGuard228.test.mjs`, making this test file syntactically invalid and guaranteeing a mobile suite failure once GitHub Actions could start. Replaced that assertion with separate source checks that do not depend on multiline quoted text; updated v1 Forward tests to inspect the live selection. Added `mobile/tests/forwardSelection232.test.mjs` with 18 tests, including TypeScript/TSX and the repaired JS test file syntax. No new API, native library or storage. PR #58 remains Draft and unmerged; full mobile CI remains blocked by zero-step runner failures.

**Executed isolated verification (v232):** A local Node **22.16.0** runtime harness ran **18/18 actual isolated tests PASS**, covering removed or renamed destinations, same ID across group/private, reordering, malformed IDs and repeated selection reconciliation. The tested `mobile/forwardSelection232.ts` is byte-identical to the committed helper: Git blob SHA `76bf4a564f4ec66f3f8c308648b4f20d7989fd04`. Standalone `tsc 5.8.3 --noEmit --strict --target es2022 --module esnext` **PASS**. GitHub source inspections confirmed the Confirm button, Send handler, selected item UI and caption use the resolved current destination; the invalid multiline test literal in `groupForwardGuard228.test.mjs` has been replaced. The 18 newly committed integration/source tests **have not run as a complete mobile suite**, and neither has end-to-end Expo typecheck/device verification. Fresh v232 Actions jobs `45110097201` (Mobile) and `45110097097` (API/database/mobile) once again failed with **0 executed steps**, independently of application tests. Possible causes of zero-step jobs include GitHub billing/usage limits or hosted-runner provisioning; no causal diagnosis is confirmed by available logs. PR #58 remains Draft, unmerged; no QR yet.


## Forward into completed, still-open group chats — v233 (23 November 2026)

**Cross-layer mismatch fixed:** the SQL `chat_access` and `send_message` functions allow ACTIVE chat access for both `ACTIVE` and `COMPLETED` events until their `end_at + 20h` cutoff (only `CANCELLED` events are READ_ONLY). The existing `chatWindow119` client helper and Chats inbox already mirrored this, but the Forward modal and App's Forward eligibility wrongly required `activity.status==='ACTIVE'`, preventing users from forwarding into a permitted recently completed activity.

The new pure `mobile/forwardGroupWindow233.ts` reuses `chatWindowOpen119` and accepts `ACTIVE` or `COMPLETED` before the exact cutoff, while denying `CANCELLED`, invalid dates, missing activities and expired chats. Both the Forward picker and App pre-POST eligibility use this same rule. The modal now re-evaluates available destinations every 15 seconds and also checks the **exact current clock at Send** to cover an expiration that occurs between refreshes. Existing v232 stale-selection handling disables Confirm when the target disappears; server RPC authorization is still authoritative. Private Forward and once-only POST are unchanged.

Added `mobile/tests/forwardGroupWindow233.test.mjs` (**23 committed cases**) and updated the legacy `messageForward.test.mjs` assertions. The exact helper was first tested with Node 22.16.0 (**20/20 actual isolated tests PASS**) and TypeScript 5.8.3 strict compilation (**PASS**). The full committed tests/Expo build remain pending because GitHub Actions jobs fail before steps; PR #58 remains Draft/unmerged, no QR before verified milestone.


## Dependency-free complete mobile-test syntax gate — v234 (23 November 2026)

**Actual test-suite blocker fixed:** a prior `groupMutationScope207.test.mjs` title used an unescaped apostrophe in `group's` inside a single-quoted JavaScript string, so Node could not parse the test file at all (`SyntaxError: missing ) after argument list`). Corrected its literal without changing the assertions. A GitHub-backed static parse audit inspected **49 selected chat/forward/group test modules**; 48 passed and this was the one discovered syntax failure.

Added `scripts/check_mobile_test_syntax.cjs` — a zero-dependency Node 22 tool that scans **every `mobile/tests/*.test.mjs`** using the real `node --check` parser (not regex inference), fails closed on missing/empty test folders and prints the exact file plus Node syntax error. Exposed as `npm run test:syntax` in `mobile/package.json`, and installed as the **first code-check step after Node setup** in both Mobile checks and ActivityMap checks' mobile job, ahead of dependency installation. On a local Windows checkout: from the repository root, run `node scripts/check_mobile_test_syntax.cjs`, or from `mobile\`, run `npm run test:syntax`. The script was run against a valid fixture, a deliberately invalid apostrophe fixture (correctly failed), and the corrected fixture (passed). Exact-source SHA verified before commit.

This is an actionable preflight for later CI/device milestones, **not a claim that all 270 tests or the Expo build passed**. Current GitHub Actions jobs still fail with zero steps / missing logs before runner execution, so full-suite and device acceptance remain pending. PR #58 stays Draft, never merge to main; withhold QR.

## Dependency-free navigation smoke test and full test-source audit — v235 (23 November 2026)

**Confirmed regression fixed:** `mobile/tests/joinedChatNavigation.test.mjs` still asserted that the My Events panel must contain the obsolete inline `chat.status !== 'ACTIVE'` Send gate. v230 intentionally replaced that with `joinedWritesVerified230()`, which checks both the verified owner epoch and history revision. Executing the unchanged four source contracts against current GitHub files reproduced **3 PASS / 1 FAIL**; the failure was the stale read-only assertion. Updated the test to assert the safe current gate, and added a fifth source contract confirming **all six** mutation paths (Send, Edit, Delete, upload, media, reaction) call it. Replaying the revised assertions against the same current source yielded **5/5 PASS** in an isolated JavaScript source-test harness.

**Complete static syntax audit:** examined the contents of all **270 `mobile/tests/*.test.mjs` files** at branch head using the JavaScript parser after removing import declarations (required by the isolated execution environment). All 270 parsed. This is a syntax-only source audit; it is *not* a full `node --check`, full `npm test`, Expo typecheck or device acceptance. The genuine Node `--check` coverage is separately installed as `npm run test:syntax` from v234 and must still run in a checked-out repository.

**CI improvement:** new `npm run test:smoke` runs the real dependency-free `joinedChatNavigation.test.mjs` using Node's built-in test runner. Both Mobile checks and ActivityMap checks' mobile job invoke it immediately after the v234 syntax gate and **before `npm ci`**. No new package dependency, service, credentials or API. If hosted Actions runners become available, this should catch navigation/access regressions early before dependency installation. GitHub Actions is still failing with zero executed steps, so the smoke job has **not** completed in hosted CI. Keep PR #58 Draft/unmerged and withhold Expo QR until an integrated milestone is confirmed.

## Group message comfort and keyboard-safe Forward — v236 (23 November 2026)

A focused UX hardening pass updated the **Forward message** sheet and the separate **My Events group chat** connection/retry fallback to ActivityMap's own charcoal/indigo palette. This removes the bright white visual jump between an otherwise dark group conversation and these adjacent messaging surfaces. Forward destinations, selection, preview, warning, empty state, confirmation and retry text use readable contrasting colors; Cancel, destination rows and Send retain touch-friendly minimum sizes.

The Forward sheet now wraps its layout in React Native `KeyboardAvoidingView` with `padding` on iOS. This is intended to keep the footer accessible while searching destinations with the keyboard; the resulting actual iPhone geometry **still requires physical device verification**. Existing explicit Send, revalidated group cutoff, current filtered selection, one-in-flight Forward request, duplicate warning and authorized API remain unchanged. The My Events chat still checks server access and messages before displaying history or permitting writes.

Added `mobile/tests/groupChatComfort236.test.mjs` (6 targeted source/TSX checks). **No claim of complete RN typecheck, executed full suite or native keyboard acceptance:** GitHub Actions jobs still finish without steps. Keep draft PR #58 unmerged and do not request an Expo QR for this incremental UX pass.

## Group-history viewport isolation — v237 (23 November 2026)

**Issue:** React may reuse `ChatScreen` when the authenticated event changes. Its `nearBottom` and FlatList native scroll position were previously not reset with conversation identity, while the old Latest/unread indicator was still stored in unscoped React state. Switching from an old group's earlier history to a new chat could therefore open the new conversation at the wrong position or momentarily show the old group's Latest/unread UI.

**Change:** A render-time viewport revision now tracks event, account and auth session. Changes reset the bottom-follow flag and last content height *before* a new list is mounted. FlatList is keyed by the **revision number**, never a token, so its native scroll offset is recreated for the new conversation. Latest and incoming-count displays are revision-scoped and hidden on the first new render. Native scroll, resize and layout events from a previous list cannot affect the new revision. Existing manual history reading, Reply jumps, latest-follow and send permissions are retained.

**Coverage:** `groupViewportScope237.ts` and `groupViewportScope237.test.mjs` with twelve targeted runtime/source/TSX tests, plus updated legacy viewport assertion. An in-memory source audit verified the expected wiring and the existing safeguards, but full Node suite, React Native typecheck and physical iPhone acceptance are still pending (GitHub Actions runners have not executed steps). Keep draft PR #58 unmerged and request no per-iteration Expo QR.

## Safe failed Reply recovery — v238 (23 November 2026)

**Real UX/meaning regression fixed:** a group Reply might fail ambiguously. If the original message was then deleted or no longer in this authenticated group snapshot, the prior `Restore unsent draft` action inserted the failed text but silently set its Reply target to `null`. A later Send would become a **different, plain message** without the sender's knowledge.

The failed-bubble action now consults `groupReplyState200` against currently verified history. A plain failed message or a Reply whose original is still present and undeleted can be restored only when the composer is empty, retaining its exact source message ID and never auto-sending. If the original is missing/deleted/optimistic/invalid, or a newer draft exists, the action is **Copy unsent text**, preserving both the old failed bubble and any current draft. The press handler checks the current target again rather than trusting the earlier displayed label. Neither path retries an ambiguous POST or bypasses the existing server Reply authorization.

Extended the existing v201 action helper with an optional fail-closed reply availability parameter; updated legacy tests and added `mobile/tests/failedReplyRecovery238.test.mjs` with 13 targeted tests. Full mobile compilation/suite and real iPhone acceptance remain blocked by zero-step GitHub Actions and are **not** asserted green. PR #58 stays Draft and unmerged. No Expo QR before the actual milestone.

## Safe quick-heart gestures amid scrolling — v239 (23 November 2026)

**Gesture flaw:** The existing double-tap recognizer checked time and tap location but did not invalidate an armed first tap after an interrupted Pressable gesture, a moderate non-swipe drag, a vertical scroll or a multi-touch. Because the swipe recognizer uses a longer 65px threshold, a short motion between two taps could accidentally complete an unintended ❤️ reaction.

**Fix:** `mobile/groupTapInterruption239.ts` supplies a pure 14px stationary-finger threshold that fails closed for malformed coordinates and multi-touch. The actual group bubble now clears any prior double-tap candidate on meaningful touch movement, long press, touch cancellation or multi-finger contact. Its Pressable `onPress` ignores the canceled tap rather than arming/reacting. The existing swipe recognizer still governs intentional horizontal Reply/❤️, preserves the validated message/permission checks, and never calls a reaction after an invalid multi-finger touch. Native media-opening actions remain independent.

**Verification:** Isolated Node 22 runtime test of the exact gesture threshold and TypeScript strict check passed in a small standalone harness; added `mobile/tests/groupTapInterruption239.test.mjs` (13 source/runtime/parse checks). These new repository tests have not been executed in the full Expo suite. GitHub Actions still fail before running steps, and real iPhone touch acceptance remains open. Keep PR #58 Draft; no QR for this iteration.

## Confirmed quick-heart toggle safety — v240 (23 November 2026)

The group reaction POST toggles ❤️. A server-acknowledged write followed by a failed history GET previously left the old bubble visible, so a second quick gesture could accidentally remove the saved heart.

v240 keeps a bounded (100 IDs), owner-revision-scoped receipt list for **confirmed quick heart writes**, not synthetic counts. Double-tap, quick left-swipe, and the actual handler all reject repeated quick-adds for a message with an acknowledged heart. Deliberate emoji-menu or chip changes still work; a successful explicit write clears the guard. Failed/unconfirmed writes never record success. Switching event/account/token/foreground/status changes revision, so A-B-A cannot inherit old receipts.

Added `groupQuickHeartReceipt240.ts` and 14 focused regression tests; migrated six older source assertions to the explicit quick-add gesture. Seven isolated Node 22 runtime checks and strict standalone TypeScript validation passed; complete mobile suite, device acceptance and hosted CI remain unverified. PR #58 stays Draft. No per-iteration QR.

## Reaction POST acknowledgement validation — v241 (23 November 2026)

**Problem:** Both authorized group-chat entry points (Explore and My Events) previously treated any resolved 200 response to the reaction toggle RPC as a saved reaction. However, the real SQL RPC returns exactly the target `message_id` and the resulting `emoji` (requested emoji for add/replace, `null` for deliberate removal). A malformed payload, response for a different message, or wrong emoji should not be accepted as proof of a successful write, especially during reconnect or lagging history refresh.

**Fix:** Introduced the pure `groupReactionAck241.ts` verifier, used immediately after POST in *both* group paths, before `noteHistoryWrite221()` or any follow-up GET. Only matching message IDs and valid requested result/null advance the successful reaction lifecycle; any unexpected server result remains unconfirmed and the existing write helper does not fetch history or mark a quick heart as acknowledged. No new API routes, optimistic counts, or changed membership permissions.

**Evidence:** 10 pure-helper test cases passed in a standalone Node 22 harness, plus strict TypeScript validation. `mobile/tests/groupReactionAck241.test.mjs` adds 15 broader tests including backend SQL response schema and both screen wiring. Full Node repository tests, Expo typecheck, GitHub Actions, and iPhone acceptance remain pending. Keep draft PR #58 unmerged and avoid per-iteration QR.

## Distinguish offline from genuinely closed chats — v242 (23 November 2026)

**Observed UX flaw:** During a temporary Explore connection failure or read-only access revalidation, the existing authenticated group UI correctly disables all message writes but its composer incorrectly said *Messaging is closed. You can still read the conversation.* This implied permanent closure despite the server session only being temporarily unverified.

**Change:** A new pure `groupReadOnlyComposer242` classifier renders either the specific offline notice, the verification-in-progress notice, or the genuine closed-chat message. It recognizes only the two known locally-generated pause notices, not arbitrary server strings. The dark-mode composer shows a 44-point **Retry connection** control for temporarily paused Explore conversations only. Tap invalidates the existing verified-write marker and immediately restarts the existing polling effect, which authenticates both `chat-access` and message history before allowing sends. Pending/verified message history is never erased by retry, and it does not introduce any new endpoint, authorization shortcut, or duplicate send. My Events retains its pre-existing Retry button while receiving the improved truthful disabled-composer explanation.

Added `mobile/tests/groupReadOnlyComposer242.test.mjs` with 14 unit/source/TSX checks. Full Expo typecheck, integration tests and iPhone acceptance remain unverified because hosted GitHub Actions still stop before executing steps. PR #58 remains Draft, main untouched, no QR before substantial UI milestone.

## Preserve group draft across ambiguous Send — v243 (23 November 2026)

**Data-loss fix:** The group chat previously erased its encrypted draft immediately when tapping Send. A timeout/offline POST then created an in-memory failed bubble, but leaving the screen or restarting the app could discard that bubble and the only copy of the text.

v243 keeps the **raw per-account/group SecureStore draft until a validated server Send acknowledgement**. The composer is masked immediately so a user still sees an empty input and an optimistic bubble, without losing the encrypted source text. A matching untouched draft is cleared only after the server confirms a message ID; new typing is never erased by an old response. An ambiguous failure keeps the submitted text securely stored and the visible failed bubble; its deliberate Restore action reveals the saved draft (with verified Reply source), while Copy preserves newer typing and any other in-flight draft. Navigation to another chat resets the mask and optimistic state, never exposing the prior account's text. Duplicate guard still rejects rapid accidental resends; no automatic POST retry or content-based deduplication.

Created `mobile/groupDraftEscrow243.ts` and 16 new runtime/source tests in `mobile/tests/groupDraftEscrow243.test.mjs`; migrated legacy source-level assertions for the safe composer. Full Expo app typecheck/device acceptance remains pending hosted CI runner recovery. PR #58 Draft, `main` untouched, no per-commit Expo QR.

v243.1: A failed bubble contains trimmed message content while the encrypted submitted draft preserves original whitespace. Recovery eligibility now compares the normalized submitted text to the failed bubble, so an otherwise safe Reply can still be restored after sending `"  hello  "` or a draft with surrounding newlines. Different in-flight draft text remains protected.

## Concurrent identical group sends and stale callbacks — v244 (23 November 2026)

**Race fixed:** v243 protected a draft by matching raw text, but two distinct sends can have identical text (or text with different Reply targets). If A's POST acknowledged after the user retyped/sent B, A could erase B's still-pending encrypted draft or clear its hidden composer mask. A failed A with matching text could also offer Restore and overwrite B.

v244 adds a monotonically advancing per-editor **draft intent epoch**. Typing (even identical text), explicit failed-message Restore, and scope resets advance it. Each optimistic bubble captures its epoch. A confirmed Send may delete the saved draft **only if** both the text AND intent epoch still match; deferred hidden-mask cleanup also checks its original epoch. Failed-bubble Restore checks whether the pending mask belongs to the same attempt, preserving distinct in-flight messages even with equal content. Closing/unmounting the chat invalidates the previous Send UI owner so a late callback cannot erase a newer mounted draft; the network POST is not cancelled or silently retried. Distinct account/group credentials still use existing scope guards and encrypted per-thread drafts.

New pure `mobile/groupDraftIntent244.ts` and `mobile/tests/groupDraftIntent244.test.mjs` (17 focused cases); extends `groupDraftEscrow243.ts` with an opt-in attempt match without changing legacy default behavior. Existing v243 source-level checks remain compatible. Full Expo typecheck/physical iPhone acceptance remain pending runner recovery. PR #58 stays Draft and `main` unchanged, without an intermediate QR.

## v245 — Server-enforced add-only group quick hearts (23 November 2026)

The mobile quick gesture already checks loaded `mine:true`, and v240 prevents repeats after a local acknowledgement. The remaining race is stale history after a different device adds ❤️; the old toggle RPC would then remove it. The new migration `database/updates/20261123_group_quick_heart_add_only.sql` adds `public.ensure_message_heart`: authenticated, same-chat/member/deleted-message checks, a shared advisory lock with the old toggle, and an idempotent no-op if the caller already has ❤️. It returns a positive-heart acknowledgement only.

Backend v245 adds `POST /activities/{id}/messages/reactions/quick-heart` with UUID validation and strict RPC acknowledgement. Only double-tap and quick left-swipe pass `quickAdd=true`; both Explore and My Events dispatch to the new endpoint. Manual emoji chips and context menu still intentionally toggle via the original URL. `verifiedQuickHeartAck245` rejects null/mismatched results, never fabricates counts or retries uncertain writes. Tests include 4 backend endpoint cases and 15 mobile tests. Existing source-contract tests were updated for the new optional callback signature.

**Release order required:** apply the SQL update on target Supabase; deploy corresponding backend; only then expose this mobile branch. Until then quick gestures return an error rather than falling back to unsafe toggling. SQL was not applied and backend was not deployed in this iteration. Hosted Actions still fail before steps; no physical Expo acceptance. PR #58 stays Draft, main untouched, no interim QR.

### v245 rollout checkpoint — 23 November 2026

**Supabase: APPLIED / verified.** Migration `activitymap_group_quick_heart_add_only_v245` (version `20261123053320`) is applied to the connected ActivityMap project. Read-only inspection confirmed `ensure_message_heart` checks authentication, membership, same chat and nondeleted messages, shares the toggle advisory lock and performs an add-only upsert. `anon` cannot execute; `authenticated` can. The Supabase Security Advisor warns about authenticated access to a SECURITY DEFINER function (expected for this carefully checked API): https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable

**Render: NOT DEPLOYED.** `render.yaml` still targets the older `feat/mobile-organizer-workflow-20261116` branch, with `autoDeployTrigger: 'off'`. The Render connector requires explicit user confirmation of a workspace before accessing/changing services. Do not trigger a build of an old branch and claim it contains v245.

The credential-free read-only staging probe now accepts `--require-quick-heart-v245` to verify that the deployed OpenAPI contract publishes BOTH the new quick-heart POST and original toggle POST. Five offline regression tests cover an updated backend, an outdated backend, a wrong method, the missing legacy toggle and unchanged default behavior. This only validates route publication, not authenticated reaction behavior.

**Remaining:** confirm Render workspace/service and version branch, deploy the v245 backend, run the OpenAPI probe, verify full app CI and actual iPhone interactions. Keep PR #58 Draft and avoid an intermediate QR.

## v246 — prevent false-green Windows releases (23 November 2026)

Verified Render still serves the November 19 backend `151945a` on the old `feat/mobile-organizer-workflow-20261116` branch, with auto-deploy disabled. GitHub Actions failed **before any test steps** and attached job logs were unavailable. Neither proves mobile tests passed or failed.

The existing `scripts/verify_windows.ps1 -CheckRender` only checked general API liveness, so it could misleadingly pass even when the old server lacked v245 `quick-heart`. On `feat/telegram-inspired-chat-v178-20261122`, **`-CheckRender` now automatically enables the read-only v245 OpenAPI gate** and retains the v107 moderation gate; an optional `-RequireQuickHeartV245` applies the same stricter checks to another branch. Local backend SQL/route presence is verified first. `-MobileOnly` stays independent and makes no network calls. The existing main/legacy branch default is unchanged.

Seven source-contract regression tests in `scripts/tests/test_verify_windows_render_v246.py` protect the command wiring; the original fake-HTTP probe tests remain the behavior tests. PowerShell on physical Windows and authenticated mobile tests remain pending; no Render deploy was performed. PR #58 Draft; no intermediate Expo QR.

## v247 — truthful ❤️ acknowledgement feedback during stale history (23 November 2026)

**UX gap:** Group quick-heart has an idempotent server endpoint (v245) and a local acknowledgement receipt (v240), but the receipt lived only in a `useRef`. If the POST succeeded while the follow-up history GET failed, the user saw the previous unreacted bubble and no visible success indication. A second quick tap was correctly blocked, but looked unresponsive.

**Fix:** `groupHeartSync247.ts` uses only a previously confirmed, revision-scoped quick-heart receipt to determine when to show the accessible, nonnumeric **“❤️ Added · syncing”** message beneath the bubble. A parallel state snapshot and `FlatList.extraData` trigger rendering immediately after positive ACK. The status disappears once the server's history confirms any currently selected reaction for that user, on explicit toggle/receipt clear, on a new chat revision, or while the chat is backgrounded/read-only. Pending writes and failed writes continue using their original error/loading UI. No fake aggregate count, speculative reaction write, automatic retry or new API endpoint.

Ten independent local Node.js 22 functional checks passed for the helper, with strict standalone TypeScript validation, before committing; 16 repository tests include source integration and TSX parse checks. Full Expo typecheck/device validation remain blocked by GitHub Actions jobs failing with zero steps and the Render backend still deploying the old commit. PR #58 Draft, main unchanged and no intermediate QR.

## v248 — Accepted server history supersedes stale quick-heart sync (23 November 2026)

**Race fixed:** After a positively acknowledged v247 quick ❤️, the UI displayed **“❤️ Added · syncing”** until a loaded message had any own reaction. If the heart was removed by another device, the badge could linger indefinitely **even after a fresh, authoritative GET showed no heart**. A local optimistic Send/Edit or generic React render must not count as a fresh server read.

v248 passes the existing `historyClock221.current.lastApplied` from **both Explore and My Events** into the group chat. Only `acceptGroupHistory221` on an authorized, ordered history GET advances this number. The message's accepted-read sequence is captured **at gesture start** (before awaiting POST + optional GET), then saved only following an acknowledged server write. `groupHeartReadMark248.ts` uses a bounded, revision-scoped map of 100 message IDs. Once a later accepted server-history sequence exists, UI trusts that server data, suppressing old sync even if another device removed the heart. Deliberate emoji toggles clear the matching mark, and group changes invalidate marks. `FlatList.extraData` includes both the receipt snapshot and server read sequence. No new endpoint, duplicate POST, timer, speculative count, or cached private content.

Pure helper: **15/15 local Node.js tests PASS**, strict TypeScript PASS; 23 repository regression tests add source-wiring and TSX parsing cases, and v247's FlatList test now targets the combined extraData. Full Expo CI/device validation remains outstanding: hosted GitHub Actions jobs still end before executing steps. Render staging remains on the older November 19 backend; v245 SQL is applied but corresponding backend not deployed. PR #58 Draft, main untouched, no interim QR.

### v248.1 — use the confirmed-write barrier (23 November 2026)

A polling GET may be accepted **after the user taps ❤️ but before its POST is acknowledged**. A read count captured at gesture start therefore could prematurely dismiss the badge even though the server had not loaded any post-write history. The revised implementation samples `historyClock221.current.writeBarrier` after the parent confirms the POST, through a scoped read-only getter. This barrier covers all pre-ACK GETs. Only an accepted read with `lastApplied > writeBarrier` supersedes the acknowledgement, even after arbitrary React render delays. No extra POST, timer or database modification.

## v249 — cross-visit draft editor lifetime (23 November 2026)

**Concrete A→B→A race:** The common `useChatDraft` hook previously guarded stale callbacks by matching the saved `scope` string alone. After switching from group A to group B and back to A, a callback that was created for the FIRST visit to A sees the same scope again and can overwrite the new editor's encrypted text. A callback that outlives an unmounted chat also retained its former scope and could write SecureStore after the editor closed.

**Fix:** `draftEditorEpoch249.ts` adds a monotonically increasing per-hook visit revision and a combined scope/revision/mounted guard. The hook captures its revision during each render, advances it when account/kind/thread changes, and explicitly invalidates the editor after unmount. Both `setDraft` and delayed SecureStore load/error callbacks require current ownership. This preserves current-account typing, per-thread AES-backed SecureStore storage and queued draft writes, while rejecting stale A→B→A writes, late errors and old unmounted setters. All three surfaces — Explore group, My Events group, and DirectChatPanel — share the updated hook.

The pure helper passed **12/12 Node.js 22 tests and strict `tsc --noEmit`** in isolation. Added 18 runtime/source-contract tests and fixed `scopedChatDraft205.test.mjs`'s outdated assertion for `value={draft}` (v243 now uses `value={composerValue243}`). Full Expo test suite/device check remains unverified while GitHub Actions fail before executing steps. PR #58 remains Draft, main untouched, no intermediate QR.

## v250 — prevent premature encrypted draft overwrites (23 November 2026)

The group and direct composers previously accepted typing while `useChatDraft` was still loading an existing encrypted SecureStore draft. A new write could therefore replace **unseen unsent text**. An A→B→A return could also temporarily reuse an older A `ready:true` state because v205 loaded-status matching considered only thread scope, not v249 editor revision.

v250 gates both displayed draft and readiness/error by the **editor visit revision**. The shared hook rejects writes until encrypted hydration succeeds and offers a safe retry after a read error. Explore group, My Events group, and direct messages disable ordinary Send and typing while loading/unreadable; they show an accessible status and user-triggered Retry, without clearing SecureStore. Message editing is independent of the unsent draft. Existing v205 helper callers without a revision remain backward compatible. 11 new helper tests plus regression assertion repairs; full Expo/CI and device acceptance pending. PR #58 Draft, main untouched, no interim QR.

### v250.3 — failed-message Restore cannot discard text during secure draft loading

Both optimistic failed-bubble **Restore** handlers previously removed the local unsent bubble even when the shared hook rejected its attempt to save (because SecureStore was still loading or unreadable). Group now presents **Copy** while loading, instead of implying Restore will succeed; private disables Restore but retains its explicit Copy button. This protects failed Send/Reply contents until an authenticated, hydrated editor can safely accept them. Regression checks from v205 and v249 were also aligned to the revision-aware hook; two more tests cover this case.

## v251 — identical-text private send ACK isolation (23 November 2026)

**Confirmed defect:** private `DirectChatPanel` still relied on `shouldClearConfirmedDraft130(submitted,latest)`, which considers text equality only. If someone sends “Hello,” types **the exact same “Hello” again while the first POST is pending**, its ACK sees matching text and deletes the intentional newer SecureStore draft. The group composer already prevents this through v244 editor-intent epochs.

v251 introduces a monotonically advancing private editor-intent epoch and pure `directDraftMayClear251` guard. Real input changes, explicit failed-bubble Restore, invitation insertion and a session/peer scope change advance the epoch. A verified private Send ACK clears encrypted text only when both the **original raw text and generation** match. Older ACKs cannot erase newer messages with identical content or different Reply targets. Existing v250 hydration locks, v249 editor lifetime protections, explicit failed Send recovery, and pending ID reconciliation stay unchanged. No endpoint changes, retry timers, duplicated POSTs or decryption. Added 16 focused regression tests and updated historical direct-outbox source assertions for the v250 hydration and new ACK guards.

Remaining scope: a confirmed POST that outlives a fully unmounted private/group editor may leave a preserved draft for manual inspection on reopen, because a stale callback is intentionally forbidden from deleting a newer editor's text. Full Expo/device testing remains pending; do not claim that case is resolved by v251. PR #58 stays Draft, main untouched, no QR until a substantial accepted milestone.

## v252 — reconcile confirmed Send after chat unmount (23 November 2026)

**Race closed:** a valid POST response arriving after unmount or navigation was intentionally ignored by the old screen owner guard, leaving the *already sent* raw draft in encrypted SecureStore. When returning to the chat, the composer could misleadingly look unsent and invite an accidental duplicate.

The shared `ChatDraftStore` now records a synchronous per-key mutation version, including identical user edits. Group and private Send capture an immutable **local-only** ticket (key, raw saved text, version) *before* POST. After a validated server ACK, `confirmSent252` runs independently of the old React owner: in the same serialized SecureStore queue it checks both the original version and persisted raw text before deleting. If a newer edit, same-text retype, retry, or other write occurred, confirmation cannot delete it. Successful clears notify only live subscribed editors of that account/thread, so a reopened composer does not keep displaying an already-sent draft; listeners invalidate overlapping stale loads and never receive plaintext. Failed/ambiguous POSTs do not clear, and no automatic message retry or server-side draft sync is introduced. Direct and group UI owner guards still reject cross-chat updates.

Requires end-to-end mobile acceptance for unmount mid-POST, GET/ACK ordering, identical retype, and SecureStore failures. Added targeted ChatDraftStore behavioral tests, extended source-contract checks and local isolated validation; GitHub Actions jobs remain blocked before steps. PR #58 Draft, main unchanged, no intermediate QR.

## v253 — chat regression audit and delayed SecureStore delete checks (23 November 2026)

The v252 queued deletion mechanism was additionally exercised against **new typing while the actual SecureStore delete is stalled** (same raw text and different raw text), ensuring that the saved newer draft wins and no false clear notification fires; independent account keys remain writable during the stall. 13 isolated Node.js 22 behavioral tests pass (10 prior + 3 new), with standalone strict TypeScript compilation of `chatDrafts.ts`. Three further real asynchronous tests were added to `mobile/tests/confirmedDraftAfterUnmount252.test.mjs` (23 total).

Five legacy chat test files had stale literal source assertions after verified v244/v245/v250 changes: group send ACK now includes draft intent, group Send requires hydrated SecureStore, My Events forwards retry props on separate JSX lines, Direct Chat uses its newer approved night palette, and reactions pass the v245 quick-add flag. The tests now assert the **current safety behavior** instead of the old source strings. No production logic or endpoints were changed by this audit; it is required to avoid a false-red full mobile test run. Full repo tests, Expo bundling, and on-device acceptance remain unverified because GitHub Actions fails before executing steps. PR #58 stays Draft, main unchanged, no QR yet.

## v254 — SecureStore draft read consistency across live writes (23 November 2026)

**Race fixed:** `ChatDraftStore.load` previously awaited only the write already pending when load began, then returned the first `SecureStore.getItemAsync` result. A new typed edit (including *identical* text) or a confirmed Send could begin during the suspended GET, causing the reopened editor to hydrate a stale snapshot. v254 snapshots the per-key mutation generation before the read and validates it afterward, repeating the whole pending-queue/read sequence when generations differ. Up to four attempts are allowed; under continuous concurrent writes the hook receives an explicit recoverable error and its existing **Retry** control, rather than trusting stale text. A failed pending SecureStore write is no longer swallowed as a successful load. Reads never overwrite newer edits, do not synchronize plaintext, and still use the same account/thread-specific encrypted SecureStore keys.

Added controlled asynchronous tests for in-flight updates, an identical retype, failed pending writes, repeated writes and bounded retries. No new API route or changes to Send ACK semantics. Full Expo/device acceptance remains outstanding because GitHub Actions runners fail before executing steps; PR #58 stays Draft, main untouched and no intermediate QR.
