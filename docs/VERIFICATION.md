# Verification and demonstration

**Current candidate:** [v339 test report and evidence](RELEASE_CANDIDATE_V339.md). The procedures below include historical iterations. For this candidate, Join/Leave close at start and group chat closes at scheduled end or terminal state. The historical smoke script still expects the 20-hour policy: do not run it against the current staging candidate.

## Automated checks

| Command (from component directory) | Coverage | Limit |
|---|---|---|
| `python -m pytest -q` in `backend` | API authorization, validation, RFID-only contract, failure handling and soft-leave RPC | Supabase responses are mocked |
| `npm test` in `database` | Real PostgreSQL/PGlite transactions, rule checks and RLS with minimal Auth fixtures | Does not emulate Supabase Auth HTTP/PostgREST or concurrent network requests |
| `npm run typecheck` in `mobile` | TypeScript source consistency | Does not run the Android UI |
| `npm test` in `mobile` | Organizer validation, shared API errors, transport security and session-epoch isolation | Node.js 22 strip-types, no Android/native rendering |
| `npx expo install --check` in `mobile` | Expo dependency compatibility | Does not verify a device map |
| `npx expo export --platform android` in `mobile` | Metro/Hermes bundle generation | Does not install or run an Android app |

Offline staging URL-origin security, routing and credential-leakage/redirect checks can run from repository root via `python -m unittest discover -s scripts/tests -v` and are included in the API CI job. The smoke client validates a bare HTTPS origin (loopback HTTP for local testing only), rejects embedded URL credentials/query fragments, refuses HTTP redirects and redacts server error bodies. The smoke test uses root-level `/health` and `/ready`; remaining endpoints use `/api/v1`.

The API adapter must import `./apiConfig.ts` (not an extensionless path), otherwise Node 22's native test loader fails before running assertions. `mobile/tsconfig.json` enables `allowImportingTsExtensions` for its no-emit build.

GitHub Actions is configured for API, database and mobile checks on pushes and pull requests, including mobile unit tests. As of 16 Nov 2026 jobs failed before runner allocation and no steps executed; see [CI blocker](https://github.com/sayenooo/ActivityMap/issues/3). This is not a passing test result.

## Deployment readiness

`GET /health` checks only that the FastAPI process is running. `GET /ready` performs a read-only Supabase activities query. A `200 {\"status\":\"ready\"}` response confirms API-to-database access, **not** Auth, RLS security, chats or the RFID station. It returns a generic 503 without database details when unavailable.

## Required live demonstration

Use **three test accounts, three linked compatible cards, one station and two activities in sequence**. Use an isolated Supabase project and a backend reachable by both Android and ESP32 over HTTPS.

| Scenario | Pass condition |
|---|---|
| Discover and join | User finds a marker, views details, joins once, sees My Activities and participant messages |
| Session renewal | Authenticate, renew token via refresh endpoint, verify the old refresh token is not reused and logout clears local in-memory values |
| Cross-account isolation | Open activity/chat as account A, start a slow network call, sign out and sign in as account B, then confirm A's messages, membership, organizer data and pending responses never appear under B |
| Background polling | Select an event, background the app and verify attendance/chat polling ceases; reopen and verify the selected event refreshes automatically |
| Publish/reschedule | Past starts and starts beyond 14 days are rejected; exactly 14 days is allowed |
| Participation | Duplicate join/capacity rejection; joining before the start works; at/after the start it fails; leaving removes chat access and retains arrival history |
| Enrollment | Authorized admin pairs each test card with the correct account, with participant present |
| Valid tap | Correct event/user becomes CHECKED_IN; timestamp and method are visible; earliest scan is event start minus 15 minutes, latest is strictly before start plus 30 minutes |
| Duplicate/invalid tap | Repeated tap adds no attendance; unknown card, nonmember, scans before -15 minutes and scans at/after +30 minutes all fail |
| Station reuse | First event ends, station is assigned/confirmed for the second; old assignment cannot receive new scans |
| Connectivity failure | No new success feedback when offline; after connection returns, organizer can confirm manually within the window |
| Access control | Participant cannot read another person's card link/full attendance list or use organizer/admin actions |
| Lifecycle | At scheduled end, completion or cancellation, group chat access closes; verify already-open views and late requests |

## Timing sheet

Measure **from physical card tap to visible confirmation in the Android app**, not from API acceptance. Record ten connected trials and whether each took at most five seconds. Target: at least 9/10. Record API/network errors separately; do not silently omit failed trials.

| Trial | Card alias | Tap time | App confirmation time | Delay (s) | Outcome / error |
|---|---|---|---|---|---|
| 1–10 | Fill during test | | | | |

A simulated API request is useful for integration checks but does not meet the physical-station deliverable. If the station fails on demo day, show manual confirmation and report the hardware failure explicitly.

## Optional two-account staging smoke test

The guarded `scripts/smoke_staging.py` test checks a real HTTPS FastAPI + Supabase **test** deployment (not local mocks). It requires two existing, email-verified test accounts and an isolated staging database. It creates one temporary activity, verifies access and records a manual arrival, then **cancels** that activity (does not delete historic test data). Do not point this at a production backend.

Set the following environment variables *locally* (never commit values):
- `ACTIVITYMAP_TEST_ONLY=YES`
- `ACTIVITYMAP_API_BASE_URL=https://your-staging-api.example`
- `ACTIVITYMAP_ORGANIZER_EMAIL` and `ACTIVITYMAP_ORGANIZER_PASSWORD`
- `ACTIVITYMAP_PARTICIPANT_EMAIL` and `ACTIVITYMAP_PARTICIPANT_PASSWORD`

Then run `python scripts/smoke_staging.py` from the repository root. The script tests token rotation, discovery, join/leave, chat visibility, manual check-in, cancellation and the 20-hour expiry metadata. It does **not** verify actual Android map rendering, RFID UID pairing, physical device timings, role security for all endpoints or the 20-hour expiry by waiting 20 real hours. Those remain separate checks.


## v86 — two-account invitation → registration → chat journey (18 November 2026)

The existing guarded staging smoke already tests event publication, public Explore
discovery, explicit registration, group messaging, manual check-in, leave, access
revocation, cancellation, and read-only chat closure metadata. **v86 adds an optional
private invitation stage before Join, between two authorized test friends.**

### Offline preflight (safe; no passwords, network or real DMs)

From the repository root run:

    py -3.12 -m unittest discover -s scripts/tests -v

The new test_journey_v86.py uses a fake API to check nine-line public invitations,
both-sided accepted-friendship gating, a recipient's exact message, no implicit
registration, invalid/tampered responses, and safe cleanup ordering.
This does not prove real Supabase access, iPhone UI, or production readiness.

### Optional isolated-staging journey (creates and cancels test data)

Only use a separate, disposable FastAPI/Supabase/Auth TEST project and TWO
email-verified test users who are **already mutually accepted friends**.
Never point this script at a real-user database. Set locally and do not commit:

- ACTIVITYMAP_TEST_ONLY=YES (mandatory test-data mutation gate)
- ACTIVITYMAP_API_BASE_URL=https://your-isolated-staging-api.example
- ACTIVITYMAP_ORGANIZER_EMAIL and ACTIVITYMAP_ORGANIZER_PASSWORD
- ACTIVITYMAP_PARTICIPANT_EMAIL and ACTIVITYMAP_PARTICIPANT_PASSWORD
- ACTIVITYMAP_INVITATION_SMOKE=YES (extra opt-in for a private test DM)

From the repository root execute:

    py -3.12 scripts\smoke_staging.py

The extended acceptance path is:
**Publish → Explore discover → test-only DM invitation → recipient receives
the exact public event UUID → no implicit participation → explicit Join →
My Events → group chat → manual arrival → Leave revokes group chat →
organizer cancellation / read-only chat closure metadata.**

The friendship status on BOTH accounts is checked before creating an event
or sending any private text. The invitation contains only public event
details; it is not an invite token or proof of current registration status.
No friendship requests are sent. The script cancels its activity in a
finally block, but cancelled test events remain in staging history.
If cleanup fails, investigate the isolated project.

Set ACTIVITYMAP_INVITATION_SMOKE=NO or leave it unset to preserve the old
smoke behavior without direct messages. The HTTP client rejects redirects,
redacts error responses and requires HTTPS except for loopback development.

**Not yet verified by this script:** an actual iPhone/Android organizer wizard,
map rendering, share UI, small-screen touch targets, network/keyboard behavior,
cross-account UI isolation, expiry after 20 real hours, or physical RFID tapping.
Those require a supervised end-to-end device test and real user acceptance.


## v87 — quick Invite friend in My Events (18 November 2026)

The authenticated **My Events → Upcoming / Today** cards now expose a
small-screen-friendly **Invite friend** action when the account is still joined,
the event is active and unexpired, its public UUID and date are valid, and
the server actually supplied a registration-open boolean. Completed, cancelled,
expired, departed, mismatched and malformed rows cannot start this flow.

Tapping Invite friend opens the existing `ActivityInvitePicker70` using the
current account JWT. It displays **accepted friends only** and does not send a
friend request, search global users or send a DM on selection. Selecting a
friend creates an **unsent** public `activityShare.ts` invitation preview in
the existing private chat. An existing encrypted draft is not overwritten:
users can insert the invitation only into an empty draft or copy its text.
**Send is always an independent deliberate action.** Invitations do not join
recipients or guarantee registration capacity. Back returns to **My Events**;
invites started from Activity Details still return to Details.

Run `cd mobile && npm run typecheck && npm test` on Windows. The new
`mobile/tests/myEventsInvite87.test.mjs` has 19 isolated validations including
account/member/expiry gating, correct event ID, closed registration text, draft
preview and navigation. The older v70 test was updated to preserve its behavior.
These source-level tests do not prove real Expo Go picker positioning or device
sending; test with two existing accepted friends on a physical device.


## v88 — private chat ↔ shared event navigation (18 November 2026)

A compact, accessible **View event** shortcut appears above the private
conversation when an exact public-ID invitation can be validated from either
the currently prepared invitation preview or the latest 100 loaded DMs.
The preview takes priority. Deleted, edited-away, malformed, oversized and
legacy title-only invitations cannot produce an exact-ID shortcut.

Tapping **View event** does NOT join, reserve, send a private message or
trust a stale DM as event authority. It invokes the existing
`onOpenActivity74` callback, fetches a FRESH public Explore list, checks the
exact matching active/unexpired event, then opens its details. Requests
outliving DM Back/Find or an account session are ignored.

For a successfully resolved event, the details screen offers
**Back to private chat**, returning to the same account-bound DM peer.
Opening a different event clears that return context; account changes,
fresh login and full sign-out also clear it. The original Back destinations
(Explore, My Events, Organize and Calendar) remain unchanged for regular
details navigation. The private conversation is reloaded using the existing
authenticated API upon returning; encrypted text drafts remain account- and
peer-scoped through the existing `useChatDraft`.

Regression tests: `mobile/tests/eventChatNavigation88.test.mjs` (23 tests)
and the updated original Details navigation test. Run `npm run typecheck`
and `npm test` in the mobile directory.

Device acceptance: open an invitation in Chats, tap **View event**, verify
a real active public event opens, tap **Back to private chat**, and verify
the same friend conversation returns. Repeat from a pending My Events
invitation and a regular Explore details page. Verify deleted and expired
invitation events cannot grant access; the latter may show an unavailable
alert after the public refresh. Native navigation and backend acceptance
are not claimed based on source-level tests alone.


## v89 — truthful, phone-first Explore activity cards (19 November 2026)

The **same ExploreActivityCard** is used by Explore Map previews, Explore
List, and the organizer's read-only pre-publish preview. v89 introduces
`activityCardFacts89.ts` as a pure presentation model:

- Registration is shown as **open** only for a valid active event with the
  exact server-supplied `registration_open: true` and an end time later
  than the supplied clock. Closed, cancelled, completed, ended, unknown and
  malformed records do not imply registration is available.
- Duration is computed from timestamp instants and displayed as compact
  days/hours/minutes. Invalid or sub-minute schedules are not advertised.
- Capacity explicitly shows the configured **limit**, not participants or
  remaining spaces. Unknown/invalid limits do not become fake availability.
- Date and venue may wrap to two lines instead of being truncated on small
  devices. A 44pt Show on map action remains separate from View activity.
- Open registration includes a disclosure that a place is **not confirmed**:
  the backend remains authoritative for capacity and explicit Join.

Source files: `mobile/activityCardFacts89.ts`,
`mobile/ExploreActivityCard.tsx`.
Regression suite: `mobile/tests/activityCardFacts89.test.mjs` (**18 tests**).
The existing card, Explore and organizer-preview source assertions were also
updated to check the new model rather than the obsolete literal text.
No image permissions, new third-party SDKs, GPS access or backend mutation.

**Local verification (Windows):**
From the `mobile` directory run `npm run typecheck`, then `npm test`.
On the device, compare a public upcoming event in Explore Map, Explore List,
and Organizer preview, especially with an extra-long title or venue. Verify
an event with registration closed never displays an Open badge, and that
Show on map and Details open the original validated event without joining.
These are acceptance steps, not a claim of device testing.


## v90 — Quick Discover in Explore (19 November 2026)

Under the existing Explore search bar, the **Quick discover** strip now
provides one-tap controls for:
- **Happening now** — only active, discoverable events whose valid
  `start_at <= current time < end_at` interval contains the device time;
- **Today** and **Next 7 days** — reuse the original local calendar filters;
- **Open registration** — independently toggles the existing server-backed
  `registration_open` filter. It never guarantees remaining capacity.

Tap the selected time chip again to return to **Any time**. Selections
preserve the current text search, category, Favorites, and sort order.
A truthful **matching activities** count and a **See matching events in
List** shortcut are available without replacing Map or the original
Details route. The list jump is hidden when Map has zero matching events.
All controls have at least 44pt touch targets and user-triggered actions.
No new endpoint, GPS permission, background monitoring, persistence,
automatic Join or server-side preference.

Technical changes:
- `mobile/exploreFilters.ts`: add `now` with an inclusive start and
  exclusive end, finite timestamps and safe handling for bad filters.
- `mobile/compactExploreFilters.ts`: preserve the Now selection visibly.
- `mobile/App.tsx`: horizontal Quick Discover row, selected-state
  accessibility, result count, one-tap List navigation.
- `mobile/tests/exploreQuick90.test.mjs`: **19 new tests** verifying
  midnight boundaries, expired/invalid events, UI wiring, absence of
  duplicate API calls, accessibility, and existing filters.

On Windows: from `mobile`, run `npm run typecheck`,
`node --experimental-strip-types --test tests/exploreQuick90.test.mjs`,
then `npm test`. For device acceptance: launch Expo, open Explore,
toggle Now and Today, tap Open registration with a closed event present,
verify result count and empty state, then tap **See matching events in
List**, open an actual event, Back to Explore, and check that search and
category are still selected. These are acceptance steps, not a claim
that the app was run on an iPhone.


## v91 — accessible Map Quick Picker (19 November 2026)

The Explore Map now offers a horizontal **Choose an event on the map**
row with compact event-name/venue buttons, visible above the selected
event preview and native MapView. This makes dense or overlapping marker
areas easier to browse on iPhone mini without precise-location access.

Only **currently filtered, discoverable, valid-coordinate pins** enter
the row, in the same order as the existing Map Browser. The pure
`mapQuickPage91` function applies the existing v40 duplicate/invalid-pin
validator and exposes at most **five** events at a time. Focusing a
visible event selects its existing native map marker, updates the
validated event preview, and invokes the existing camera animation.
If Browse/Previous/Next navigates to a pin beyond the current five,
the quick picker shows the page containing that focused pin; the
selected item stays visible in the row. An exact count and page number
are displayed without claiming geographic proximity or spare capacity.
The picker is displayed only once the native map reports ready.

Original Details, Save/Unsave, map fit, Explore List, category,
registration, date, search, Favorites and account boundaries are
unchanged. A tap does **not** join, send, fetch a new private endpoint,
request GPS permission or save an event. React Native controls have a
minimum 58-point tap height and accessible selected states.

Files: `mobile/mapQuickPicker91.ts`, `mobile/App.tsx`,
`mobile/tests/mapQuickPicker91.test.mjs` (22 new tests).

Local validation: run `npm run typecheck`,
`node --experimental-strip-types --test tests/mapQuickPicker91.test.mjs`,
then `npm test`. On device: open Explore > Map, choose a title chip,
verify that the map focuses the correct pin and its Details still opens;
press Next six times with more than five map events to verify the row
switches to the correct page. Repeat with Now / Today and Favorites
filters. No actual device acceptance is claimed from source tests.


## v92 — direct previous/next five map events (19 November 2026)

The v91 Map Quick Picker can be paged without repeated single-pin taps.
When there are **more than five** currently filtered, valid map events,
an accessible row appears: **Previous 5 · Page N of M · Next 5**.
Controls are disabled at the true beginning/end instead of wrapping.
Every deliberate page jump focuses the **first valid event** on the
adjacent page and updates the existing map preview/camera. This is a
different action from v40/v41 Previous/Next, which still moves one
event and can wrap as before.

The pure `mapPickerPageTarget92` function reuses `mapQuickPage91`
and `browsableMapPins`, rejecting unknown page sizes/directions,
empty/corrupt lists, duplicate IDs, invalid coordinates and stale
focus. Inputs are the same **public Explore results** after existing
time, search, registration, Favorites and category filters. No
backend call, guessed location, auto-join, subscription, or private
data is added.

Changes:
- `mobile/mapPickerPage92.ts`: bounded adjacent-page target selection.
- `mobile/App.tsx`: disabled-state, accessible 44pt page buttons.
- `mobile/tests/mapPickerPage92.test.mjs`: **21 regression tests**.

Windows verification from `mobile`:
`npm run typecheck`;
`node --experimental-strip-types --test tests/mapPickerPage92.test.mjs`;
`npm test`.
Device acceptance: with 6+ currently visible pins, tap **Next 5**
and confirm the sixth valid marker is selected, then **Previous 5**
to return to the first. Verify the first/last buttons are disabled.
Repeat after filtering to fewer than six pins; the page-navigation
row must disappear. Details and Save should retain their original
confirmation and authorization behavior. Source checks are not a
substitute for a real device test.


## v93 — truthful map preview + exact selected event in Explore List (19 Nov 2026)

Map preview continues to use the same filtered, active Explore results and
existing v40-v92 pin navigation. v93 extends the focused marker banner
with a duration and registration label from the shared
`activityCardFacts89` presentation model, rather than relying on the
raw open-registration flag alone. This is a status hint, **not** proof
of a remaining place.

Two **independent, accessible 44pt buttons** appear below a selected
map preview:
- **Show in List** navigates to the existing Explore List and retains
  the selected public event. The pure `mapListTarget93` helper checks
  the exact ID is still in the currently filtered list with usable map
  coordinates, and computes the number of results required to include
  even a selection beyond the first 20 cards.
- **Close preview** clears the selected pin. When Map is ready, it also
  restores the existing visible-pins map viewport.

In List, the selected event gets a compact **Selected from map**
shortcut containing its actual title and place plus three separate
actions: **Details**, **Map** (return to selected pin), and **Dismiss**.
After an explicit **Show in List** tap, the existing outer ScrollView
scrolls once to the selected-event shortcut via a bounded onLayout
callback, so the selected activity is actually visible on a small
screen. It does not scroll automatically on unrelated List visits.
The normal Explore event cards remain present, unchanged. The pinned
shortcut disappears if current search, category, date, registration
or Favorites filters no longer include that event; no hidden event
can be brought back by its old ID. Actions are explicit and do not
auto-join, auto-save, auto-share or request new permissions.

Files:
- `mobile/mapListTarget93.ts` — strict local verified selection
  and exact list page calculation.
- `mobile/App.tsx` — preview duration, safe map/list navigation,
  independent dismiss/reset actions, selected-event list shortcut.
- `mobile/tests/mapListPreview93.test.mjs` — **22 new tests**.
- `mobile/tests/mapPinBrowser40.test.mjs` — updated obsolete
  structural assertion to the v89 display model.

Windows verification: from `mobile` run `npm run typecheck`,
`node --experimental-strip-types --test tests/mapListPreview93.test.mjs`,
then `npm test`. On the device, select a map pin past result #20 if
available, press **Show in List**, open **Details** and return, press
**Map** and confirm the same pin is highlighted, then **Close preview**.
Apply search/Favorites filters and confirm a hidden or expired selected
event no longer appears in List's selected-event shortcut. These are
manual acceptance steps; they are not claimed as completed by the
source-level verification.


## v94 — compact Explore and optional map event strip (19 Nov 2026)

The old Explore subtitle listed seven internal feature/version markers
on-screen, wrapping into multiple lines on small iPhones. The UI now
uses one short user-facing description: **Discover activities, people
and places.** Windows launcher version markers remain as source-only
comments for backwards-compatible stale-checkout guards.

The map's dense v91-v92 horizontal event picker (which includes page
controls and can use substantial vertical space) now starts
**collapsed**. Once the native MapView is ready and there is at least
one valid filtered pin, the map shows a minimal accessible **Event
strip · N pins · Show/Hide** disclosure button instead of immediately
showing all picker cards. It reports its expanded state to assistive
technology and uses a minimum 44-point touch target. The user can
expand the same original v91 picker on demand; it still selects
authorized map pins and retains v92 Previous/Next 5 page controls.
The view-level state is temporary, not saved as an account preference.

The collapsed strip **does not hide the map itself**, the v40-v41
Browse/Show all controls, tapping native pin markers, v93 selected
preview with duration/registration, Details, Save or Show in List.
Time/search/category/registration/Favorites filters continue to
control the single shared Explore public list. No backend endpoints,
GPS permissions, background tasks or external packages are added.

Changed:
- `mobile/App.tsx`: brief Explore subtitle, default-collapsed
  pin-picker disclosure and accessible compact styles.
- `mobile/tests/compactExplore94.test.mjs`: **18 new tests** for
  initial visibility, pin safety, disclosure toggle, legacy actions,
  touch targets, source marker compatibility and TSX syntax.

On Windows, from `mobile`, run `npm run typecheck`,
`node --experimental-strip-types --test tests/compactExplore94.test.mjs`
and `npm test`. On iPhone: open Explore > Map; after map is ready,
confirm that the **Event strip** disclosure is visible but the larger
picker cards are initially hidden. Expand it to choose an event, use
the v92 page buttons when 6+ pins exist, then collapse it again.
Verify that map pins, Browse, Details/Save and Show in List still work
while the strip is collapsed, and search/time/Favorites filters remain
selected. This describes manual acceptance, not a completed device test.


## v95 — clear registration-review CTA on Explore cards (19 Nov 2026)

Full-size **Explore List** cards now have a prominent separate
**Check registration** action beside the existing **Show on map** button
when the latter is available. The first action opens the **same existing
Activity Details page** as tapping the card: it does not register, save,
send, or silently accept anything. Details still checks current
membership, authentication, organizer identity, availability and the
server response before confirming Join. The CTA's hint explicitly says
that joining is a separate action.

The action's honest label is derived using
`activityCardFacts89`: **Check registration** appears only while
registration is declared open by an active, valid, not-ended event;
cancelled, completed, closed, expired or uncertain events instead get
**View details**. Even an open-registration label does **not** guarantee
a free place. The existing v89 status, capacity and duration labels,
event date, location, category and schedule remain visible.

On narrow screens the row can wrap, and both controls have independent
44–46pt minimum targets. Compact map-preview cards keep their original
main tap-to-Details route without the extra row; organizer draft public
preview remains non-interactive. The map button is still a *sibling*
with its existing original callback. No new image assets, ratings,
GPS permissions, backend endpoints, dependency, or persistence.

Changed:
- `mobile/activityCardAction95.ts` — pure safe CTA label from v89.
- `mobile/ExploreActivityCard.tsx` — distinct action row, card styling.
- `mobile/tests/activityCardAction95.test.mjs` — **20 new tests** for
  status boundaries, exact Details route, preview behavior and
  independent map action.
- `mobile/tests/activityCardFacts89.test.mjs` and
  `mobile/tests/organizerPublicPreview53.test.mjs` — update obsolete
  map-action structure assertions without removing v89 or v53 guarantees.

Windows verification: in `mobile` run
`npm run typecheck`,
`node --experimental-strip-types --test tests/activityCardAction95.test.mjs tests/activityCardFacts89.test.mjs`
and `npm test`. On iPhone open **Explore → List** and check
**Check registration** on a confirmed open event; tapping it should
open Details and **not** join. Verify Join is offered only after
server-authorized membership checks, and confirm closed registration
shows **View details**. Test **Show on map** independently and check
the map's compact cards and organizer preview retain their layout.
These are manual acceptance steps, not completed device validation.


## v96 — readable joining readiness in Activity Details (19 Nov 2026)

The **Activity Details** hero now includes a compact, status-aware
participation guide right below the real date/duration and participation
summary. It explains the state in plain English for guests, pending
membership checks, organizers, verified joined members, eligible
participants, cancelled/completed events, expired/invalid schedules,
and closed registration. The guide does not pretend that a valid open
registration flag guarantees a free place.

The existing **sticky bottom Join/Leave area** also displays a short
read-only state hint. When a request is busy, the guide says
**Updating participation…** until server confirmation instead of
immediately declaring success. Joined status is shown only from the
existing verified `activityJoinJourney` flow; Leave still requires
the existing explicit destructive-action confirmation. Chat remains
server-verified, and there are no new tappable actions, network routes,
GPS permissions or stored preferences.

Additionally, the existing `canJoinActivity` check now strictly
requires **`registration_open === true`** and a finite clock.
The detail availability label rejects malformed server values like
the string `"true"`; neither the UI nor the Join button can treat
those untrusted values as an actual boolean. Existing valid open,
closed, cancelled, completed and expired results are unchanged.

Changes:
- `mobile/activityJoinReadiness96.ts` — pure readable state model.
- `mobile/ActivityDetailsPanel.tsx` — compact guide + sticky hint.
- `mobile/activityDetails.ts` — strict boolean/finite-clock guard.
- `mobile/tests/activityJoinReadiness96.test.mjs` — **25 tests**.
- `mobile/tests/activityDetails.test.mjs` — **2 additional tests**
  for malformed flags and invalid clocks.

Windows validation: in `mobile` run `npm run typecheck`,
`node --experimental-strip-types --test tests/activityJoinReadiness96.test.mjs tests/activityDetails.test.mjs tests/activityJoinJourney39.test.mjs`,
then `npm test`. Manual Expo acceptance: open Details for a signed-out
visitor, an open event, a closed event, and an already joined member.
Confirm the message near the top and under the sticky Join/Leave action
matches the state, and Join does not fire automatically. Check that
busy Join shows waiting rather than confirmation, and Leave still asks
for confirmation. These are manual checks, not a claim that a physical
iPhone was tested.


## v97 — verified post-Join quick chat and My Events (19 Nov 2026)

After the user joins through the **existing server-authorized Join
endpoint**, Details displays a compact **Your group is ready** shortcut
directly below the readiness summary, without waiting for the user to
scroll to the bottom of the page. It only appears after membership for
the **exact selected activity** is verified (JOINED or CHECKED_IN,
not departed). The event's authenticated **chat-access** response
must also confirm ACTIVE or READ_ONLY before a clickable chat action
can appear. It never assumes chat access from a successful Join POST.

In the post-Join card:
- **Open group chat** reuses the existing authorized group conversation,
  preserving unread messages, reactions, attachments and normal Back.
- **Read group chat** is shown when the server reports READ_ONLY; this
  does not claim that new messages can be sent.
- **Chat access pending** is non-clickable while the server access
  response is missing, a request is busy, or chat status is unknown.
- **My Events** opens the existing account's own My Events tab from
  Details. Its parent callback independently rechecks authentication,
  readiness, selected event ID, JOINED/CHECKED_IN membership and
  not-departed status, and refuses to navigate during an in-flight
  request. It never performs an additional Join or adds a favorite.

The shortcut is absent for visitors, organizers, mismatched/invalid
memberships and departed participants. v39/v96 status, the original
sticky Open group chat control, explicit Join and confirmed Leave all
remain unchanged. The new actions have 44-point minimum tap targets
and wrap on small iPhones. No new backend, persistence, permission or
dependency is needed.

Changed:
- `mobile/postJoinChat97.ts` — pure eligibility and chat label model.
- `mobile/ActivityDetailsPanel.tsx` — optional guided post-Join card.
- `mobile/App.tsx` — exact-account membership gate for My Events.
- `mobile/tests/postJoinChat97.test.mjs` — **24 new tests**, including
  stale event, departed membership, missing chat, READ_ONLY state,
  accessibility, existing navigation and TSX syntax.

Windows verification from `mobile`: `npm run typecheck`;
`node --experimental-strip-types --test tests/postJoinChat97.test.mjs tests/activityJoinJourney39.test.mjs tests/activityDetails.test.mjs`;
`npm test`. On iPhone: sign in, open an event in Explore > List,
join it, confirm that the new card appears **only after server
membership confirmation**. While chat-access is loading, check that
it is not clickable; after access is granted, tap **Open group chat**
and confirm correct group and Back. Tap **My Events** and confirm the
joined activity appears there. Repeat with a read-only chat and with
a former membership. These are manual acceptance instructions, not
a claim of a completed device test.


## v98 — compact group chat header and verified People navigation (19 Nov 2026)

The existing **ChatScreen** is shared by both **Explore → Details →
Group chat** and **My Events → Chat**. It now displays the actual
activity name and a useful conversation status in its header, replacing
the obsolete public `v13.0` developer/version text.

The subtitle is derived from the existing authenticated chat access:
- **Group chat · Messages open** for `ACTIVE`.
- **Group chat · Read only** for `READ_ONLY`.
- **Group chat · Status unavailable** for unexpected runtime values.
- When viewing People: **Loading people…**, **People unavailable**,
  **N people shown**, or **Member profile** as appropriate. Counts are
  shown only after the pre-existing authorized People directory has
  loaded. A 100-row response says **100 people shown**, never implies
  exactly 100 total participants. Neither event capacity nor fetched
  message sender names are used to guess directory membership.

The **activity title itself is now a 44-point accessible tap target**.
Tap it to open the same server-authorized member directory that the
existing **Members** button opens; tap again while in People to return
to messages. When a member-loader callback is not provided, the title
remains plain noninteractive text instead of exposing a broken action.
The explicit Members/Chat button stays; so do Search, group settings,
Back, pinned messages, media, reactions, chat drafts, and read-only
message rules. Header text truncates on small screens.

Changed:
- `mobile/groupChatHeader98.ts` — pure presentation model, no fetching.
- `mobile/ChatScreen.tsx` — interactive title and readable subtitle.
- `mobile/tests/groupChatHeader98.test.mjs` — **24 tests** for
  ACTIVE/READ_ONLY/invalid status, loading/failure states, bounded
  authorized people counts, title accessibility, both entrypoints and
  existing chat actions.

Windows: in `mobile`, run `npm run typecheck`,
`node --experimental-strip-types --test tests/groupChatHeader98.test.mjs tests/chatMembersUI.test.mjs tests/activityPeople67.test.mjs tests/joinedChatNavigation.test.mjs`
and `npm test`. On iPhone, enter an existing authorized group chat
from **Activity Details** and **My Events**. Verify the old version
subtitle is gone, tap the activity title to see People, search for a
loaded participant, tap the header again to return to messages, and
check that Search, Send and original Back still work. Check a read-only
conversation as well. These are manual acceptance instructions, not a
claim of completed physical-device testing.


## v99 — collapsible group chat event card and exact-chat Details return (19 Nov 2026)

The shared group chat now has a **collapsed Event info** row beneath the
header, available only while the server-authorized chat screen is open
for a matching activity ID. Tap once to expand a compact card showing
the actual loaded activity title, timezone-aware event start/end and
venue, plus an explicit cancellation or completion notice if provided.
Missing or inconsistent dates show **Schedule unavailable**; missing
venue shows **Venue unavailable**. It does not infer a current
registration status or guess availability.

**View details** reuses the existing authenticated Activity Details
view without joining, sending a message or requesting new permissions.
The navigation remembers the exact account, activity and source route:
- From Explore → Details → group chat, Back from event Details restores
  the same currently loaded group chat.
- From a standalone group chat opened in My Events, Chats, Calendar or
  Organize, Back restores that same chat and its originating tab.
- A new unrelated event, logout or account change clears the temporary
  return context. Group membership, chat read-only and sending remain
  server-enforced. Standalone group chats recheck chat-access when
  remounted; this card does not itself grant chat permissions.

The panel is initially collapsed, resets on a different event and
disappears while browsing the private member directory. It has
accessible 44-point toggle and Details actions and uses no new
backend endpoints, persistence, device permission or dependency.

Changed:
- `mobile/chatEventPreview99.ts` — pure loaded-metadata formatter.
- `mobile/ChatScreen.tsx` — Event info disclosure and action.
- `mobile/JoinedChatPanel.tsx` — existing activity metadata and optional
  Details handler for the independently opened chat.
- `mobile/App.tsx` — exact-account/event chat return navigation for
  both entry routes.
- `mobile/tests/chatEventPreview99.test.mjs` — **27 tests** for bad
  metadata, no fabricated schedule, event status notices, authorized
  rendering, and navigation regressions.

Windows: in `mobile` run `npm run typecheck`, then
`node --experimental-strip-types --test tests/chatEventPreview99.test.mjs tests/groupChatHeader98.test.mjs tests/joinedChatNavigation.test.mjs tests/eventChatNavigation88.test.mjs`,
then `npm test`. For iPhone acceptance: open a group chat via My Events;
expand Event info, verify the real time/place, tap View details, then
Back to the exact group chat. Repeat from Activity Details and Chats.
Open People to verify the compact event card stays hidden while member
profiles are shown. Test READ_ONLY if available. This is an acceptance
checklist, not a claim that a physical device test has run.


## v100 — previous / next verified member profiles in group chat (19 Nov 2026)

Inside a server-authorized group chat, open **Members** (or tap the
activity title), then tap a person. The profile now has a compact
**Previous · N of M · Next** navigator. It browses the currently
loaded **and filtered** directory in its existing organizer-first,
name-sorted order. Both buttons are at least 44 points tall and
disabled at the ends; navigation never wraps to another person
without an explicit tap. One-person lists have no navigator.

Only the same verified member directory already available to this
chat is used: each target is revalidated locally with
`verifiedMemberFromDirectory`, duplicates and invalid roles/names
are dropped, and the 100-row directory cap is retained. The displayed
count represents browsable verified members in the selected filter,
**not total participant count**. No other group's members, message
sender snapshots, external user search, new directory request or
elevated privilege is introduced. Existing authenticated social-profile
and friendship checks may run for each newly selected profile, as before.

For profiles opened by tapping a message sender name, **Back to chat**
is preserved; the pager intentionally does not appear. The People
directory's search and role filter choices remain when returning
from a list profile. Importantly, the full People list and its empty
states no longer render under an open profile, reducing clutter on
smaller screens. Closing People still resets the local query/role
selection; chat drafts, sends, reactions, and message access are
unchanged.

Files:
- `mobile/memberProfilePager100.ts` — pure authorized member pager.
- `mobile/ChatScreen.tsx` — previous/next UI and clean profile display.
- `mobile/tests/memberProfilePager100.test.mjs` — **26 tests** covering
  boundaries, malformed/stale entries, deduplication, caps, filter
  isolation, actual member navigation, Back behavior and TypeScript
  syntax.

Windows acceptance (from `mobile`): `npm run typecheck`;
`node --experimental-strip-types --test tests/memberProfilePager100.test.mjs tests/activityPeopleSearch68.test.mjs tests/memberProfileUI.test.mjs tests/chatMembersUI.test.mjs`;
`npm test`. On a device: **My Events → Chat → Members → select a
person → Next → Previous → Back to members → Back to chat**. Test
search/role filters, a singleton subset, and a sender profile from a
chat message. The actions must not auto-friend, auto-message or
change the actual participation. These are user acceptance checks,
not a claim of a completed physical-device test.


## v101 — Pinned chats folder and one-tap search recovery (19 Nov 2026)

The unified **Chats** tab now has a distinct **Pinned** folder next to
All. It displays only already-authorized, currently visible group and
private conversations that the signed-in account pinned with the
existing long-press or action menu. Archived chats remain in Archived;
they do not appear in Pinned even if an old local pin key survives.
The All, Unread, Invitations, Groups, Private and Archived filters,
existing recency/pin ordering, server-owned unread counts and
friend/chat access rules are unchanged.

The **Pinned N** count reflects only actual nonarchived server-supplied
rows. While account-specific SecureStore pins are loading, the folder
shows an ellipsis and spinner rather than reporting a false zero.
The pin list is withheld until the saved pin preferences have loaded
for the *current account ID*, so stale preferences from a previous
signed-in user cannot flash in the new account. Existing pin/archive
actions are also disabled until that account's pinned preferences
finish loading. If local preference loading fails, the user sees
**Pinned chats unavailable** rather than a misleading empty-state
claim. No new storage key or message-body storage was introduced.

If the selected folder or search query produces no matching chats,
an accessible 44pt **Clear filters · Show all chats** action restores
All and clears local search in a single tap. An actually empty Pinned
folder explains how to pin a conversation using its existing action
menu. These are presentation-only changes; they never unarchive,
silently join, send messages or alter membership.

Files:
- `mobile/unifiedChats.ts` — new `pinned` value in the folder
  type and filtering on the existing trusted `row.pinned` flag.
- `mobile/UnifiedChatsPanel.tsx` — Pinned folder and correct counts,
  per-account pin loading, storage-error states and empty-state recovery.
- `mobile/tests/chatsPinnedFolder101.test.mjs` — **29 regression
  tests**, including authorized groups and DMs, archived exclusions,
  unread consistency, account isolation, and TypeScript syntax.

Windows: in `mobile`, run `npm run typecheck`, then
`node --experimental-strip-types --test tests/chatsPinnedFolder101.test.mjs tests/unifiedChats.test.mjs tests/archiveChats.test.mjs tests/chatsTab.test.mjs`,
then `npm test`. Device acceptance: **Chats → long-press a group
or private conversation → Pin to top → Pinned → Open chat → Back**.
Then unpin from Chats and verify the Pinned count updates. Test
archive separately; archive should remove a conversation from
Pinned without deleting its chat data. Test a no-result search
and the **Clear filters** button. These are test instructions,
not proof of a completed physical-device run.

## v102 — Pinned chat reordering (November 19, 2026)

In **Chats → Pinned**, the user can now reorder the visible pinned
conversations with ↑ / ↓ controls (only when local search is empty).
The first visible chat cannot move higher and the last cannot move
lower. Each button has a 44-point touch target and accessible label.

Moves swap only already-pinned, currently authorized nonarchived rows;
stale keys cannot act as invisible neighbors or grant chat access.
Order is saved to the existing account-scoped SecureStore pin list
with serialized writes; no new backend endpoint, migration, device
permission, unread-count rule or message-body storage is involved.

Files: `mobile/unifiedChats.ts`,
`mobile/UnifiedChatsPanel.tsx`,
`mobile/tests/chatsPinnedReorder102.test.mjs` (12 cases).

Windows checks: in `mobile`, run `npm run typecheck`,
`node --experimental-strip-types --test tests/chatsPinnedReorder102.test.mjs tests/chatsPinnedFolder101.test.mjs tests/unifiedChats.test.mjs`,
and `npm test`. On iPhone: pin at least three chats, use arrows
in Pinned, return to All and relaunch to confirm saved order.
Check the disabled first/last arrows, search mode, archives, account
switching and stale chat access. Device verification is pending.

## v103 — Recent / Unread-first chat sorting (November 19, 2026)

In the unified **Chats** inbox, users can select **Recent** (existing
default) or **Unread first** using accessible, 44-point buttons.
Unread-first lists server-reported unread conversations ahead of
already-read conversations, preserving existing newest-to-oldest
ordering inside each group. Manually ordered pinned chats always stay
at the top in their configured order. The Pinned folder keeps its
existing ↑/↓ controls without a misleading sort toggle.

The sort works with All, Archived, Unread, Groups, Private, Invitations
and local chat search. It changes presentation only: it never marks a
message read, stores content, changes authorization, updates unread
badges or invokes another API call. Sort preference is in-memory for
the current session and is scoped by account ID so a previous
account's selection is not displayed after an account switch.
It resets to Recent when the component is remounted.

Files: `mobile/unifiedChats.ts`, `mobile/UnifiedChatsPanel.tsx`,
`mobile/tests/chatsSort103.test.mjs` (14 regression cases).

Windows checks in `mobile`: run `npm run typecheck`,
`node --experimental-strip-types --test tests/chatsSort103.test.mjs tests/chatsPinnedReorder102.test.mjs tests/chatsPinnedFolder101.test.mjs tests/unifiedChats.test.mjs`,
then `npm test`. Device acceptance: open Chats with a mix of pinned,
unread and read group/private conversations. Select **Unread first**,
confirm unread conversations move ahead of other unpinned chats while
pins and badges remain unchanged, search and filter, then select Recent.
Sign out and switch accounts to verify the default Recent mode.
These are test instructions, not completed physical-device verification.

## v104 — Comfortable / Compact chat list (November 19, 2026)

The unified **Chats** search bar includes an accessible **Comfy / Compact**
display-density toggle. Compact uses smaller avatars and tighter
name/preview spacing while preserving a **60pt open-chat target** and
a **44pt action target**. The Pinned folder keeps full-height rows
to accommodate its ↑/↓ controls; the density toggle is hidden there.
Both modes preserve unread badges, mute indicators, search and sorting.

Layout preference is a single validated string in Expo SecureStore,
scoped to the signed-in account UUID. Missing or corrupt preferences
default to Comfy, load and save failures show device-specific errors,
and old-account settings do not flash on a new account. Rapid changes
are serialized. No message contents or server data are stored and
no new API, migration or device permissions are required.

Files: `mobile/unifiedChats.ts`, `mobile/UnifiedChatsPanel.tsx`,
and `mobile/tests/chatsDensity104.test.mjs` (15 checks).

Windows: in `mobile`, run `npm run typecheck`,
`node --experimental-strip-types --test tests/chatsDensity104.test.mjs tests/chatsSort103.test.mjs tests/chatsPinnedReorder102.test.mjs tests/unifiedChats.test.mjs`,
then `npm test`. On iPhone toggle Comfy/Compact, inspect unread badges
and previews, open/long-press a chat, check Pinned arrows, then restart
the app and switch accounts. Real device verification is still pending.

## v105 — Chat preview privacy (November 19, 2026)

The **Chats** search bar now has a 44-point eye button across every
folder, including Pinned. Users can hide/show inbox message previews.
Hidden mode displays **Message preview hidden** for group and private
conversations, including invitation previews. It also restricts local
search to chat titles, so a private message keyword cannot be revealed
indirectly by search results.

The feature does NOT hide chat names, timestamps, unread counts, in-app
notification banners, or messages within an opened conversation, and
it does NOT change push-notification previews or encrypt messages.
All existing server-authorized chats, pin ordering, filtering, sending,
unread state and mute controls stay unchanged.

A validated local 'show'/'hide' setting is saved in Expo SecureStore
under the current authenticated UUID. Pending account-setting loads,
account switches, and SecureStore load failures fail closed (previews
stay hidden). The eye control is disabled until the setting is known;
save failures are shown as errors. Serializing saves prevents old taps
from overriding a newer selection. No text or message bodies are stored
in this setting, and no new backend route or database update is needed.

Files: mobile/chatPreviewPrivacy105.ts, mobile/UnifiedChatsPanel.tsx,
and mobile/tests/chatsPreviewPrivacy105.test.mjs (17 regression checks).

Windows in mobile: run npm run typecheck, then
node --experimental-strip-types --test tests/chatsPreviewPrivacy105.test.mjs tests/chatsDensity104.test.mjs tests/chatsSort103.test.mjs tests/unifiedChats.test.mjs
and npm test. On iPhone: open Chats, tap the eye, verify preview
masking while badges and chat names stay visible, search for a word
that appears only in a hidden private preview, then show previews,
open a conversation, restart the app and switch accounts. Actual
device verification is pending.

## v106 — Drafts folder for unsent group/private messages (November 19, 2026)

The unified Chats inbox now has a Drafts folder. Draft discovery reads
the already-existing per-account, per-conversation SecureStore composer
draft keys for **currently server-authorized** chat rows only. The
scanner reads up to eight SecureStore keys concurrently and returns
keys only; plaintext draft bodies do not enter inbox React state,
appear in preview labels, or leave the device. The composer and inbox
share one ChatDraftStore instance so the scanner can wait for an
in-flight composer save after navigating back.

A pencil indicator appears beside the chat title for conversations
with nonblank drafts. With previews enabled, those rows show the
generic label "Draft · Continue writing"; if previews are hidden, the
privacy placeholder stays intact. Drafts count includes only
nonarchived accessible chats. The Drafts folder supports the existing
search, sort and open-chat flows. Draft text is not editable or
deletable from the inbox: open the conversation to resume the draft.
Sending successfully still deletes the saved draft through the
existing composer logic.

The folder guards against cross-account stale reads; a storage
failure displays an explicit error instead of falsely claiming
there are no drafts. Conversations not returned by the authenticated
API are never added back using saved keys, including left/closed
groups or inaccessible blocked DMs. No new backend endpoint,
database migration, permission, or draft-data migration is required.

Files: mobile/draftInbox106.ts, mobile/chatDraftVault106.ts,
mobile/useChatDraft.ts, mobile/unifiedChats.ts,
mobile/UnifiedChatsPanel.tsx, mobile/tests/chatsDraftFolder106.test.mjs.

On Windows, run in mobile: npm run typecheck;
node --experimental-strip-types --test tests/chatsDraftFolder106.test.mjs tests/chatDrafts.test.mjs tests/unifiedChats.test.mjs;
then npm test. On iPhone, create unfinished private and group drafts,
return to Chats, verify pencil indicators and Drafts count, resume
both drafts, send one and confirm it disappears from Drafts on return,
then check archived and privacy modes. Physical device checks remain
user-verifiable and are not claimed here.

## v107 — Group administrators, moderation, message pins and chat polish (November 19, 2026)

This release upgrades the *real* group-chat authorization model. The
organizer is always the owner/admin by virtue of the immutable
activities.organizer_id; there is no role setting that can demote or
remove that person. Only the organizer can assign or revoke the Admin
role of a currently joined participant. A delegated Admin may edit
group settings, pin/unpin **any member's existing nondeleted message**
(including another person's message), approve pending shared media,
and remove ordinary members. Delegated Admins cannot appoint other
Admins or remove one another. Ordinary Members retain read-only
settings; their role never allows moderation RPCs.

The member directory now includes **Organizer / Admin / Participant**.
In **Chats → group → Members → member profile**, a verified member
can be promoted/demoted by the organizer. A moderator can use
**Remove from group** with confirmation. Removing a participant records
a rejoin block and sets their participation.left_at so the existing
chat authorization immediately denies further access. A PostgreSQL
BEFORE INSERT/UPDATE trigger rejects join_activity re-entry while a
removal exists. The organizer can later choose **Allow rejoin** in
**Group settings → Removed members**; this lifts the block but does
not silently re-enroll the person.

Security: No direct client table grants are added for group_chat_admins
or group_chat_removals. RPCs use authenticated caller JWTs, look up
organizer/active membership in PostgreSQL, and reject role escalation,
cross-event message pinning and organizer removal. The chat pin RPC
still validates that the pinned message exists in the same chat and
is not deleted. New member endpoints expose display names/roles, not
phone numbers, email or raw user metadata.

UI: The group header and message bubbles have more consistent spacing
and soft borders. A new **Group settings** panel uses a role badge,
larger tap targets, clear on/off rows and a moderation section. The
member profile shows appropriate **Make admin / Remove admin role**
and **Remove from group** controls, never for unauthorized members.
Other parts of the app keep their existing behavior.

**Database deployment required:** Execute
`database/updates/20261119_group_admin_moderation_v107.sql`
in the *same Supabase project as the app's API*, AFTER
`20261117_group_media_moderation.sql`,
`20261117_chat_pins_and_friend_recovery.sql`, and
`20261117_message_edit_delete.sql`.
The migration is additive for roles/removals, then updates existing
authorization RPCs. The mobile update and FastAPI backend deployment
are both needed: code in GitHub alone does not deploy either service.
Do not apply the old organizer-only migration again afterwards, since
that would overwrite the upgraded RPCs.

Files: database/updates/20261119_group_admin_moderation_v107.sql,
backend/app/schemas.py, backend/app/main.py,
backend/tests/test_group_admin107.py, mobile/groupAdmin107.ts,
mobile/ChatScreen.tsx, mobile/memberProfile.ts,
mobile/activityPeopleSearch68.ts, mobile/groupMediaValidation.ts,
mobile/tests/groupAdmin107.test.mjs and updated role regressions.

Local verification: backend: `cd backend && python -m pytest -q
tests/test_group_admin107.py tests/test_api.py
tests/test_group_media.py`. Mobile: `cd mobile && npm run typecheck`,
`node --experimental-strip-types --test
tests/groupAdmin107.test.mjs tests/memberProfile.test.mjs
tests/memberProfilePager100.test.mjs tests/activityPeopleSearch68.test.mjs
tests/groupMediaUI.test.mjs`, then `npm test`.

Live acceptance after API + SQL deployment: join an event with
Organizer A, Admin B, Member C. Verify only A promotes B. Verify B
can pin **a message sent by C**, edit group settings and remove C;
verify C immediately loses chat access and cannot rejoin. Verify B
cannot remove A or other admins, C cannot change group settings or
pin, and A can demote B or allow C to rejoin. Check that pending
media remains private until approved. CI and live-device verification
are not claimed until they run successfully.

### v107 — Consistent navigation and Explore polish

A companion polish pass also updates the shared five-tab navigation
(Explore / My Events / Chats / Organize / Profile) with more comfortable
touch targets, a small selection rail, softer blue active states and
subtle separation from content. The Explore background, heading,
search bar and shared section cards use consistent rounded surfaces
and spacing. This is an iterative visual refresh, **not** a claimed
full design-system overhaul. Unread and friend-request badges and tab
routing are preserved.

Files: mobile/BottomTabs.tsx, mobile/App.tsx,
mobile/tests/appVisualPolish107.test.mjs. In mobile, run
npm run typecheck and npm test. Check five tabs, small screen layout,
unread badge counts and safe-area/keyboard behavior on device.

## v108 — 1Fit-inspired ActivityMap visual redesign (November 19, 2026)

A distinctive visual update, **not a clone of 1Fit**. The visual
language uses deep-ink navy, electric ActivityMap blue, lively lime
highlights, clear editorial typography, generous 18–26pt rounding,
accessible touch targets, and category-specific color tags. The
palette is centralized in mobile/activityMapTheme108.ts.

Explore gets a new dark graphical DiscoverHero108 with real live
matching-activity count and Map/List buttons mapped to the existing
authenticated/public discovery modes. Original activities, location
and registration rules are unaffected; the hero does not invent
pictures, classes, venue ratings or membership entitlements.
ExploreActivityCard adopts vivid contextual category chips, a slim
accent bar, larger titles and a primary CTA. Draft previews retain
identical visual composition and existing noninteractive behavior.

The shared five-tab BottomTabs retains its original routes and unread
badge calculations but uses an electric-blue active indicator and
prominent plus glyph for Organize. My Events gets rounded calendar
segmented controls, schedule cards and bolder chat buttons. Chats
gets clearer title hierarchy, rounded search, folder pills and raised
rows without changing privacy, pinned, Drafts or archived logic.
Profile has a deep-ink hero and real account stats, while organizer
dashboard/event-wizard surfaces adopt consistent card and primary
action geometry. No additional dependencies, permissions, APIs or
database migrations were added for this design pass.

Files:
- mobile/activityMapTheme108.ts (theme and category palette)
- mobile/DiscoverHero108.tsx (real, interactive Explore landing hero)
- mobile/App.tsx, mobile/BottomTabs.tsx,
  mobile/ExploreActivityCard.tsx, mobile/MyEventsPanel.tsx,
  mobile/UnifiedChatsPanel.tsx, mobile/ProfilePanel.tsx,
  mobile/OrganizerPanel.tsx
- mobile/tests/activityMapDesign108.test.mjs (visual source checks)

Verify on Windows: cd mobile; npm run typecheck; node
--experimental-strip-types --test tests/activityMapDesign108.test.mjs
tests/chatsTab.test.mjs tests/groupAdmin107.test.mjs
tests/appVisualPolish107.test.mjs; npm test.
Then launch with the existing root-level Windows Expo script. On
iPhone 12 mini, inspect Explore (list/map, Search, Favorites), My
Events calendar, Chats privacy and pin settings, group moderation,
Profile and Organize wizard for clipping/keyboard/tap target issues.
A visual-device acceptance pass must not be claimed without testing.

## v109 — Explore "Find your vibe" category shelf (November 19, 2026)

The v109 UI builds on v108's original, 1Fit-inspired visual system:
Explore's original server-derived category-chip selector is now an
editorial horizontally scrolling category shelf. Each tile contains
a category-specific symbol, clear two-line title and a truthful
count of **currently discoverable event rows in the signed-out public
Explore inventory**. The "All activities" tile uses the same public
discovery list; neither tally promises that registration is open nor
shows member-only private chat or participant information.

Category counts are calculated by the pure helper
`mobile/categoryCounts109.ts` from the existing
`liveDiscoverable=filterDiscoverableActivities(items,'','',discoveryNow)`
rows, with case-insensitive and whitespace-trimmed category keys.
They never trigger an API request, persist data, ask for location
permission, or modify activity records.

The shelf retains the existing `category` state and original
`setCategory(option)` / `setCategory('')` actions, so the old
Map/List, search, Favorites, time, sort and registration filters
continue composing just as they did. A high-contrast selection state,
"Clear" button, selected-category filtered-result summary, horizontal
scroll, two-line truncation and >=44pt clear target make the shelf
usable on small iPhones.

Files: `mobile/App.tsx`, `mobile/categoryCounts109.ts`,
`mobile/tests/exploreCategoryShelf109.test.mjs`.
Locally run `cd mobile && npm run typecheck && node
--experimental-strip-types --test tests/exploreCategoryShelf109.test.mjs
tests/exploreUI.test.mjs tests/exploreQuick90.test.mjs
tests/activityMapDesign108.test.mjs && npm test`.
Then verify in Expo: select a category, combine it with a typed
search and date filters, toggle Map/List, clear selection, test
no-results and open an event. Ensure no overlap at iPhone 12 mini width.
No device or GitHub CI success is claimed until actually verified.

## v110 — Premium Activity Details and trusted Join footer (November 19, 2026)

The full-screen Activity Details panel now carries the distinctive
ActivityMap v108 visual design from Explore into an event detail:
a deep-ink navy editorial event cover with an abstract blue accent,
real event title, verified public category, relevant category icon
and actual meeting-place label. The availability status is derived
from the existing activityAvailability model, and is never made
up from event capacity or speculative attendee counts.

Below the cover, the original v66 When/Duration, participation,
v96 readiness, v97 post-join chat, external calendar/directions,
invitation and native map sections remain wired to the same models
and existing handlers. Only visual styles and a display-only
category helper were added: no change to any backend endpoint,
permissions, request payload, joinability, attendance or 20-hour
chat closure. The organizer remains unable to join as a member;
only verified members get the joined label in the bottom action
area; membership verification/loading never claims a reservation.

The sticky bottom CTA now has a subtle heading, larger Join/Leave
and Chat buttons, and a stronger separation from the scroll area.
All original tap-time checks, server-side membership decisions,
Leave confirmation, chat authorization and read-only message
semantics are preserved. Long category names truncate within the
cover to protect iPhone 12 mini width.

Files:
- mobile/ActivityDetailsPanel.tsx
- mobile/tests/activityDetailsVisual110.test.mjs (17 new assertions)

Local verification:
`cd mobile && npm run typecheck`;
`node --experimental-strip-types --test
 tests/activityDetailsVisual110.test.mjs
 tests/activityDetails.test.mjs
 tests/activityOverview66.test.mjs
 tests/activityJoinJourney39.test.mjs
 tests/activityJoinReadiness96.test.mjs
 tests/postJoinChat97.test.mjs`;
`npm test`.

Device review: open event details from Explore, Map and My Events;
inspect long Cyrillic/English titles and category names; check
visitor, loading, ordinary member, organizer, cancelled/ended
and closed-registration states. Verify no Join while ineligible,
Leave always confirms, chat only after access checks, and all
Directions/Calendar/Share affordances require an explicit tap.
The no-fake-count policy remains in place. CI and device success
must not be claimed until executed successfully.

## v111 — Premium organizer creation wizard (November 19, 2026)

The Organizer event creation and editing wizard now uses the same
ActivityMap v108 visual identity as Explore, category shelf and
Activity Details, with a deep-ink intro cover, primary electric-blue
steps, a lime progress indicator, and clearer stage labels:
01 / THE IDEA, 02 / THE PLAN, 03 / READY TO GO. The real, bounded
three-step progress exposes an accessible progressbar with now=1..3,
and the stepper itself is noninteractive; users cannot bypass required
field validation by tapping future steps. The headline differentiates
create versus edit without inventing event names, availability or
member counts.

On Basics, the existing five Sports, Study, Social, Arts and Outdoors
choices become large, two-column responsive cards with category
symbols and tints sourced from the existing pure
`activityCategoryVisual108` palette. The actual category state, the
custom category input and all validation remain unchanged. On When
& where, native map pin placement and the existing calendar/slot
pickers retain their behavior; form controls and time fields receive
larger rounded surfaces. On Review & publish, preview and schedule
conflict acknowledgements retain their original secure models and
request endpoints with new section hierarchy and action styling.

This is a presentation-only change to mobile/OrganizerPanel.tsx,
plus the new tests in mobile/tests/organizerVisual111.test.mjs.
No dependencies, database migrations, location permission, server
authorization changes, draft persistence changes or new endpoints.
The old create/edit/review flows and autosave remain intact.

Local commands from mobile/: npm run typecheck; node
--experimental-strip-types --test tests/organizerVisual111.test.mjs
tests/organizerWizardUI.test.mjs tests/organizerWizard.test.mjs
tests/organizerDraftStore54.test.mjs tests/organizerScheduleReview52.test.mjs
tests/organizerPublicPreview53.test.mjs; npm test.
Device acceptance: on iPhone 12 mini start a new event from Organize;
choose a card then type a custom category, navigate stages, open native
date and time picker and confirm invalid inputs still block Next;
save/resume/discard a private draft; review the public preview and
schedule warnings; publish only after deliberate confirmation. Also
open a managed event to edit it. Device and CI acceptance should not
be claimed until actually executed.

## v112 — ActivityMap premium personal calendar (November 19, 2026)

Calendar inherits the v108 original ActivityMap dark-ink/blue/lime visual
identity. The existing standalone CalendarScreen63 page gains a premium
editorial header with accessible existing Back, Refresh and Chats actions.
The current per-account MyCalendarPanel46 retains the actual
joined/organized/saved event sources, real next-confirmed reminder and
its explicit distinction between saved plans and confirmed attendance.

Month and Week are now larger segmented buttons. The next confirmed
activity is presented in a deep-ink card with its real event title and
time, while a neutral state explicitly says there is no confirmed
upcoming event when none exists. Today and Next Event shortcuts,
Timeline/Cards and month/week preferences retain the same server and
per-account secure-store contract. The MonthCalendarGrid46 layout is
restyled with higher-contrast selected/today dates and count/conflict
badges derived from the existing calendarDayAgenda48 and actual day
rows. 45-point-tall date buttons and 44-point navigation targets
reduce missed taps on smaller devices without widening the seven-column
grid beyond the screen.

Selected-day rows, creation action, schedule conflict warnings,
Timeline, week planner, free slot choices, chat links and calendar
navigation still call the same validated handlers. The ability to
create an event is gated by calendarCreateAvailability55 and
schedulesReady; saved ★ plans are **not** registered bookings or
guaranteed free time. No new dependencies, database changes, backend
endpoints, permissions or fabricated activity data.

Files updated:
- mobile/CalendarScreen63.tsx
- mobile/MyCalendarPanel46.tsx
- mobile/MonthCalendarGrid46.tsx
- mobile/tests/calendarVisual112.test.mjs (16 new design assertions)

Run from mobile/: npm run typecheck; node
--experimental-strip-types --test tests/calendarVisual112.test.mjs
tests/calendarScreen63.test.mjs tests/activityMapCalendar47.test.mjs
tests/calendarCompact62.test.mjs tests/calendarWeek50.test.mjs
tests/calendarChatShortcut64.test.mjs; npm test.

Review on a physical iPhone 12 mini: My Events > Calendar, Month
and Week switching, scrolling to dates, selected and today markers,
multiple saved vs joined/organized events, conflicting dates, event
details/Chat navigation, Today/Next Event, available-time suggestion
expansion and safe Create event with closed/expired schedules.
Automated test or device success must never be claimed until run.

## v113 — Premium group and direct messenger visual polish (November 19, 2026)

This presentation-only pass completes the ActivityMap v108–v112 visual
system in group and direct conversation screens: deep-ink typography,
electric-blue owned-message bubbles, white incoming-message surfaces,
soft blue response quoting and a subtle shared header rail.
The active search, members, group settings and private chat refresh
buttons have larger touch targets, with stable labels and routes.
Group pinned-event information, reply composer, emoji reactions and
private invitation previews use the existing data and authorization
semantics, rather than images, fictitious member counts or generated
chat history.

Group ChatScreen keeps its existing v98 group directory access, v99
event summary, v107 moderation, message swipe-to-reply, long-press
actions, edit, media review, GIFs, sticker selection, pinned messages,
read-only closure and send deduplication. DirectChatPanel retains
private peer auth, replies, reactions, search and invitation review,
and no extra networking is added. The iPhone keyboard-overlap
measurement and multiline newline behavior remain unchanged.
Both text fields use >=48pt minimum height; send buttons are
>=48pt tall, with account-specific titles still truncated safely.

Files:
- mobile/ChatScreen.tsx
- mobile/DirectChatPanel.tsx
- mobile/tests/chatVisual113.test.mjs (18 dedicated design + safety checks)

No new database migrations, services, dependencies, permissions,
auth policies or API endpoints. Chat messages are real server-backed
records. The appearance does not grant access to member-only messages
or to the group after permissions change.

Windows:
`cd mobile`;
`npm run typecheck`;
`node --experimental-strip-types --test tests/chatVisual113.test.mjs
tests/chatComposerUX.test.mjs tests/groupChatHeader98.test.mjs
tests/directChatSearchUI.test.mjs tests/directReplies.test.mjs
tests/directReactions.test.mjs tests/groupMediaUI.test.mjs`;
`npm test`.

On iPhone 12 mini verify group chat and private DM at both small and
large keyboard heights, typing and rapid Send (no duplicate),
reply swipe, long-press edit, reactions, search, unread, pinned
messages, READ_ONLY chat, group member access/moderation and
authorized attachment behavior. Runner and device acceptance
remains unverified until those tests are actually executed.

## v113.1 — Invitation card regression test updated after messenger redesign

The full local Windows v113 test run reported 1748 passing tests and
one outdated CSS literal assertion in
`mobile/tests/activityInvitationCard73.test.mjs`. v113 deliberately
changed the direct-message invitation card from a hard-coded white
12px-radius design to the shared AM108 surface, 17px radius and
13px padding. The previous test asserted an obsolete source string.

The v73 test now checks the actual layout invariants: a bounded
<=200pt minimum width, at least 12pt corner radius and interior
padding, a valid original/shared surface style, both bubble
directions, original invite content and tap action, and >=44pt
explicit Explore action. No production chat or backend logic changed.

Verify on Windows with:
`cd mobile && node --experimental-strip-types --test tests/activityInvitationCard73.test.mjs tests/chatVisual113.test.mjs && npm test`.
The previous runner warning MODULE_TYPELESS_PACKAGE_JSON is
nonfatal and unrelated to the v73 assertion. No test-run success is
claimed until this patched revision runs.


## v115 — Offline API journey and destructive smoke isolation (November 19, 2026)

- Added mobile/tests/demoJourney115.test.mjs (15 transport-level
  scenarios) running the real mobile API adapter against a **fake**
  in-memory server, with no connection to Render/Supabase.
  Covers a fixture user's login, public Explore, server-verified
  Join, actual chat authorization, single message create/read,
  unauthorized account isolation, Leave access revocation,
  double-join response, credential rotation and cancelled group's
  read-only status.
- Hardened scripts/smoke_staging.py to require explicit
  ACTIVITYMAP_ISOLATED_TEST_PROJECT=YES and an exact matching
  ACTIVITYMAP_TEST_ALLOWED_ORIGIN before any login or write.
  The known shared ActivityMap Render staging origin is prohibited
  as a mutating test target. These env flags cannot prove DB
  isolation; an operator must verify separately.
- Added four safety tests to scripts/tests/test_smoke_staging.py,
  including proof that the unsafe path stops before HTTP calls.
- No mobile app permission, backend endpoint, SQL migration,
  production event, user message or live account was changed.
- Run npm test from mobile and
  python -m unittest discover -s scripts/tests -v from repo root.
  Do not claim local tests or live integration passed until executed.


## v116 — Real Render/Supabase deployment alignment (November 19, 2026)

Connected account checks (not local mocks):
- Supabase ActivityMap project reports ACTIVE_HEALTHY; a SELECT of
  PostgreSQL version and current timestamp succeeded (Postgres 17.11).
- Current migration history includes group_admin_moderation_v107,
  and read-only catalog checks confirmed both group admin/removal tables
  and all four v107 RPC functions exist. V107 RPC EXECUTE rights were
  authenticated-only for the four moderation functions checked.
- The Render activitymap-api-staging service was manually deployed
  because autoDeploy was OFF. The previously LIVE commit was 34d4831
  (November 18) while the mobile branch had advanced.
- Render deploy dep-dbv6nfajnfac73cpabag successfully reached LIVE
  at 2026-11-19 03:24:21 UTC for commit
  53ba6a6d12b9d8feb21c8bd8e26be6a3fa5dbc7c.
- Render Docker build log: 199 backend pytest cases passed, 1 warning.
  Uvicorn startup and Supabase startup readiness also passed.
  This does NOT demonstrate every external HTTP probe or user action.
- Older Render logs (before this redeploy) contain repeated HTTP 503
  on GET /api/v1/me/chat-notifications, while neighboring My Events
  and DM requests returned 200. Root cause and post-deploy recurrence
  not verified. Do not call all notifications healthy from deploy
  success alone.
- Supabase security advisors reported WARN findings involving three
  anonymous-callable SECURITY DEFINER RPCs: hardware_assignment,
  hardware_check_in, login_email_for_username. Their callers use
  explicit device-key or shared-secret inputs, so determine intent and
  exposure before changing grants. Many RLS-on/no-policy tables may
  be intentionally RPC-only. Security advisor results are not
  remediation approval.

v116 code:
- The read-only check_deployed_api.py now verifies six unauthenticated
  requests, including GET /api/v1/me/chat-notifications expecting 401.
- Optional --require-group-admin-v107 checks all four backend
  moderator route signatures in OpenAPI, and fails if serving a stale
  API. This does not grant chat access or inspect private content.
- Four additional unit tests in
  scripts/tests/test_check_deployed_api.py exercise the v107
  contract, method matching and 401 notification security.

Run from repo root:

    python -m unittest discover -s scripts/tests -v
    python scripts/check_deployed_api.py --require-group-admin-v107

This makes only GET calls with no credentials or writes. The
**authenticated** notification endpoint and full Join/Chat/Leave
journey still need live authorized testing with dedicated accounts;
do not run mutating smoke_staging.py on shared staging.

Status: deployed backend confirmed LIVE; real Supabase database
catalog confirmed; live API acceptance probe and physical iPhone
journey are not yet proven by these results.

## v117 — Resilient authorized chat notifications (November 19, 2026)

Historical Render staging logs recorded HTTP 503 for the authenticated
GET /api/v1/me/chat-notifications endpoint on November 19 before the
v116 deployment. Root cause was not available from those logs; no
new postdeploy 503 was observed in the inspected interval, but no
authenticated repro was performed either. This change addresses a
plausible nested PostgREST relationship failure and client overload,
not a proven underlying PostgreSQL incident.

API:
- Retains the normal single-table-with-chat-embed query under the
  caller's JWT. On its 503 only, falls back to two independent
  RLS-scoped reads (message ID/time/chat ID, then matching visible
  chat IDs/activity IDs), using exactly the **same JWT**.
- Limits message fetch to 500, chat lookups to batches of 80,
  never elevates to service_role, reads no message content, and
  never exposes a chat not returned by the caller's RLS.
- If either fallback query fails, preserves HTTP 503 instead of
  silently reporting zero messages. Responses have no-store cache.
- Four backend regression tests cover fallback privacy, missing
  membership, failed message query and failed chats lookup.

Mobile:
- Replaces the fixed 15-second retry interval for unread metadata
  with one timer that runs only after the previous request completes.
- On failures: 30s, 60s, then capped 120s retries. A confirmed
  success returns to 15s. Foreground/account effect still controls
  scheduling, prior verified badges remain until a valid feed loads.
- Strictly validates at most 500 unique incoming IDs, activity IDs
  and timestamps; malformed feed is not treated as an empty unread
  state. Never stores message text or API credentials.
- Adds 12 focused mobile tests and updates the old v12 polling
  assertion to cover the safer new timer.

Verification:
  cd mobile
  npm run typecheck
  node --experimental-strip-types --test tests/notificationResilience117.test.mjs tests/unreadUI.test.mjs tests/unreadTracker.test.mjs
  npm test
  cd ..
  python -m pytest backend/tests/test_api.py -q

No SQL migration or credential changes. Backend deployment is
required after this commit because backend/app/main.py changed;
a GitHub commit alone will not redeploy this Render service (auto
deploy is disabled). The live authenticated notification endpoint
must still be tested with an authorized test account to confirm
whether the historical 503 recurs.

## v118 — My Events chat access recovery and controlled polling (November 19, 2026)

Previous My Events standalone chat polling used a 2-second interval
indefinitely, even through failed authorization/network checks. On
temporary network failure, an older confirmed ACTIVE chat state
remained writable in the UI although current access was unknown.

The JoinedChatPanel now:
- Issues one pair of authenticated chat-access/messages reads at a
  time, schedules the next pair only after both have settled.
- Preserves 2s healthy polling for near-real-time messages and backs
  off failures to 6s, 12s, 24s, and a capped 30s (30s directly on
  confirmed 401/403/404/410 denial).
- Distinguishes a confirmed denied/removed user (clears private
  message history and chat state) from an offline/503 error
  (retains old confirmed history read-only, blocks send/edit/delete/
  upload/reaction until the next successful access check).
- Rechecks on foreground/auth changes and cancels scheduled timers
  on cleanup, avoiding stale state changes from old requests.
- Provides a 44-point accessible Retry now button both for the
  cached read-only conversation and first-load failure. Manual retry
  never sends any message or bypasses backend permissions.
- Keeps existing My Events direct chat navigation, reply threading,
  read markers, keyboard behavior and server-verified authorization.

Added the pure mobile/joinedChatResilience118.ts model and 14
regression tests. Updated the old joinedChatNavigation.test.mjs test
to verify the new settled-request timer rather than obsolete fixed
setInterval.

Suggested local Windows verification:
    cd /d C:\Users\sayen\Documents\ActivityMap-demo
    git pull --ff-only origin feat/mobile-organizer-workflow-20261116
    cd mobile
    npm run typecheck
    node --experimental-strip-types --test tests/joinedChatResilience118.test.mjs tests/joinedChatNavigation.test.mjs tests/chatKeyboard.test.mjs
    npm test

No backend APIs, database schema, credentials or permissions are
changed. Render deploy not required. Automated tests do not prove
actual radio loss / account switching on iPhone; run the handset
demo with authorized separate test accounts. GitHub Actions runners
may still be unavailable, requiring Windows local verification.

## v118.1 — Windows npm regression follow-up (November 19, 2026)

Windows reported 1807 total mobile tests: 1803 passed and 4 failed.
Three assertions traced to one missing JSX close brace after the
My Events fallback Retry now Pressable in JoinedChatPanel.tsx,
which caused a TypeScript parser error at line 223.
The fourth assertion in chatEventPreview99.test.mjs scanned from
a removed if (chat) branch, predating v118's safer
if (verifiedChat118) gate. It now locates and requires the real
verified branch before examining its authenticated People API.

No backend, schema, notification security, auth or product behavior
is intentionally changed by this syntax/test regression fix.
The new v118 safety and retry logic is retained.

Run on Windows after git pull:

    cd mobile
    npm run typecheck
    node --experimental-strip-types --test tests/chatEventPreview99.test.mjs tests/joinedChatResilience118.test.mjs tests/tsxSyntax.test.mjs
    npm test

Pass count and successful Expo launch must be confirmed by local
execution; GitHub Actions may not receive a hosted runner.

## v119 — Canonical group chat close time on cancelled activities (November 19, 2026)

A confirmed client/backend mismatch was found during the pre-demo
review: server private.chat_readable / chat_access uses
cancelled_at + 20 hours for CANCELLED activities and end_at + 20
hours otherwise. My Events, Chats inbox and Organizer instead used
end_at unconditionally; Calendar previously suppressed cancelled
and completed chat shortcuts regardless of the actual server window.

Changes:
- New pure client helper mobile/chatWindow119.ts mirrors only the
  server's *closing-time hint*, never granting membership or bypassing
  authenticated chat-access. Requires valid start/end schedule, and
  fails closed when a cancelled_at timestamp is missing/invalid.
- My Events, Chats inbox, Organizer and Calendar now share that
  precise cutoff. An early cancellation cannot leave a false chat
  shortcut until the unrelated scheduled end.
- COMPLETED events can still expose the server-authorized chat
  shortcut until end_at + 20h; cancelled events until
  cancelled_at + 20h, with the actual chat rendered read-only as
  the server decides.
- Added mobile/tests/chatWindow119.test.mjs (14 cases), plus
  cancellation boundary tests in the existing My Events / Chats
  model suites, and adjusted legacy Organizer and Calendar tests
  that encoded the outdated rule.
- All sources are client-only; no database migration, new API,
  location permission or server deployment needed.

Local acceptance commands:
    cd /d C:\Users\sayen\Documents\ActivityMap-demo
    git pull --ff-only origin feat/mobile-organizer-workflow-20261116
    cd mobile
    npm run typecheck
    node --experimental-strip-types --test tests/chatWindow119.test.mjs tests/myEvents.test.mjs tests/chatInbox.test.mjs tests/organizerHub36.test.mjs tests/calendarChatShortcut64.test.mjs
    npm test

A real iPhone account must still test event cancellation behavior
and chat-access. An offline unit test cannot confirm all historical
server session states or actual phone network reliability.
