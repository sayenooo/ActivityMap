# Implementation status

## Hardware bring-over, firmware OLED and schema repair — 28 November 2026

- Hardware brought over from the previous version: `rc522_test` and
  `connection_test` sketches, `hardware/schemas/` (5 SVG/PNG diagrams and
  `gen_schemas.py`) and `hardware/docs/GUIDE_HARDWARE.md` (French guide).
- `connection_test` now synchronizes the clock over NTP and checks the
  station key (`GET /api/v1/hardware/assignment`).
- Firmware: OLED integrated (`#define USE_OLED 1` in `config.h`, `0` = no
  screen); `show()` writes to Serial and OLED; Serial help text depends on the
  HTTP status code.
- New `backend/tests/test_hardware_contract.py` (6 tests: routes,
  `X-Device-Key`, payload, response keys read from SQL, no `setInsecure`,
  example config without secrets). Backend: 213 tests pass.
- `database/schema.sql` repaired. Commit 9451339 (16 November) had corrupted
  it: the end of the file was pasted five times by a `String.replace` using
  `$'` (and `$$` collapsed to `$`). Rebuilt from b636926 plus the
  `username_login` block, in a single transaction; `activity_members` `$` →
  `$$`; username trigger uses `to_jsonb(new)`. Fixture
  `database/tests/schema.test.mjs` fixed (`$` → `$$` in `auth.uid`/`auth.jwt`,
  broken by 5ed2437) and the chat test corrected (bob was a member; the
  non-member is the admin). Database: 16/16 tests pass.
- Still to do: Arduino compilation (`arduino-cli` absent on this machine; the
  sketches remain **not compiled**) and the physical test on the board
  (guide section 14 checklist).

## Social 7.0 — user blocking and safety controls (17 November 2026)

- Working, iPhone-confirmed Social 6.0 backed up as
  `backup/iphone-working-20261117-social-6`.
- New private `public.user_blocks` table (blocker → blocked) with RLS,
  revoked direct table rights, and authenticated-only RPC commands.
  `public.block_command` restricts first-time blocks to someone in a
  verified current shared group chat or a known friend connection.
  `public.block_overview` lists **only** the caller's own blocks.
- Block terminates existing accepted/pending friendship. Both sides
  immediately lose read/send/receipt access to private DM threads and
  cannot send or accept friend requests, checked inside PostgreSQL.
  Existing stored DM history is not deleted; unblocking does **not**
  automatically restore friendship. Normal friend-request cooldown still
  applies. Either participant may independently block the other.
- Authenticated FastAPI:
  `GET /api/v1/me/blocks`,
  `POST /api/v1/me/blocks/action`, and blocked state in existing
  `GET /api/v1/me/friends/{peer_id}`. No public global block directory,
  private email/phone disclosure, or arbitrary requester ID.
- Mobile: Block button (confirmation) on verified activity member cards
  and friends; **Blocked users** section in Profile supports Unblock.
  No new Expo packages. On-device state is refreshed after an action.
- **Scope:** Blocking currently affects friend requests and private DMs,
  not public activity discovery or shared activity group chats. It is
  not a full moderation/reporting system. Already viewed/cached
  messages cannot be retracted from another person's device.
- Migration `database/updates/20261117_user_blocks.sql` applied on
  Supabase; verified RLS, no direct anonymous or authenticated read/write,
  no anonymous RPC, authenticated-only commands, and that friendship,
  direct message access and both contact inboxes now contain the block
  checks. No existing users or message rows were altered in staging.
- Tests: `backend/tests/test_blocks.py`,
  `mobile/tests/blocksUI.test.mjs`, updated `friends.test.mjs`.
  Render Docker tests: 126 passed (build verification). Full mobile
  TypeScript and Node tests still need physical Windows Expo check.


## Social 6.0 — private chat search and messenger UX (17 November 2026)

- Confirmed-working Social 5.0 backed up as `backup/iphone-working-20261117-social-5`.
- The full-screen `DirectChatPanel` now supports **Search private messages**:
  case-insensitive substring match, highlights without rewriting message
  content, accessible Previous/Next actions, jump to the matching bubble,
  and an accurate explanation that only the latest 100 loaded messages
  are searchable. Search is local to the chat and never sent to the API
  or persisted to device storage. Uses existing audited `messageSearch.ts`
  primitives, shared with group chat.
- Improved scroll behavior: reading/searching old messages no longer
  forces the view to the newest bubble whenever the next 5-second
  poll updates history. **Latest** returns to the bottom deliberately.
  Sending disables the composer during the pending request and gives
  explicit Sending feedback; no silent retry after a network error.
- Test: `mobile/tests/directChatSearchUI.test.mjs`. Existing chat/DM
  privacy, reply, read, navigation and unread tests are unchanged.
  No SQL, Render deployment or new Expo dependencies required.
- Important push limitation: real remote push notifications to an iPhone
  with ActivityMap closed are **not** provided in Expo Go SDK 58.
  They require a custom EAS development/production build, APNs
  credentials, device token registration, opt-in permissions and server
  delivery/retry. This iteration does NOT claim or simulate remote
  push; existing foreground notifications remain unchanged.
- Pending: mobile TypeScript + unit tests and physical iPhone verification
  using the standard Windows Expo Go script.


## Social 5.0 — in-app direct-message awareness (17 November 2026)

- Verified iPhone Social 4.0 snapshot saved as
  `backup/iphone-working-20261117-social-4`.
- Shared authenticated foreground DM inbox polling moved to App (12 seconds),
  replacing a duplicated network poll inside DirectInboxPanel. This
  existing `GET /api/v1/me/direct-messages` endpoint retains its accepted-
  friendship authorization and never exposes other accounts' conversations.
- Chats bottom-tab unread count now **combines** previous group-chat count
  and server-reported private-chat count; My Events and Organize counts
  remain group-only. A non-content in-app notification banner links to the
  exact unread private conversation.
- Opening a private thread marks only peer messages as read (Social 4.0).
  A successful read receipt now prompts a fresh DM inbox fetch so the
  badge can clear without relying solely on the polling cadence.
  DM inbox supports an on-device name/preview search and All/Unread filter.
- Session change wipes in-memory DM inbox rows, and all polling stops while
  app is backgrounded. A transient network failure does not erase the last
  known unread state. **No iOS push notifications or background delivery are
  implemented** — notifications are in-app only while running.
- Tests: `mobile/tests/directNotificationsUI.test.mjs`, expanded
  `mobile/tests/directMessages.test.mjs`, updated navigation/chat tests.
- No backend/DB schema changes or Render deploy required; the live
  Social 4.0 API already supplies the needed DM inbox/read endpoints.
- Physical iPhone verification still required for TypeScript, mobile test
  suite, badge changes across two accounts, and real-world foreground/
  background behavior.


## Social 4.0 — private friend DMs (17 November 2026)

- Backed up iPhone-confirmed Social 3.0 as
  `backup/iphone-working-20261117-social-3`.
- Independent `public.direct_messages` table and SQL migration
  `database/updates/20261117_direct_messages.sql` applied to Supabase.
  Group chats and their 20-hour auto-close remain unchanged.
- Direct table access revoked from all unauthenticated/authenticated
  clients; RLS enabled; signed-in users access only through DB functions
  `dm_send`, `dm_thread`, `dm_mark_read`, `dm_inbox`.
  Every operation checks an ACCEPTED friendship, and read receipts only
  mark the peer's messages as read. Send rate limited to one per second
  per pair and 30 per minute per sender. No arbitrary sender IDs.
- FastAPI endpoints `GET /me/direct-messages` (inbox),
  `GET /me/direct-messages/{peer_id}` (last 100 messages),
  `POST /me/direct-messages/{peer_id}` (send) and
  `POST /me/direct-messages/{peer_id}/read` (recipient read receipt).
  JWT passed to RPC; explicitly whitelisted fields; no-store responses.
- Mobile: `DirectInboxPanel` on Chats above preserved group inbox,
  `DirectChatPanel` with unread markers, read receipts and keyboard
  composer, Message button beside accepted friend in Friends & requests
  and on the verified member's group profile. Switching accounts
  invalidates open personal chat state. No group chat schema changes.
- Tests in `backend/tests/test_direct_messages.py`,
  `mobile/tests/directMessages.test.mjs`, and
  `mobile/tests/directMessagesUI.test.mjs`.
- No real-time socket yet: active DM polls every 5s and inbox every 8s.
  No attachments, encryption beyond standard TLS/database controls, or
  unrestricted person search. For now read/send access stops when
  friendship is removed (old rows remain stored privately).
- Pending physical-device pilot: two friend accounts exchange DMs,
  check unread/read status, switch accounts, remove friendship and
  verify protected reads/sends fail. Manual tests do not replace
  cross-user penetration tests, and the app is not yet production rated.


## Social 3.0 — mutual friendship requests (17 November 2026)

- iPhone-tested Social 2.0 backed up as `backup/iphone-working-20261117-social-2`.
- Added a private `public.friend_connections` table with an unordered
  unique user pair, the requesting user, explicit pending/accepted/declined/
  cancelled/removed states, and timestamps. RLS is enabled; direct table
  SELECT/INSERT/UPDATE/DELETE is revoked from `anon` and `authenticated`.
- New authenticated Supabase RPCs:
  `friend_command(action,peer,activity)`, `friend_status(peer)`,
  `friend_overview()`. All bind identity to `auth.uid()`, no client-supplied
  actor ID. New requests only for active members/organizers in a group chat
  that the requester can currently read; request acceptance/decline only by
  recipient; cancellation only by requester; removal by either friend.
  A 24-hour cooldown prevents immediate re-requests after declined/
  cancelled/removed connections. Requests never auto-accept.
- Migration `database/updates/20261117_friend_connections.sql` applied
  to connected ActivityMap Supabase; verified zero initial rows, RLS on,
  no direct anonymous or authenticated table reads/writes, no anonymous
  RPC execution, and authenticated-only friendship functions.
  Supabase advisor reports no-policy informational lint (intentional
  total direct-access denial) and authenticated SECURITY DEFINER lint for
  the three explicitly authorized RPCs. No service-role keys in mobile.
- API: `GET /api/v1/me/friends`, `GET /api/v1/me/friends/{peer_id}`,
  `POST /api/v1/me/friends/action`; no-store responses and strict
  field allow-lists prevent exposure of personal contact fields.
- Mobile: `FriendsPanel` on Profile lists friends, incoming/outgoing
  requests and supports accept/decline/cancel/remove. Activity member
  profile cards show Add friend / Cancel / Accept / Decline / Remove
  according to the authenticated relation state, only after the target
  was verified from the current group directory. Both organizer and
  participant chat routes use the shared UI. No global username/email
  directory, unsolicited DMs, or automatic photo/bio exposure.
- Tests: `backend/tests/test_friends.py`,
  `mobile/tests/friends.test.mjs`,
  `mobile/tests/friendsUI.test.mjs`.
- Pending device check: two separate test accounts in the same activity:
  sender requests, recipient accepts, friend list refresh, removal, and
  declining a subsequent request. Must also confirm no regression in
  chat/photo workflows. Android and iPhone build remain preview only.


## Social 2.0 — private profile photos (17 November 2026)

- User confirmed Social 1.0 works on iPhone and asked to continue.
- Backed up working commit `a9ad8fab0f6b5d6d3b002c55a4bc92905959d553`
  as `backup/iphone-working-20261117-social-1`.
- Profile now offers **Choose photo**, **Remove photo**, and an independent
  **Show photo to members of my activities** toggle, default **off**.
  Uses `expo-image-picker@~58.0.10` (Expo SDK 58).
- Images selected with the system gallery picker are sent to the
  authenticated API, bounded to 1.8 MB input. Backend Pillow validates
  format/dimensions, applies EXIF orientation, re-encodes to a
  <=512-pixel JPEG, strips EXIF/GPS metadata, and uploads the result
  under the verified caller UUID, never a user-supplied filename.
- Private Supabase Storage bucket `activitymap-private-avatars` has
  1 MB JPEG-only limit and four storage.objects policies. Owner may
  upload, replace and delete. Authenticated same-group members can
  read only while their chat is currently accessible, the target is
  an active participant/organizer, and target independently enabled
  photo visibility. No globally public URL, service-role key, public
  search or cross-account editing is introduced.
- Migration `database/updates/20261117_private_profile_avatars.sql`
  was successfully applied in the connected ActivityMap Supabase
  project. Read-only checks: private bucket, two new profile metadata
  fields, 4 avatar policies, owner/authorized-member helper not
  callable by anon and `social_profiles` still not readable by anon.
- API: authenticated `POST/DELETE/GET /api/v1/me/avatar` plus
  authorized group GET `/api/v1/activities/{id}/members/{memberId}/avatar`.
  The existing social profile endpoints carry `avatar_version` and
  `avatar_is_shared`; the chat profile RPC discloses only opted-in
  version metadata and reads are independently authorized by Storage RLS.
  All image responses use no-store and no-sniff headers.
- New tests `backend/tests/test_avatar.py` and
  `mobile/tests/avatarUI.test.mjs`. Earlier Social 1.0 tests updated
  for new metadata fields; no new friends/DM schema or photo guessing.
- Windows launcher detects the manifest change and performs one-time
  npm dependency synchronization even with `-SkipInstall`, before
  running TypeScript and Node tests. User must test on physical iPhone
  to verify native picker, replacement, sharing/opt-out, removal and
  both chat entrypoints. Runtime/device behavior is not yet confirmed.


## Social 1.0 — opt-in About me and private group preview (17 November 2026)

- User confirmed Chat 3.0 works on iPhone and asked to continue with
  social features.
- Backed up the user-tested branch at
  `backup/iphone-working-20261117-chat-3`
  (commit `97b67974674da87399025efbb974364ec687fd65`).
- Added an authenticated **About me** editor to Profile: optional
  160-character introduction and a **Share with members of my activities**
  switch. **Sharing is off by default**. Display name, @username and
  existing account security flows remain unchanged.
- A group member card reads another person's bio ONLY if (a) the viewer
  has current chat access, (b) the target is a current participant or
  organizer of that activity, and (c) the target explicitly enabled
  sharing. Otherwise there is no shared bio. Other users cannot directly
  SELECT another user's row. No public people search, email/phone exposure,
  follower counts, private messaging or photo upload was introduced.
- New Supabase `public.social_profiles` table, owner-only
  `SELECT/INSERT/UPDATE` RLS policies, and
  `activity_member_social_profile(uuid,uuid)` SECURITY DEFINER
  function with explicit current-chat/member checks.
  Migration applied to the connected ActivityMap project as
  `activitymap_social_profile_opt_in_20261117`.
  Read-only checks confirmed RLS on, 3 policies, no anon SELECT or
  anon RPC access, authenticated owner table privileges and
  authenticated-only RPC access. The database security advisor flags
  authenticated SECURITY DEFINER functions generally; this new
  function's grant is deliberate and scoped by `private.chat_readable`
  and target membership rather than exposed to anon.
- FastAPI: `GET/PUT /api/v1/me/social-profile`,
  `GET /api/v1/activities/{id}/members/{memberId}/social-profile`.
  All endpoints require a JWT. The authenticated owner ID comes from
  the verified token, not the PUT payload; other members' bios are
  retrieved only through the membership-checking RPC.
- New mobile `socialProfile.ts`, tests
  `socialProfile.test.mjs`, `socialProfileUI.test.mjs`, and backend
  `test_social_profile.py`. Owner data is cleared on account switch
  and stale async responses are ignored.
- No new mobile dependencies or storage buckets. Avatar upload and
  friend requests are later phases requiring deliberate privacy,
  moderation and storage design.
- **Pending:** physical iPhone test of editing, opt-in, member preview,
  opt-out, switching accounts, and full Windows TypeScript/Node test run.


## Chat 3.0 — real Replies + one Send + optimistic delivery (17 November 2026)

- User confirmed previous iPhone keyboard fixes work, but reported that
  tapping Reply still produces an ordinary quoted message, the duplicated
  keyboard and composer Send controls are confusing, and sending feels slow.
- Saved working branch as
  `backup/iphone-working-20261117-chat-before-fast-send`
  (commit `06285d22c2fa23fcc76e6012ce5fd34eedf339ed`).
- **Single Send control:** only the blue composer Send submits. The iOS
  multiline keyboard uses `returnKeyType="default"` and
  `submitBehavior="newline"`; Return inserts a newline like a messenger.
  Keyboard remains open and the composer stays above the keyboard.
- **Immediate optimistic bubble:** each tap freezes text and optional
  `reply_to_id`, clears the draft and shows its outgoing bubble before
  awaiting the server, with Sending / sent / Not confirmed status.
  No global network lock or GET-before-confirmation prevents a second
  message. API POST result is inserted into the visible chat by UUID,
  and local optimistic rows are removed only on exact UUID match to
  avoid duplicating messages with the same content.
- **Real Reply:** frontend sends `{content, reply_to_id}` to the
  authenticated FastAPI endpoint. Deleted fallback that silently retried
  HTTP 422 as ordinary text. If a server is too old, a failed reply
  stays visible with a clear warning; it is NEVER transformed into a
  quote. The user can restore a failed draft intentionally, never auto
  retry an ambiguous POST timeout (which may have committed).
- The ActivityMap Supabase project has the reply_to_id column and
  `public.send_message_reply(uuid,text,uuid)` RPC already applied.
  Render service `activitymap-api-staging` has automatic deploy off.
  Triggered staging deploy `dep-dbtj7d8m7kps73b5a8m0` from commit
  `b608265` (contains FastAPI reply support); Render reports **live**.
  Read-only Supabase checks confirm authenticated role may execute
  `send_message_reply`, while anon/public may not. Real authenticated
  send/Reply still requires iPhone validation.
- No new database schema / auth permissions / packages. New helper
  `mobile/chatOutbox.ts` and `mobile/tests/chatOutbox.test.mjs`
  (6 tests), and updated legacy UI/reply/keyboard tests.
- **Pending:** Windows TypeScript and unit suite, and on-phone test of
  three rapid sends, one button, multiline Return, actual reply card,
  quoted-reply disappearance, offline failure and chat history
  reconciliation.


## Chat composer 2.0 — continuous typing and keyboard visibility (17 November 2026)

- User tested the existing mobile group chat on iPhone and supplied side-by-side
  screenshots showing the typed-message composer covered by the Russian
  software keyboard. The previous implementation also closed the keyboard
  after each successful Send, interrupting rapid conversations.
- Saved the user-tested pre-fix source as
  `backup/iphone-working-20261117-chat-ux-before-keyboard-fix`
  at `647a999a1e5180d3f485031bb97cdfaf2b421363`.
- The shared `ChatScreen` uses a measured native keyboard overlap on iOS:
  `Keyboard` show/frame/hide events plus `measureInWindow` compute the
  inset against the actual root frame. This avoids hiding the composer in
  Expo Go and avoids a double height offset if the OS has already resized
  the root. Android retains OS resize behavior without an extra overlay.
- Multiline message input uses `submitBehavior="submit"` with the Send
  return key. The normal composer Send button and the keyboard Send action
  call the same reply-aware server-validated send function. **Neither blurs
  the text field on success**, so multiple messages can be typed without
  repeatedly reopening the keyboard. Blank, busy or read-only states remain
  guarded and failed sends preserve drafts.
- When keyboard changes the available chat height, FlatList keeps the latest
  messages visible if the user was already near the bottom; deliberate
  scrolling upward is not overridden.
- Applies to both joined chat (My Events, Chats and Organizer) and
  Activity Details chat because each renders the same `ChatScreen`.
- Added `mobile/chatKeyboardLayout.ts` and
  `mobile/tests/chatComposerUX.test.mjs` (7 tests); updated
  `chatKeyboard.test.mjs` and `uxSurface.test.mjs` to assert the new
  no-dismiss behavior. Existing in-chat member profiles, reactions,
  search, replies, secure API and 20-hour closure remain unchanged.
- No backend changes, permissions, migrations or dependencies.
  **Pending** user Windows TypeScript/unit run and physical iPhone checks
  for visible draft while typing, Send from keyboard and screen, 3 rapid
  consecutive messages, reply, Russian keyboard height, and manual hide.


## In-chat member previews — 17 November 2026

- User confirmed Profile 2.0 works on iPhone and authorized continued feature development.
- Backed up latest working branch as
  `backup/iphone-working-20261117-profile-2` at
  `556301cc196a4a9c255fad5b88c2b492f3d0c38b`.
- Added **tap sender name** in the chat message list to open the sender's
  activity-member preview. The sender link is outside the bubble so existing
  long-press reaction and swipe-to-reply gestures remain usable.
- The existing **Members** directory opens the same preview when a
  member row is tapped; Back returns to its origin (chat or member list).
- Preview shows only `display_name`, authorized role
  (Organizer/Participant), and the current activity name, plus an initials
  avatar. The backend's existing authenticated `GET
  /activities/{activity_id}/members` continues to enforce
  `private.chat_readable`, active membership and a 100-person cap.
  No email/phone/JWT metadata or contact information reaches the preview.
- A historic sender-name snapshot is **not** accepted as evidence of
  current membership. After a tap, re-fetch the authorized directory;
  if the person is no longer available there, show a neutral unavailable
  state. Closing the view invalidates in-flight directory responses.
- New files: `mobile/memberProfile.ts`,
  `mobile/MemberProfileCard.tsx`,
  `mobile/tests/memberProfile.test.mjs`,
  `mobile/tests/memberProfileUI.test.mjs`.
  Existing `chatMembersUI.test.mjs` was updated to cover the extracted card.
- This is **not yet a globally public user profile** and does not add
  following, DMs, public biographies, arbitrary people search, profile
  images or a new backend endpoint. These require separate authenticated,
  consent-oriented server work.
- No new native dependencies, SQL migrations, backend modifications
  or authentication changes. Static source contract checks passed.
  **Pending** Windows TS and estimated 202 unit tests, plus iPhone check of
  sender tap, members row, both Back paths, iOS keyboard/send, swipe,
  reactions, and unavailable member behavior.


## Profile 2.0 — personal activity dashboard (17 November 2026)

- The user confirmed the chat keyboard Send fix works on iPhone and asked
  to continue building ActivityMap.
- Backed up the last user-tested source in
  `backup/iphone-working-20261117-chat-keyboard`, commit
  `875742297f795cc61a927eeed78f0003bce403bb`.
- Redesigned the authenticated Profile tab with a non-photographic initials
  avatar, account name, @username, email and current authentication state.
  The UI makes **no** unbacked claims of followers, reputation or friends.
- Shows **Joined now**, **Check-ins** and **Upcoming** based only on
  `GET /me/activities` for the authenticated account. Counts refer to
  current memberships, not lifetime attendance. Cancelled/completed/ended
  events are excluded from Upcoming. A nearest upcoming/in-progress
  activity shows its actual start and location or a grounded empty state.
- Added direct **My Events** and **Explore** navigation, scroll-resetting
  to the top of each destination. Profile editing remains validated and
  authenticated through existing `PUT /me` and username endpoints under
  a collapsible **Edit profile & account** section. Quick account switch
  and full sign-out still retain their existing security semantics.
- Added `mobile/profileSummary.ts`,
  `mobile/tests/profileSummary.test.mjs`,
  `mobile/tests/profileUI.test.mjs`. No new backend endpoints, SQL
  schema migrations, package changes or permissions.
- **Pending:** Windows TypeScript and 193 unit tests, and on-iPhone
  validation of My Events / Explore buttons, accurate upcoming count,
  next activity card, name and username editing, switch account and
  sign-out. Source-level contract checks passed; device tests not run here.


## Chat iPhone keyboard Send fix — 17 November 2026

- Following successful My Events 2.0 iPhone testing, user reported having
  to dismiss the software keyboard manually before tapping Send.
- Changed the shared `mobile/ChatScreen.tsx` multiline composer to use
  `returnKeyType="send"`, `submitBehavior="blurAndSubmit"` and
  `onSubmitEditing` routed through the existing reply-aware send action.
  This gives the iPhone keyboard its own Send key and dismisses it on submit.
- The visible composer Send button uses that same action and calls
  `Keyboard.dismiss()` after a successful send. Blank drafts, read-only
  chats and ongoing sends are rejected before attempting the request;
  failures do not clear a typed draft.
- Both chat entry routes (My Events/Chats tab and Activity Details) reuse
  ChatScreen. No changes to backend, Supabase, secure storage or packages.
- Saved the previous user-tested UI at
  `backup/iphone-working-20261117-my-events-2` (commit
  `162112f82c0c0d14b60fcf4cf64c7cd465e3019f`).
- Added `mobile/tests/chatKeyboard.test.mjs` (four regression tests).
  **Pending:** full Windows TypeScript/unit suite and a real iPhone test
  of Send on keyboard, tap Send with keyboard up, success/failure states,
  and Reply from both chat entry routes.


## My Events 2.0 — participant dashboard (17 November 2026)

- The user verified Organize 2.0 on iPhone and asked to continue.
- Backed up working source in
  `backup/iphone-working-20261117-organize-2`,
  commit `40cddcd39c6a586868918b8cf76f7d3dd24ad776`.
- New **My Events** section shows **Upcoming / Past** tabs with counts.
  "Upcoming" includes active upcoming and in-progress activities; "Past"
  includes ended/completed/cancelled activities for **current memberships**.
- Importantly, `GET /me/activities` currently filters `left_at IS NULL`.
  We do NOT present left activities or fabricated full attendance history.
  Extending history would require an explicit RLS-safe backend feature.
- My Events cards display server-supplied title, category, start time,
  venue and status, plus **Joined / Checked in** based on actual
  `attendance_status`. Unread counts use the existing metadata-only
  notification feed; no message bodies, personal contacts or tokens
  are persisted.
- **Open chat** still routes straight to `JoinedChatPanel` with the
  existing authenticated chat-access endpoint; the UI only offers the
  button during the known 20-hour closure window and while joined.
  **Event details** keeps the existing origin-aware Back to My Events.
  Events with closed chats still retain their details.
- Added `mobile/MyEventsPanel.tsx`, `mobile/myEvents.ts`,
  `mobile/tests/myEvents.test.mjs`,
  `mobile/tests/myEventsUI.test.mjs`. Updated regression tests that
  previously assumed My Events buttons were directly in App.tsx.
- No new packages, schema migrations, backend changes, permissions or
  account changes. **Pending:** the full Windows TypeScript + unit suite
  and physical-device verification: two tabs, Past state, checked-in
  badge, direct chat, expiry, Refresh, Event details and Back.


## Organize 2.0 — three-step activity wizard (17 November 2026)

- The user confirmed Explore 2.0 works on their iPhone and requested the next
  development step: a clearer creation/editing flow for organizers.
- Backed up the preceding working code on
  `backup/iphone-working-20261117-explore-2`, commit
  `4cdcd869a8f19ba44642a8beb998722cf456809f`.
- Organizer event creation and editing now share **3 steps**:
  **Basics** (title, category presets, description), **When & where**
  (venue/map pin, local date/time, existing 10-minute quick-test schedule),
  and **Review & publish** (capacity, registration toggle, optional
  attendance/check-in, preview of submitted information).
- **Continue** checks required fields, map coordinates, chronological event
  times and the existing 14-day publication window. The final publish
  still calls the unchanged authoritative `validateActivityDraft` and the
  existing `POST /activities` or `PUT /activities/{id}` endpoint.
- Closing or switching away from an unsaved editor now asks for confirmation,
  and changes survive switching wizard steps. A completed wizard still
  requires a deliberate **Publish activity / Save changes** tap.
- Main app scroll moves to the top when the wizard starts or moves steps,
  reducing mobile navigation friction.
- Existing organizer management, lifecycle cancellation, check-in, RFID
  station assignment and event-state APIs are unchanged; no new database
  permissions, migrations, dependencies or backend deploy.
- Added `mobile/organizerWizard.ts`,
  `mobile/tests/organizerWizard.test.mjs` and
  `mobile/tests/organizerWizardUI.test.mjs`.
- **Pending:** full TypeScript and Node test run on the user's Windows,
  then a real iPhone create/edit flow. Verify negative cases (missing title,
  invalid date/map pin), quick demo timing, and that cancel/attendance
  management still works. No claim of passing tests before those checks.


## Explore 2.0 — 17 November 2026

- The user confirmed the dedicated Activity Details screen works on their
  iPhone and asked to continue to the next planned product milestone.
- Saved the current tested source at recovery branch
  `backup/iphone-working-20261117-activity-details`, commit
  `1185dd68a3ed727abe200d5b1cbc19c2762e8bf1`.
- Explore now offers **Map / List** modes (Map is the default). The map
  retains the same existing, interactive activity markers. Map mode shows
  three quick preview cards; List mode presents up to 20 cards, then a
  **Show more** control for additional events.
- Cards use actual event title, category, description, location, start time,
  registration-open flag and total capacity. A tap opens the existing
  Activity Details screen without bypassing its membership and chat gates.
  No inferred remaining capacity, ratings or stock imagery are shown.
- Search remains title/description/category/location text search. Category
  chips remain available; the redundant manual category text field was
  removed. Added time chips **Any time / Today / Next 7 days**, plus a
  reset button for empty searches. Results sort by actual start time.
  Today uses the phone's local calendar. The list is computed from the
  existing server-visible events, without requesting device location.
- Added `mobile/ExploreActivityCard.tsx`,
  `mobile/exploreFilters.ts`, and associated Node 22 tests
  `exploreFilters.test.mjs` and `exploreUI.test.mjs`. Updated the old
  category-navigation source assertion to match category chips.
- This is mobile-only: no Supabase migrations, backend deploy, new npm
  dependencies, GPS permissions or changes to login/chat. **Pending:**
  full Windows TypeScript/unit test run and physical iPhone Map/List,
  time chip, search, details navigation and load-more acceptance.


## Dedicated Activity Details screen — 17 November 2026

- The user confirmed the previous messenger release runs on iPhone; chat
  styling and richer messaging can wait while core activity discovery improves.
- Preserved the latest user-tested source at
  `backup/iphone-working-20261117-before-activity-details`
  (commit `964f38b1efe82b872356f837d4f2a012d4b02505`).
- Activity markers and Explore list cards now open a dedicated full-screen
  **Activity details** page. It shows category, registration status, title,
  schedule, description, capacity, attendance expectation and a fixed map pin.
- My Events → Event details opens the same page, while **Back** returns to
  My Events; opening an event after organizing it returns to Organize. Back
  from an Explore marker/list returns to Explore. Existing one-tap **Open chat**
  from My Events is unchanged.
- Participant action buttons retain the existing authenticated Join/Leave API
  and the backend's capacity and registration rules; they stay disabled until
  the selected event's current participation has actually been checked. Chat
  access remains gated by server-authorized chat availability and membership.
  Read-only cancellation and existing chat closure are unchanged.
- Switching events now synchronously clears the previous event's membership,
  messages, draft and chat access before rendering the next detail screen.
  This prevents a transient wrong-account/wrong-activity Join/Leave state.
- New source: `mobile/ActivityDetailsPanel.tsx`,
  `mobile/activityDetails.ts`, and
  `mobile/tests/activityDetails.test.mjs`. No new packages,
  permissions, backend deployment or SQL migration.
- **Still pending:** Windows TypeScript check and complete mobile test suite;
  physical iPhone validation of marker/list → details → Join/Leave/chat →
  Back from Explore/My Events/Organize. Do not claim this UI is device-tested
  until the user verifies it.


Repository baseline: **15 October 2026**. Feature branch updates: **16 November 2026**. This file separates source changes from live verification.

## Instagram-style username or email sign-in — 16 November 2026

- User confirmed secure quick switching works but requested login by Gmail
  address **or** a real username, not by email only. Display name remains
  separate from unique @username.
- Preserved the current known-good source in
  `backup/iphone-working-20261116-quick-signin` at commit
  `789a5fc229f69039d0130ba5fa4946b1214260ca`.
- Added `public.account_usernames` with a unique, case-insensitive
  3–30-character handle, protected by RLS and zero anonymous/
  authenticated direct table SELECT grants. Migration
  `activitymap_username_login_20261116` applied on Supabase.
  New registration claims usernames via a trigger; old accounts can set
  theirs using a caller-authorized `claim_username` RPC.
- Server-only handle→email resolver is gated by a 256-bit random
  secret stored only in Render (environment
  `USERNAME_LOOKUP_SECRET`) and as SHA-256 digest in
  `private.username_lookup_keys`; no service-role key or raw
  email lookup exposed to mobile. Configured and verified private
  SQL permissions. Never log/commit the lookup secret.
- `/auth/login` accepts either legacy `email` or new
  `identifier` with email/username/@username and validates the
  password using the existing Supabase GoTrue flow.
  Only successful authentication returns the account's own email,
  so SecureStore quick switching still works.
- `GET /me` now includes verified `username` (or null);
  `PUT /me/username` updates the caller's unique handle.
  Mobile sign in uses **Email or username**, registration has a
  username field, and Profile can set/change username separately
  from public display name. Forgot password continues to require email.
- New backend cases in `backend/tests/test_api.py` cover
  username login, unknown users, secret configuration and
  compatibility; `mobile/tests/usernameLogin.test.mjs`
  validates end-to-end code contracts.
- The backend staging Docker test run for this batch reported
  **86/86 passed** before the final 409 conflict wording change.
  Full mobile TypeScript/tests and a real two-account iPhone acceptance
  remain to be verified. The repository feature PR is not merged.
- This is email-address/password or username/password login, **not**
  Google OAuth / Continue with Google.

## Secure quick sign-in for testing — 16 November 2026

- User reported the member directory works on iPhone but repeated testing
  required retyping email/password on each account change.
- Preserved current known-good source on
  `backup/iphone-working-20261116-chat-members`
  at commit `376c51836157ca170aac985d49c8ee1ad56978ce`.
- Existing `SessionVault` already auto-restored a single account via
  refresh token, but full Sign out removed the only locally saved credential.
  Added `QuickAccountVault` using iOS Expo SecureStore to keep up to three
  deliberately saved test account email/rotating-refresh-token pairs
  (no passwords, access tokens, or plaintext AsyncStorage).
- Profile now offers **Switch account** to clear active authorization
  and account-specific UI while retaining device-secure slots. Sign-in
  screen shows **Saved test accounts** buttons; selected account
  refreshes against backend before any private data is displayed.
  Full **Sign out · Forget saved accounts** wipes the slots and current
  session. A failed/expired saved token removes only that account.
- Improved iOS email/password AutoFill and split registration display-name
  entry from the normal sign-in form. Logout, token rotation,
  cross-account invalidation and existing auth API remain in place.
- Added `mobile/tests/quickAccountVault.test.mjs` for vault behavior,
  concurrent clearing, max-3 slots and token replacement, plus
  `mobile/tests/quickSignInUI.test.mjs` for integration and UI checks.
- **Pending:** full Windows `tsc --noEmit` + mobile test suite, actual
  two-account switch test on iPhone, force-close/reopen restoration test,
  and full logout/forget verification. No backend or database deployment.
  Keep the PR draft and do not merge main until on-device acceptance.
- These multiple stored refresh tokens improve pilot testing only;
  explicitly clear them on shared or untrusted devices.

## Secure chat member directory — 16 November 2026

- User confirmed the prior in-chat search and jump-to-latest work on iPhone
  and requested the next feature autonomously.
- Preserved the known-good previous commit
  `8e6d5c7499905e0447ad92014b612ce644c3a150` on
  `backup/iphone-working-20261116-message-search`.
- Added a **Members** control to the shared group chat, visible from
  Chats, My Events, Organize and Explore. Users can see current
  member nicknames and roles, tap for a minimal in-chat member profile,
  identify **(You)**, and return to existing messages and draft.
- New `public.activity_members(uuid)` SQL RPC applies a strict
  `private.chat_readable(activity_id)` authorization check and
  returns at most 100 active members + organizer, without email,
  phone, arbitrary auth metadata or attendance details. It uses
  user-editable display name only for UI, never for authorization.
  SQL tracked as `database/updates/activity_members_rpc.sql`
  and added to the canonical fresh schema.
- The additive migration `activitymap_chat_members_20261116` was
  applied to the live pilot Supabase project. Read-only DB audit
  confirmed: anonymous execution **false**, signed-in execution
  **true**, fixed empty search_path and explicit chat readability check.
  Existing Supabase Advisor flags checked security-definer RPCs,
  including this function, for manual review.
- Added authenticated `GET /api/v1/activities/{id}/members` endpoint
  with minimal output fields, no-store cache headers and tests for
  unauthenticated caller, scope, no service key, inaccessible chat
  and malformed upstream responses.
- Staging Render deploy `dep-dbth2nrbc2fs73f6cngg` is **LIVE**;
  its Docker build finished with **76 passed, 1 warning**.
- New `mobile/tests/chatMembersUI.test.mjs` covers mobile
  member visibility, privacy and source wiring. **Full mobile
  TypeScript/tests and actual two-account iPhone member-directory
  acceptance still require the user's Windows launcher**. Do not
  merge the draft feature PR into main until the device run succeeds.

## In-chat search and jump-to-latest — 16 November 2026

- User confirmed the five-tab Chats inbox works on iPhone.
- Backed up that verified source at
  `backup/iphone-working-20261116-chats-inbox`,
  commit `5514aa7812830e667bb60b199d3a74b3930562f5`.
- Shared `ChatScreen.tsx` now provides private, in-memory **Search** for
  only the 100 messages currently returned by the existing API.
  Highlights matching substrings; up/down buttons navigate hits,
  wrap around, and display N-of-M counts. Search state resets on close,
  and terms are never sent to backend or persisted to storage.
- Added an accessible **Latest messages ↓** button when the user
  scrolls away from the bottom of a conversation. The original
  full-screen composer, 2-second chat polling and read-only/20-hour
  closure rules remain unchanged.
- Pure utility `mobile/messageSearch.ts` and behavior tests
  `mobile/tests/messageSearch.test.mjs` added; the same helper was
  mirrored locally into a Node 22 test sandbox and **4/4 behavior
  tests passed**. `mobile/tests/chatSearchUI.test.mjs` adds source
  checks for highlight controls, scroll fallback and jump button.
- **Remaining acceptance:** full TypeScript check + all mobile tests
  in the user's Windows launcher and physical iPhone search behavior
  in Chats/My Events, including hit scrolling and no-match state.
  No server deployment, credentials or database migration required.
- This is intentionally not full-history search. Secure pagination
  could be added later when requested.

## Dedicated Chats tab — 16 November 2026

- User confirmed the one-tap **My Events → Open chat** update works on
  their iPhone and requested autonomous continued development.
- Saved the previous verified phone baseline as
  `backup/iphone-working-20261116-direct-my-events-chat` at commit
  `093d7e83b523cf32dff12e522e228eb9865a3d2d`.
- Added fifth bottom tab, **Chats**, combining authenticated joined and
  organized events, deduplicated by event ID. Each entry directly opens
  the existing group messenger, preserving 20-hour closing/access rules.
- Added search by event title, an Unread filter, per-chat unread counts
  and recent *incoming* message times from the existing 500-message
  metadata feed. Sorts unread first, then by recent incoming activity.
  No full message text is fetched for the inbox list.
- **Back** returns to the originating tab (Chats, My Events or Organize).
  Organizer View messages and the global new-message banner now open
  the conversation directly, instead of detouring through Explore.
- The inbox fetches the caller's joined and organized activities only
  while foregrounded and on its own tab, every 30 seconds.
- New source: `mobile/chatInbox.ts`, `mobile/ChatInboxPanel.tsx`;
  behavioral tests `mobile/tests/chatInbox.test.mjs` and UI/navigation
  contract tests `mobile/tests/chatsTab.test.mjs`.
- Added GitHub Actions `.github/workflows/mobile-checks.yml` to run
  TypeScript + tests for mobile pull requests. It temporarily uses
  npm install because the repository's committed package-lock still
  represents an older Expo SDK and needs regeneration in a separate pass.
- **Pending:** CI confirmation, Windows full TypeScript/mobile tests,
  and physical iPhone 12 mini five-tab layout/connection checks.
  Do not merge the draft feature PR into main until verified.
- Backend and DB unchanged for this step.

## Direct My Events chat navigation — 16 November 2026

- User reported current iPhone build working and requested one-tap chat
  directly from My Events. Before changes, saved working source in
  `backup/iphone-working-20261116-password-recovery` at commit
  `624f4f915611a44f70950a5cbe777b9f3cba842c`.
- Added `mobile/JoinedChatPanel.tsx` as an isolated, full-screen
  authenticated messenger for joined activities. My Events cards now offer
  **Open chat** alongside **Event details**; tapping Open chat does not
  switch to Explore or force the user to scroll to the event details panel.
- Back returns to My Events and the same event list. Direct chat uses
  existing chat-access and messages APIs, honors read-only/20-hour closure,
  polls every two seconds only while the app is foregrounded, and advances
  per-account secure read watermarks when incoming messages are shown.
- Old Explore chat and event details remain unchanged. New direct-chat
  state is cleared on logout and fresh login; a key tied to user/event
  remounts the chat for a new account or event.
- Added `mobile/tests/joinedChatNavigation.test.mjs` for one-tap
  navigation, auth-gated fetching, read receipts, read-only sends and
  Back behavior. **Full Windows TypeScript check/mobile test suite
  and iPhone two-account QA are pending.** No backend deployment or DB
  migration needed; this is a mobile-only UX change.
- Next on-device acceptance: My Events → Open chat → send/receive →
  unread badge clears → Back returns My Events; repeat for a second
  activity and verify event-details navigation still works.

## Password recovery for Expo Go — 16 November 2026

- The user confirmed iPhone unread message badges work.
- Previous known-good working iPhone source preserved at
  `backup/iphone-working-20261116-unread-badges`
  (commit `5cf5f8802d7580ce361343e7b5bcd6c76e546323`).
- Added `Forgot password?` on the mobile sign-in screen; email-based
  request uses `POST /api/v1/auth/forgot-password`, always gives a
  generic 202 response, and never reveals registered email identities.
- Added a browser-only `/auth/reset` recovery page for Supabase's
  implicit token-in-fragment flow, with strict CSP, no-store and no-referrer
  headers, immediate fragment removal, and POST password update via the
  account-scoped GoTrue endpoint (no service-role credentials).
- New backend pytest contracts cover validation, identity privacy,
  token leakage, expired links and error responses. Docker build returned
  **71 passed, 1 warning** on staging deployment
  `dep-dbtghcnf3r2c73b7frgg`.
- Real delivery, link validity, and mobile device acceptance are **not yet
  verified**. The staging reset redirect needs to be allowlisted once in
  Supabase Auth URL Configuration:
  `https://activitymap-api-staging.onrender.com/auth/reset`.
- Expo Go cannot receive remote push notifications. Native iOS push
  requires a signed development build and Apple Developer credentials;
  no push permissions requested or promises of background delivery yet.
- Keep this code on the feature branch until user tests the complete
  reset flow using a controlled test account.

## Foreground unread messages — 16 November 2026

- The user confirmed the previous editable-profile update on iPhone.
- Recovery branch `backup/iphone-working-20261116-editable-profile`
  preserves commit `acba751ccd554ad431a97faf963647e6046fb1c2`
  before this feature.
- Added `GET /api/v1/me/chat-notifications`: uses the caller's JWT and
  existing Supabase RLS on messages and chats; returns at most 500 incoming
  message IDs, activity IDs and timestamps, never message content.
- Render staging deployment `dep-dbtgbu6tlv9c73fa4kvg` is **LIVE**;
  Docker backend tests passed **56/56**.
- Added device-local, per-account secure read watermarks, foreground-only
  15-second polling, in-app new-message banner, My Events and Organize tab
  badges, per-event counts, and clear-on-opening-chat behavior.
- First run baselines existing history as read; later incoming messages
  count as unread. This is a **device-local preview** with a recent-500
  server feed, not cross-device synchronized receipts, APNs or FCM push.
- Added `mobile/tests/unreadTracker.test.mjs` (six behavior tests) and
  `mobile/tests/unreadUI.test.mjs` (source contract checks). Fixed a
  navigation test assertion for the changed BottomTabs props.
  **Full Windows TypeScript + mobile test run and live iPhone two-account
  verification are still pending.** Do not merge `main` yet.
- Next: test with two separate signed-in pilot accounts and events with
  read-only/expired chats. Only then design server-synced receipts and
  opt-in push notifications for standalone signed builds.

## Editable profile nickname — 16 November 2026

- User confirmed the prior sender-name integration works on iPhone.
- Saved the prior source at branch
  `backup/iphone-working-20261116-sender-names` (commit
  `f5653a03d37fdd3a5ded9c8fb5389d13bfdd662b`).
- Added the authenticated `PUT /api/v1/me` endpoint for updating *only*
  the caller's self-selected display name via Supabase GoTrue, forwarding
  their own verified bearer token and the public API key. No service-role
  credentials, raw Auth table access, account ID input or authorization
  decisions based on the nickname.
- Display names are trimmed, bounded to 80 characters, and checked for
  control characters. The mobile Profile tab includes Edit/Cancel/Save
  actions with error and loading states; after save the app attempts a
  refresh-token rotation so new chat messages use updated JWT metadata.
- Render staging deployment `dep-dbtg4qff3r2c73b6euq0` reached `live`;
  Docker verified **54/54 backend tests**. The new mobile source guard
  test is committed, but **device testing and full mobile typecheck/tests
  remain pending**.
- The existing sender-name snapshot design is intentional: earlier
  messages keep their original name, and editing a nickname never
  changes `sender_id` or privilege. Sign-out and session recovery
  remain untouched.
- Next iPhone acceptance: edit your nickname, verify Profile persists
  after restart, send a *new* message in a joined event and confirm the
  other test account sees the new name. Test Cancel and invalid names.
  Do not merge into `main` until these pass.

## Secure session recovery follow-up — 16 November 2026

- Last user-tested iPhone build saved to recovery branch
  `backup/iphone-working-20261116-after-navigation` at commit
  `97beb60beebfc81fbf5970ac2c62b60e4cf716f7`.
- Added `expo-secure-store@~58.0.3`, the version documented for Expo SDK
  58 and included in Expo Go. Only the account email and refresh token are
  persisted in device-secure storage; access tokens remain in memory.
- On launch the mobile app loads the saved refresh token, calls the existing
  `/auth/refresh` API, and replaces it after rotation. A verified 401 clears
  the saved token; a network error does not delete it. Sign out clears memory
  and attempts to remove the secure stored credential.
- Native dependency preflight now checks all manifest requirements and
  installed `expo-secure-store`, so the Windows launcher installs missing
  modules before showing the iPhone QR code, including with `-SkipInstall`.
  Regenerated package-lock remains a local file until committed from an
  internet-connected Windows machine.
- New vault test suite: 6/6 passed independently on Node 22.16 with
  `--experimental-strip-types`; newly added SDK and UI contract tests
  have not yet been run together with the full Expo 58 installation.
- Real-device acceptance pending: login → close/relaunch → auto-restore;
  Sign out → close/relaunch → login required; no-internet launch; expired
  session. Do not merge into `main` until these pass.
- Remaining security hardening: server-side session revocation on logout,
  protected keychain migration across standalone app identifiers and
  threat model for shared devices.

## Navigation and profile follow-up — 16 November 2026

- The user reported the previous chat and local time improvements work on iPhone.
- Saved the last user-tested source revision at GitHub branch
  `backup/iphone-working-20261116` (commit `52682aa16a8addbe4a3dc13f612e27d8e734a59f`).
  This is a GitHub recovery branch, **not** a signed iOS/Android release.
- Added bottom navigation for Explore, My Events, Organize and Profile;
  profile shows the signed-in email and counts derived from the existing
  `/me/activities` response, without claiming profile editing support.
- Explore includes scrollable category chips from the currently discoverable
  events, preserving free-text search. Moving to a hidden tab now pauses
  selected-activity polling; group chat remains full-screen.
- Added navigation-focused source-level checks plus existing TSX parse guard.
  **Updated code has not yet been typechecked or tried on a physical device**.
  Before merging into main, run `npm run typecheck`, `npm test`,
  `npx expo install --check`, and exercise all four tabs on an iPhone.
- Existing `mobile/package-lock.json` migration caveat still applies:
  SDK 58 is installed and working on the user's PC, while the repository's
  checked-in lockfile previously targeted SDK 57.

## Mobile usability iteration — 16 November 2026

- User confirmed ActivityMap registration/launch and reported friction in chat and
  event time editing on a real iPhone.
- Added a dedicated group chat screen with bubble alignment, day separators,
  local HH:mm timestamps, keyboard-aware composer, and read-only notice.
  Existing two-second polling and session protections remain in the app.
- Replaced raw ISO-8601 date/time entry with local DD.MM.YYYY and HH:mm fields
  for starts, ends and optional check-in. Conversion happens only when saving;
  backend validation still enforces the 14-day window and check-in rules.
  An unchanged edit preserves PostgreSQL microsecond timestamps.
- Added five tests for timestamp conversion (passed under local Node.js 22) and
  contract checks for the chat/date UI source. The full Expo 58 typecheck,
  tests and physical iPhone interface **have not yet been independently run
  after this change**. Only the mobile feature branch was modified.
- Next verification: pull the branch on Windows, rerun TypeScript and mobile
  tests through the Expo launcher, check real message layout and date editing
  on iPhone, then revise based on hands-on feedback.

## Available source

- Canonical FastAPI/Supabase backend and React Native/Expo Android project.
- Authentication source now provides refresh-token rotation and an in-memory mobile renewal path (pending end-to-end validation).
- Database rules for 14-day publication, in-progress Join, capacity, soft Leave, private attendance, cancellation/expiry and moderation.
- Participant text messaging, My Activities and own arrival display in the mobile source.
- Organizer mobile source now includes three-screen navigation, searchable event cards, create/edit, map pin placement, lifecycle actions, attendance and station assignment (pending independent typecheck/live test).
- Chat read access and metadata now use a 20-hour window in the fresh schema; a reviewed migration script is provided for an existing canonical installation (not applied live).
- Organizer APIs for publication/edit/state, manual arrival and station assignment.
- Admin card-enrollment API; device assignment retrieval and RFID-only check-in.
- ESP32 sketch with TLS CA validation, bounded Wi-Fi connection attempts, event confirmation and success only after server confirmation.

## Baseline verification (15 October 2026, before current feature branch)

- FastAPI: **26 tests passed**.
- PostgreSQL/PGlite: **11 rule/access scenarios passed** (12 tests including their parent suite).
- Mobile: TypeScript check passed; Expo dependency check passed; Android JavaScript/Hermes bundle exported successfully (613 modules).
- Fresh database schema applied successfully in the local PostgreSQL-compatible test engine.

**Do not treat the baseline results above as current branch test results.**

Node test-runner compatibility (16 November): confirmed an extensionless TypeScript import in `mobile/api.ts` could not be resolved by Node 22 ESM; fixed it to `./apiConfig.ts` and enabled TypeScript extension imports. On a local Node 22 instance, 13 relevant tests (six session-epoch tests, five HTTPS-config tests, two API smoke tests) passed; the isolated API/config/session modules also passed strict TypeScript checking with a local environment typing stub. This is **not** the full project `npm test`, Expo typecheck or Android integration.\n\nAccount isolation review (16 November): a `SessionEpoch` invalidates in-flight authenticated responses on sign-out/new login while retaining continuity through routine JWT renewal. The mobile UI checks it before applying profile, participation, chat, join/leave, and event-management responses. Foreground state stops chat/check-in polling when the app is backgrounded. Six `SessionEpoch` tests passed on local Node.js 22, and the standalone module passed a strict TypeScript check. Full Expo/Android build and integration tests remain pending.

Additional security review (16 November): outgoing credential-bearing mobile requests require HTTPS outside loopback/Android emulator hosts, access/refresh token responses include `Cache-Control: no-store`, and `GET /api/v1/me` exposes only the authenticated caller's ID for organizer/chat UI. Five TLS-policy tests passed on local Node 22; live backend/device verification is still pending.\n\nAdditional review (16 November): mobile chat drafts now survive token refresh, form/network actions prevent duplicate rapid taps, and organizer attendee records remain visible even when the RFID station endpoint fails. API request timeout now covers both headers and response body. These changes have not undergone a complete Android build.

 On 16 November, pure organizer validation (6 scenarios) and shared API error handling (8 scenarios, including response-body timeout) passed independent JavaScript execution after removing TypeScript annotations. Full Node 22 tests, mobile TypeScript checks, FastAPI tests and PGlite checks remain pending because GitHub Actions runs fail before a runner starts (see issue #3). Added `GET /ready` checks database reachability without revealing errors. No live Supabase project or Android/ESP32 validation has been completed. The five-second hardware target is unmeasured.

Verification hardening (16 November): fixed millisecond clock drift in PostgreSQL test fixtures and added negative SQL scenarios for arrivals before the -15-minute opening and after the +30-minute closing. The staging smoke client now refuses HTTP redirects and redacts error response bodies, with offline unit tests. These new PGlite/Python cases are committed but have **not** been executed on the blocked CI runner.\n\nAttendance policy review (16 November): the fresh SQL schema, FastAPI validation, organizer form and RFID/manual scanner gates now enforce -15/+30 minutes relative to event start. Corrected staging readiness routing and test fixture windows, added offline routing tests. Eight organizer validation unit cases passed an isolated JavaScript evaluation after TS type stripping; the PGlite/pytest suites still await an executable CI runner. Existing database installations need a separate reviewed migration; none was applied.\n\nLatest fixes (16 November): staging now validates an HTTPS-only backend origin (except loopback) before sending test credentials; it refuses URLs with embedded passwords, query fragments, or paths. Windows local verification now includes the staging URL/security unit tests. Event editing now preserves the exact PostgreSQL microsecond timestamps when the schedule is untouched so in-progress events can update their titles/descriptions without being mistaken for rescheduled events. **Ten organizer validation cases passed an isolated JavaScript execution after removing TypeScript annotations**; a full Expo build and database integration remain unverified.

## Rapid integration fixes — 16 November 2026

- **Organizer input:** reject impossible calendar dates (e.g. 30 February). An isolated JS execution of the checked-in TypeScript-stripped validation suite passed **12/12** scenarios, including the new demo preset; full Node/Expo tests remain outstanding.
- **Fast demo path:** Organize → Create activity → **Quick test: event starts in 10 min** fills a check-in-ready two-hour event while respecting the database's -15/+30-minute attendance bounds. It does not bypass actual API or database checks.
- **App freshness:** discovery refreshes on foreground after returning from background, dropping responses from obsolete foreground cycles; Android behavior has not been device-tested.
- **ESP32 TLS:** firmware waits up to eight seconds for plausible SNTP time before certificate-verified HTTPS; it refuses a scan if time sync fails. The sketch has **not** yet been compiled on a physical ESP32.
- **Windows verification:** local script now accepts Python 3.12 or 3.13, including python-on-PATH fallback. Still requires Node.js 22, packages, and local execution.

GitHub Actions remains blocked before runner allocation. These code fixes are committed only to PR #2; they do not establish a completed Android/Supabase/RFID integration.

## Live Supabase staging — 16 November 2026

- A dedicated free-tier Supabase project named **ActivityMap** was created in the Seoul region (project ref `czledzfecigynsfnufny`; API origin `https://czledzfecigynsfnufny.supabase.co`).
- Fresh empty-project `database/schema.sql` was applied successfully through the connected Supabase migration tool. Existing installations were not touched.
- Verified **six public tables** (`activities`, `stations`, `card_links`, `participations`, `chats`, `messages`), all with RLS enabled; **four SELECT policies** and **five essential RPCs** are present.
- Live privilege checks: anonymous callers cannot execute `join_activity`; authenticated callers can, while table/RPC rules enforce individual access. The anonymous `hardware_check_in` RPC is deliberately exposed for ESP32 and validates the revocable device key inside SQL; this design raises a security-advisor warning and needs abuse/rate-limit review before production.
- Supabase security advisor also flags all intentionally privileged `SECURITY DEFINER` RPCs and three private-by-design tables without SELECT policies. These are **not** blanket proof of vulnerabilities, and are **not** cleared for production without explicit authorization/abuse tests.
- No Auth test users, HTTPS-hosted FastAPI instance, deployed Expo Android app, or physical RFID station has been validated against this project. The `backend/.env.example` staging template now contains the real project URL and **publishable-only** API key; copy it to untracked `backend/.env`. Never use service-role/secret keys. `scripts/check_supabase_connection.py` performs a read-only HTTPS Data API preflight; **six offline unit tests passed** in an isolated Python 3.13 environment. The preflight has **not** been executed against the live URL from a network-enabled client, so FastAPI end-to-end connectivity is not yet proven.
- GitHub Actions still does not allocate runners; a successful database schema migration is not equivalent to passing the app/integration test suite.

## Android API and hosted backend preparation — 16 November 2026

- The mobile API origin is now required to be a **bare** HTTPS/loopback origin; passing `/api/v1` is rejected rather than silently producing a duplicated `/api/v1/api/v1` path. Six API-origin Node 22 tests passed locally.
- Mobile credential-bearing fetch requests now specify `redirect: 'error'` as a **best-effort** defense against forwarding tokens on redirects. Two additional local Node 22 adapter tests passed; React Native's native redirect behavior must still be checked on Android, and this is not an audited guarantee.
- `backend/Dockerfile` and `backend/.dockerignore` were added for non-root, deployable Python 3.12 hosting with a process health check and `PORT` support; five static checks passed. No Docker image has been built and no cloud host has been deployed.
- A connected deployment provider is still needed for a public HTTPS FastAPI URL, then Expo on a physical device must be configured to use the origin. No live end-to-end Android/ESP32 integration claim is made.

## Late 16 November — discovery freshness and deployment preparation

- Expo Explore now filters out cancelled/completed events, malformed end
  timestamps and activities at or past `end_at`; it refreshes the local
  clock every 30 seconds in the foreground. A selected event's successful
  backend poll also updates its card/marker state in the Explore list.
- **4/4 discovery unit tests passed** on local Node.js 22; the isolated
  `mobile/discovery.ts` module passed strict TypeScript compilation. Full
  Expo typecheck and Android rendering are **not** verified.
- Added a Render `render.yaml` Blueprint for a free-tier Singapore Docker
  staging API using the current feature branch. Future auto-deploy is disabled,
  and the publishable Supabase key must be provided to Render during initial
  setup. YAML structure passed an offline parsing check; **no Render service
  has been created**.
- The connected Render account reports a workspace `My Workspace`, but
  its tool requires **explicit selection of a workspace** before service
  creation. Do not auto-select it. An approval and an integration deployment
  are still pending.

## Render staging deployed — 16 November 2026

- Connected Render workspace `My Workspace` successfully fetched the private
  ActivityMap feature branch. A **free** Docker service
  [`activitymap-api-staging`](https://dashboard.render.com/web/srv-dbtee7rm8hqs73amd8t0)
  is deployed in Singapore at `https://activitymap-api-staging.onrender.com`.
  The first deploy `dep-dbtee8jm8hqs73amdbbg` reached **live** status,
  and Render application logs show Uvicorn startup completed. Automatic
  deployment is disabled; subsequent pushes are **not** on the server until
  deliberately deployed.
- Its `SUPABASE_URL` and `SUPABASE_ANON_KEY` are configured with the
  separate staging project and a public publishable key (no service-role key).
- **HTTP readiness is not yet verified:** external requests from this
  environment failed to reach the host, so Render's `live` service status
  should not be mistaken for a confirmed `/ready` response or an end-to-end
  authenticated user session.
- `scripts/check_deployed_api.py` now performs five read-only, no-credential
  probes from a network-connected computer (`/health`, `/ready`,
  `/api/v1/activities`, `/api/v1/me`, `/openapi.json`).
  `scripts/verify_windows.ps1 -CheckRender` enables it. **Six offline probe
  unit tests passed**, combined with six previous Supabase preflight tests.
- The mobile example config points to the deployed HTTPS origin.
  The shared mobile API permits 75 seconds for the first public
  `GET /activities` on sleeping free-tier hosting, while writes remain at
  20 seconds. The selected **13 Node 22 mobile unit tests passed**; full
  Expo/Android build and physical checks are not yet verified.

## Verified backend integration and test-gated deployment — 16 November 2026

- Render deploy `dep-dbtelerncjis73a25560` reached **live**. Its application
  startup logs include `Supabase startup readiness: passed`, demonstrating
  that the **running FastAPI container** successfully executed a real
  anonymous, read-only Supabase activities query. This still does **not**
  confirm authenticated requests, chat, Android rendering or RFID.
- Render observed a 200 response for `GET /` after a new non-secret service
  index was added. The endpoint provides links to `/docs`, `/health`
  and `/ready`; `/ready` remains the authoritative on-demand check.
- The Dockerfile now has a required pytest build stage. After fixing the
  `backend/.dockerignore` exclusion of `tests/`, the Render build of commit
  `3a6cd18` completed **39/39 FastAPI pytest cases** successfully (one
  Starlette TestClient deprecation warning), before creating the runtime image.
- This is **real Python 3.12 execution inside the Render Docker build**,
  independent of the GitHub Actions runner outage. The mobile and SQL suites
  still require their separate verification.
- Render deploy `dep-dbtem3u1egvs73aduqqg` subsequently reached
  **live** at 2026-11-16 11:38:42 UTC; startup logs once again reported
  `Supabase startup readiness: passed`, and the Render request log shows
  `GET /` → HTTP 200. The running image is commit `3a6cd18`;
  later documentation-only commits are not automatically deployed.

## Android and iPhone preview preparation — 16 November 2026

- Added `mobile/eas.json` with an **internal-distribution Android APK preview**
  profile targeting the shared Render HTTPS API; no production build profile
  is enabled, to avoid accidentally distributing a staging backend.
- Added stable Android package ID `com.sayenooo.activitymap`. The Expo
  dynamic config `mobile/app.config.js` takes an Android-restricted
  `ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY` from the EAS preview environment
  and configures the `react-native-maps` plugin only when the key is present.
  Google Maps API access/billing and signing-certificate SHA-1 restrictions
  must be arranged before a usable standalone APK.
- `mobile/app.json` now permits **both Android and iOS Expo Go previews**.
  Only Android APK distribution is in scope; no iOS native build or store
  release exists.
- Added regression tests for EAS profile, Android package, optional native
  Maps plugin and key isolation. **Ten source-level configuration checks
  passed**; a full Android native build has *not* been executed.
- Added `scripts/start_mobile_demo_windows.ps1` with dependency checks and
  Expo Go QR startup. Full Expo unit/typecheck and actual device acceptance
  have **not** been executed in this environment.
- See [Android demo and APK guide](ANDROID_RELEASE.md) for the Windows
  preview command, EAS build requirements and acceptance criteria.

## iPhone Expo Go SDK 58 compatibility — 16 November 2026

- An actual iPhone screenshot showed Expo Go installed for **SDK 58.0.0**
  rejecting the prior ActivityMap **SDK 57** project.
- Updated `mobile/package.json` to target Expo `~58.0.0`, React 19.3.0,
  React Native 0.88.x and react-native-maps 1.29.11; React typings target
  19.3. These follow current official SDK 58 requirements.
- The previous `mobile/package-lock.json` **still contains SDK 57**
  because this build environment cannot reach the npm registry. Do not
  claim a completed reproducible dependency upgrade. The Windows Expo Go
  launcher detects the stale lock and installed packages via
  `scripts/check_mobile_sdk.cjs`, runs `npm install` plus
  `npx expo install --fix --npm`, and restarts Metro with `--clear`.
  The first online run regenerates `mobile/package-lock.json` locally.
- The SDK migration checker passed five local Node.js 22 fixture tests
  covering matched and stale lockfiles, installed SDK57, and unsupported
  manifests; the full updated Expo TypeScript/runtime suite **still must
  be run in the user's Windows environment**.
- `scripts/verify_windows.ps1` also checks stale SDK58 dependencies before
  attempting `npm ci`. Existing Render FastAPI deployment remains unaffected.
- Required iPhone acceptance: scan a new Expo SDK 58 QR code from a fresh
  Metro session, confirm the app opens and maps render, then verify auth/Join
  and participant chat using test accounts.

## Remaining delivery work

| Priority | Task | Proposed lead |
|---|---|---|
| First integration | Confirm kit/loan, wiring and compatibility of three test cards | Anna |
| First integration | Fresh Supabase setup, RLS/PostgREST/Auth validation and reachable HTTPS backend | Anna + Zhansaya |
| First integration | Run Android map, Join and chat against that backend | Paul |
| Hardware | Compile on selected ESP32 toolchain (arduino-cli unavailable so far; sketches not compiled), provision secret/CA, run the physical checklist of `hardware/docs/GUIDE_HARDWARE.md` section 14 (reader, connection_test, enrollment, two events, ten timed trials); guide, test sketches, OLED and contract test are in place (28 November) | Anna + Zhansaya |
| UI | Validate newly added organizer forms, station picker, attendance list and manual confirmation on Android/Supabase | Shared |
| UI | Profile editing, display names and session refresh | Paul + Zhansaya |
| Validation | Concurrent join/reassignment checks against live PostgreSQL; ten timed trials; two events/three accounts/three cards | Shared |
| Delivery | Confirm remaining dates/effort and record actual demonstration results | Shared |

An existing Supabase installation needs a separately reviewed data migration. The fresh schema must not be used as a reset script. No live database, device or deployment was modified during the repository cleanup.
