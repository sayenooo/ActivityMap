### Invite Friends v70.0 — choose a confirmed friend, review before Send (2026-11-18)

Event Details keeps the original **Invite friends** OS share sheet (including
for guests). Signed-in accounts now also see **Send to friend** for active
events with a valid schedule and public location. The new action opens a
modal listing only *accepted friendships* from the current account's
authenticated `GET /me/friends`; search is local and case/accent insensitive.
Pending, outgoing, blocked and malformed account entries never appear.
The picker has Cancel, retry and honest no-confirmed-friends states.

Picking a friend opens the **existing private chat** with a preview of
the public event invitation (title, date, location, availability and how
to find the event in Explore; no invented deep link or private data).
This does **not send anything or join the friend**. The user must choose
**Insert invitation** into an **empty, successfully loaded encrypted
per-friend draft**, then may edit the message, and must independently
press the existing DM **Send** action. An existing nonempty draft
disables insertion; **Copy invitation** can be used instead, without
changing that draft. If SecureStore fails to read, insertion fails
closed rather than overwriting unreadable draft data. The invitation
preview can also be dismissed.

The parent holds invitation context **only in memory**, scoped to the
current account, selected event ID and chosen friend ID. It is cleared
on account switch and when leaving the invite DM. Back from the
invitation DM returns directly to the event's Details; ordinary DM Back
still routes to Chats. Event share eligibility is checked both before
the picker and again at friend selection / navigation.

No new backend routes, native permissions, auto-send, follower access,
mass messaging, fake attendee count or invitation delivery claims.
The original `POST /me/direct-messages/{friend_id}` runs only after
the user presses the already existing Send button, under the server's
friendship checks. A rejected friendship or network failure remains
a normal explicit DM error.

**Files:** `inviteFriends70.ts`, `ActivityInvitePicker70.tsx`,
`ActivityDetailsPanel.tsx`, `App.tsx`, `DirectChatPanel.tsx`,
`useChatDraft.ts`, `tests/activityInvite70.test.mjs` (28 tests).

**iPhone acceptance:**
1. Explore → Details → **Send to friend**. Pick an existing *accepted*
   friend; your private chat should open with the unsent invitation
   preview, without a new message in history.
2. Tap **Insert invitation** after encrypted draft loading finishes;
   edit the resulting text, then intentionally press **Send**.
3. Test a friend with a **pre-existing unsent draft**. It must stay
   intact; use **Copy invitation** without replacing it.
4. Cancel the picker and Back out of the DM. The originating event
   Details and existing guest OS Share should still work.
5. No friends, an incoming-only request, failed friend lookup, an
   ended/cancelled event and a switched account must not allow an
   unauthorized invitation or leaked prior-account recipient.
6. Check normal Friends Hub DMs, chats, My Events, Calendar and
   block/unblock; group and direct chat behavior must stay unchanged.

Run `cd mobile && npm run typecheck && npm test` before launching
Expo Go. The 28 v70 test cases passed a focused isolated evaluator;
full Windows and device acceptance must still be confirmed.

---

### Friends Hub v69.0 — Quick connections and request triage (2026-11-18)

Profile → **Friends & requests** now begins with a compact
**Quick connections** panel when the All tab is selected and there
is no active name search. It appears **only after the authenticated
`/me/friends` list successfully loads**; a failed or pending lookup
never produces fake counts or unknown friends.

**Requests waiting for you** shows at most the two most recently
updated *incoming* verified friend requests, with separate,
accessible **Accept** and **Decline** actions. The actions use the
existing authenticated `POST /me/friends/action` workflow and
refresh the server-confirmed state after success. When there are
more than two pending requests, **Review all requests** jumps to
the original Requests tab; outgoing requests are never treated as
incoming.

**Quick message** lists at most the first three alphabetically
sorted *accepted friends* with an independent 44pt **Message**
action. It routes to the existing secured private-chat screen and
does not create a friendship, auto-send an invitation or message
someone without mutual acceptance. **View all friends** opens
the original Friends tab if more than three exist. The full
search, All/Requests/Friends tabs, detailed groups, block/unblock,
removal confirmations and cross-account protections remain.

`friendsHub69.ts` is a pure read-only selector over the currently
authenticated, runtime-validated `/me/friends` data. It de-duplicates
by user ID, prefers the most recent supported server record,
sanitizes public display names and excludes any unexpected fields
such as email, phone or tokens. Invalid timestamps cannot rise
above genuine recent requests. Preview lists are bounded (2 and 3),
while totals reflect actual unique validated rows. No global
user directory, inferred friend suggestions, invite delivery,
new permission, backend route, storage or background task.

**Files:** `friendsHub69.ts`, `FriendsPanel.tsx`,
`tests/friendsHub69.test.mjs` (26 tests).

**iPhone QA:**
1. Profile → Friends & requests → All. If there are pending requests,
   Quick connections shows up to two with **Accept / Decline**;
   tap Accept, confirm it moves to Friends only after a refreshed
   server response.
2. With accepted friends, tap one of the compact **Message** buttons;
   verify it opens the actual existing direct message thread.
3. If there are more than two requests or three friends, tap
   **Review all requests** or **View all friends** and ensure the
   original tabs, search, actions and blocking tools still work.
4. Enter a name search or switch to a non-All tab: the quick
   panel should disappear, leaving the filtered list intact.
5. Check sign-out / account switch and offline errors: no
   previous account's names or a fake successful request.
6. On iPhone mini, every quick action should remain tappable without
   overlapping a long name.

Run `cd mobile && npm run typecheck && npm test` and verify via
Expo Go. The new 26 cases have been checked in an isolated evaluator;
full local Windows and GitHub CI require separate verification.

---

### Find People v68.0 — searchable authorized group directory (2026-11-18)

Inside a real joined or organized event, open **Details → People**.
The existing server-authorized group-member directory now includes a
compact **Find people by name…** field and three accessible filters:
**All**, **Organizer** and **Participants**. The current search and
role filter combine, and results update locally without a request.
Organizers appear at the beginning of the **All** list; participants
are alphabetized deterministically. Case, accents, excess spacing,
punctuation and word order do not prevent matching a shared public
display name. The UI shows an honest **N of M people** result counter
and a **Show all people** action when filters match nobody. The
original server 100-member cap remains explicit (first 100, not
pretended full roster pagination); never claim a global member count.

**Privacy and authorization:** only the current activity's existing
authenticated `GET /activities/{id}/members` rows are eligible.
The pure `filterActivityPeople68` helper whitelists the already verified
public user ID, display name and role, ignoring emails, phone numbers,
JWTs, contact information, message sender snapshots, and malformed
records. It does not query private IDs, rank by popularity, infer
friendship, fetch cross-activity profiles or make a global user index.
The existing member-profile screen rechecks member identity against
the same authorized directory before showing optional friend,
accepted-friend DM, shared bio or moderation actions.

**Navigation:** Tap a matching person to open the existing member
profile, then Back to return with search/filter choices intact.
Closing People clears the local query/filter; opening it again starts
at All. Guest, nonparticipant, unverified account and expired group
chat still cannot use this directory. Loading, retry and explicit
no-members states are preserved.

**Files:** `activityPeopleSearch68.ts`, `ChatScreen.tsx`,
`tests/activityPeopleSearch68.test.mjs` (25 cases).
No new backend endpoints, device permissions, dependencies,
database migrations or storage.

**iPhone QA**
1. Join an event with multiple members, open Details → People.
   Verify name search and All/Organizer/Participants role chips.
2. Search two names (including accented spelling), tap profile,
   then Back. Confirm the list retains the entered filter.
3. Choose a nonexistent name; confirm **Show all people** resets
   the filters. Tap **Chat** and reopen People; search should reset.
4. Try a group with no members or a failed member request:
   confirm the distinct loading/empty/error/retry messages.
5. Check guest and unjoined events cannot see private People.
   The directory never shows emails or phone numbers.
6. Verify group chat, friend request, profile, direct-message,
   organizer, event details and in-app calendar navigation.

Run `cd mobile && npm run typecheck && npm test` before Expo Go.
Local isolated tests are not a substitute for full Windows test pass.

---

### People Shortcut v67.0 — Details → verified participants (2026-11-18)

**Activity Details** now contains a compact **♧ People ›** action beside
the viewer's participation badge and the true event capacity. A current
authenticated joined participant or the event organizer can tap it
to jump directly into the **existing group member directory**, rather
than opening messages and manually finding the Members button.

**Security and truthfulness:** the shortcut appears only when the current
session has a verified signed-in user, completed participation check and
existing authorized group-chat access. A guest, a non-member, an old
departed membership or pending verification cannot see the button.
The parent rechecks token, user ID, current event, membership/organizer
relationship and available chat when the button is actually pressed.
Capacity is *not* presented as the number of members. The chat still
loads members via the existing authorized
`GET /activities/{id}/members` API and revalidates the selected member
against that directory. No public people search or extra API was added.

**Navigation:** Details → People opens `ChatScreen` with a one-shot
`initialMembersOpen67` intent. The directory fetch has its original
loading/error states and cancellation-by-generation protection.
The existing member profile supports the same safe public name and
role, accepted-friend DM, voluntary friend request and moderation/report
controls as before. Tap **Chat** in the header to switch from members
back to group messages, or **Back** to return directly to event
Details. Closing and reopening chat normally starts in messages; the
one-shot intent resets on chat closure or event change and is never
persisted across accounts. The original My Events, Calendar, Chats
and Organize routes are unchanged.

**Files:** `ActivityDetailsPanel.tsx`, `ChatScreen.tsx`, `App.tsx`
and `tests/activityPeople67.test.mjs` (15 scenarios).
No new dependencies, native permissions, migrations or public user
directory. Full backend authorization and chat-expiry rules still apply.

**iPhone QA:**
1. Join an event (or use one you organize), open its Details and
   check **People ›** beside your status. Tap it: the original
   authorized member directory should open immediately.
2. Tap a real participant → public profile; verify friend request,
   already accepted friend DM, and report controls have their
   original permissions. No imaginary people or follower counts.
3. Tap **Chat** within the directory, then **Back**. You should
   return to event Details. Open **Open group chat** again: it should
   start on messages, not reopen People.
4. Sign out or open an unjoined or canceled event: People must be
   absent without a verified group-chat session.
5. Try switching events/accounts while member loading is slow:
   no old member directory or previous account membership may appear.
6. Verify Favorites, directions, sharing, Join/Leave confirmations,
   arrival status, chats inbox and calendar still work.

Run `cd mobile && npm run typecheck && npm test` before testing in
Expo Go. New automated checks cover the route and permission guards;
a physical-device confirmation is still needed.

---

### Activity Details Overview v66.0 — faster decisions without fake data (2026-11-18)

**Activity Details** now opens with a redesigned, compact phone-first overview.
It keeps the real activity title, category, location, registration state and
favorite ★ action. Directly below them, two fact panels display the
**device-local event day**, **start–end time**, **duration** and **live/ended
state**. An overnight booking explicitly mentions the calendar day on which
it ends. The companion status strip shows the user's **verified personal
participation state** plus the published **capacity limit**, not a fabricated
attendee count. A guest, loading account, organizer, joined participant and
closed-registration visitor each see distinct truthful wording. The full
participation journey and check-in status remain below.

Three independent 48pt quick actions now live on the overview card:
**Directions** only for a valid published map pin; **Calendar** opens the
existing external Google Calendar **draft for review**, never auto-saves;
**Invite friends** opens the existing native sharing sheet only for a
currently shareable public event. The original map, Where directions, When
saving to ActivityMap/Google Calendar, description, guest-safe view, arrival
status and the existing **sticky bottom Join/Leave + authorized Chat**
remain intact. The legacy full-width invitation banner is consolidated
into the new Invite action, rather than being duplicated.

The new pure `activityOverview66.ts` uses only the existing
`ActivityDetailData`, `activityAvailability` and the current
`activityJoinJourney` status. It does not request a participant roster,
new API, phone location, extra permissions, authentication data,
background timers or storage. It never implies that capacity equals
the number of people attending. Invalid dates or capacities fail with
an honest unavailable label; multi-day durations include hours/minutes.

**Files:** `activityOverview66.ts`, `ActivityDetailsPanel.tsx`,
`tests/activityOverview66.test.mjs` (27 cases).

**iPhone acceptance**
1. Explore → any activity, My Events → Details, Calendar → Details, and
   Organize → Details should all display the redesigned overview.
   Check Back returns to the originating screen.
2. See title, category, valid local date, time, duration, registration
   status, location, real capacity and your *own* joined/organizer status.
   No fake participant count or avatar should appear.
3. Tap **Directions**, **Calendar** and **Invite friends**. Only valid
   actions should appear. Calendar must open a draft, and sharing
   requires explicit native confirmation.
4. Join an open event, then reopen details. Verify the server-confirmed
   membership, group chat and arrival status. Leaving still requires
   its existing confirmation dialog.
5. Check favorite ★ and in-app Calendar save remain distinct from
   actual event joining. Test a canceled/ended event and a guest view.
6. Verify narrow iPhone layout: all three shortcuts remain tappable
   without covering the text or sticky Join/Chat buttons.

Verify with `cd mobile && npm run typecheck && npm test`. Full
Windows/Expo acceptance remains required before calling this release verified.

---

### Up Next Quick Cards v65.0 — three tap-friendly shortcuts (2026-11-18)

**My Events → Upcoming** now starts with a compact **◷ Up next** section
listing **up to three** of the authenticated user's nearest joined events,
with one independently clickable **◌ Chat**, **Details**, and **▦ Calendar**
action on each card. The section can collapse via **Hide ▴** / **Show ▾**
to avoid repeating the existing full My Events list on a small iPhone.
It is hidden when searching, viewing Today/Past, or using the
overlap-only filter, so results still match the selected list mode.

The preview prioritizes **currently ongoing events** (earliest end
first), then future starts (earliest start first); deterministic ID
tie-breaks, de-duplication, and a strict maximum of three rows prevent
jumping or duplicate cards. Only server-supplied currently joined
memberships from `groupMyEvents` are used: departed memberships,
Saved ★ plans, organizer-only events, canceled/completed/ended events,
bad timestamps, and mismatched activity IDs are omitted. Chat
eligibility reuses the existing `canOpenMyEventChat` 20-hour rule and
does not bypass the server's authenticated chat access checks.
Unread counts appear only alongside available chats and are capped
at **99+**. Every action is an independent, accessible **44pt**
touch target; no nested button intercepts taps.

**Chat** opens the existing full-screen group chat, preserving the
My Events return route and server authorization. **Details** opens
the same verified activity detail panel as the full list, including
previous join/leave logic. **Calendar** opens the app's standalone
v63 Calendar (not a Google Calendar draft) and preselects the
activity's **device-local start date**; overnight activities can
be found on their starting day and the selected day remains in
session memory on return. Existing v61 account-specific calendar
preferences, chats, protected organizer drafts, and the original
My Events list are unchanged.

**New files:** `upcomingQuickCardsModel65.ts`,
`UpcomingQuickCards65.tsx`,
`tests/upcomingQuickCards65.test.mjs` (24 checks).
Integration: `MyEventsPanel.tsx` and `App.tsx`. No new
network endpoints, dependencies, device permissions, migrations,
or persistent user data.

**iPhone checks:**
1. My Events → Upcoming: verify **Up next** appears only when
   a valid joined upcoming event exists; it lists at most three.
2. Tap **Chat**: verify the authorized group chat opens and Back
   returns to My Events. If it is closed, no button should be enabled.
3. Tap **Details**: verify the existing activity details opens.
4. Tap **Calendar**: verify the full-page Calendar opens on that
   event's local date, even after selecting another date earlier.
5. Collapse and expand Up next; search for an event and switch
   to Today/Past and overlap filter. Up next must not intrude on
   filtered list results.
6. Change accounts and verify only that user's joined events are
   shown; Saved ★ or departed events must not acquire Chat access.
7. Verify the original My Events full list, organizer event buttons,
   time planning, group chat and calendar preferences still work.

To test: `cd mobile && npm run typecheck && npm test`.
Launch the existing Windows Expo Go demo script after local checks pass.

---

### Calendar to Chat Quick Navigation v64.0 — One-tap event conversations (2026-11-18)

Go to **My Events → Calendar ›**. The standalone Calendar page now offers
two distinct shortcuts:

- **◌ Chats ›** in its header opens the existing authenticated Chats inbox,
  leaving the five bottom tabs unchanged for narrow iPhones.
- **◌ Open chat ›** directly beneath an eligible event's **View details**
  card in both the **Cards** and **Timeline → My events** day agendas.
  Opening an event's details still works on its separate, accessible tap target.

Only genuine **Joined** or **Organizing** events from the current account's
verified data can advertise the new group-chat action. **Saved ★** tentative
plans do not provide chat access; canceled/completed/invalid events and
conversations whose **20-hour post-event window** has ended do not show
the shortcut. The helper `calendarChatEligible64.ts` only determines
whether to show a convenience action. It **never authorizes a chat**.
On every tap the parent checks current user, active membership or the
account-verified organizer list, validity of schedule and expiry using
`Date.now()`, then opens the existing `JoinedChatPanel` with the
original bearer-token `/activities/{id}/chat-access` and messages
queries. Backend rules remain authoritative and can reject access.

When the chat is opened from Calendar, its **Back to Calendar** button
returns directly to the selected date without cycling through My Events,
Explore, or details. Existing Chats inbox, My Events, and Organize origins
still return to their original destinations. Choosing a user in chat
continues to use the existing authenticated direct-message route.
No new APIs, backend data, native permissions, storage, or migrations
are required. Account isolation, protected organizer drafts, unread
tracking, and 20-hour chat expiry semantics remain intact.

**iPhone acceptance**
1. My Events → Calendar ›. See **‹ My Events** and **◌ Chats ›**
   side by side. Tap Chats and confirm the existing inbox appears.
2. Return via My Events → Calendar. Choose a day with a Joined or
   Organizing ACTIVE event and switch to **Cards**. Check that
   **View details** and **Open chat** are independent touch targets.
3. Open chat, then **Back to Calendar**. The same date should remain
   selected. Check messages/replies still use the existing chat.
4. Switch to **Timeline → My events**. The same authorized chat
   shortcut should appear beneath its event details card.
5. Saved ★ plans and canceled/completed events should have no
   Open chat action. A group whose end was more than 20 hours ago
   should also have no action.
6. Confirm unjoined events cannot open a chat by switching to
   another account; the server must still reject unauthorized access.
7. Check My Events chat entry, Organize messages, Chats inbox,
   creation via time slot, and v61 Calendar preferences remain working.

**Files:** `calendarChatShortcut64.ts` (pure visibility guard),
`tests/calendarChatShortcut64.test.mjs` (19 scenarios), and updated
`CalendarScreen63.tsx`, `MyCalendarPanel46.tsx`,
`DayTimelinePanel51.tsx` and `App.tsx`.

Verify locally with `cd mobile && npm run typecheck && npm test`.
Use the existing Windows Expo Go launcher to check the actual iPhone UI.

---

### Standalone Calendar Screen v63.0 — Full-page planning (2026-11-18)

**My Events → Calendar ›** now opens a **dedicated full-page Calendar screen** instead
of showing a long calendar beneath the membership list. The familiar five bottom
tabs remain unchanged, preserving readable labels on small phones such as iPhone
12 mini. While Calendar is open, the existing **My Events** tab stays highlighted;
the full-page header provides **‹ My Events** to return to the event list, plus
**↻ Refresh** to reload authenticated memberships and organizer activities.

The new `CalendarScreen63.tsx` composes the **same** `MyCalendarPanel46` component
used in v46–v62, rather than maintaining a second calendar implementation.
It retains **Month/Week**, **Plan time/My events**, **Timeline/Cards**, the 30-minute
to 4-hour duration picker, free start suggestions, event detail cards, and
all v54–v62 organizer-draft protections. Standalone mode removes the redundant
inner "My Calendar" heading and keeps touch targets at least 44 points high
for the new back/refresh controls. The original in-panel calendar code remains
only as a compatibility fallback for standalone uses of `MyEventsPanel`;
the normal authenticated App route always opens the dedicated screen.

**Source and authorization:** joined activities are derived solely from the
existing `groupMyEvents` on the authenticated `/me/activities` feed; it excludes
left memberships and de-duplicates events. Organizer rows come only from the
account-verified `/me/organized` request; Saved ★ remains guarded by the current
account's loaded favorite IDs. Both **My Events** and **Calendar** screen entry
trigger the existing organizer schedule refresh, and the new Refresh button
also reloads memberships. No new backend API, permission, database migration,
or calendar-provider integration was added. Free-time availability still
reflects **ActivityMap only**, not Google or Apple calendars.

**Navigation safety:** opening a calendar event shows the existing Activity
Details screen. Its back button reads **Back to Calendar** and returns to the
dedicated Calendar route, not Explore/My Events. The selected date is preserved
in in-memory app state while moving between Calendar, Activity Details, and
Organize. The selected date is **not** persisted to SecureStore: after a fresh
app launch it starts at today, and switching accounts clears the session date.
The v61 Month/Week, Timeline/Cards, and duration choices remain securely
account-scoped and persistent.

Creating from the new screen still calls the original
`calendarCreateDraft55` validation before setting an account-bound,
single-use organizer intent. The organizer again verifies the date and
duration and prompts to protect any existing unfinished draft. Nothing
is published by opening Calendar, selecting a day or previewing a slot.

**Manual Expo Go acceptance tests**
1. My Events → **Calendar ›** opens the standalone screen. Check the
   back and refresh controls. The original My Events search and chat
   entry remain in the event-list screen.
2. Try Month, Week, Cards, Timeline, Plan time and a 1.5-hour slot.
   Confirm the existing v61 duration and view preferences are retained.
3. Choose a future date with a joined or organized activity. Tap its
   card, then **Back to Calendar**; the same date should still be selected.
4. Choose an eligible start and press Create. Check Organize receives
   the correct day, start and duration and respects any protected draft.
5. Refresh on Calendar; verify the displayed organizer and joined
   activities update without showing another account's rows.
6. Switch accounts; the new account must not display the previous
   account's organizer schedule, saved activities or selected date.
7. Switch between bottom tabs; they should remain the original five,
   legible on iPhone 12 mini.

**New files:** `CalendarScreen63.tsx` and
`tests/calendarScreen63.test.mjs` (17 scenarios).
The existing App route, My Events entry point and MyCalendar component
are updated without changing backend contracts. Verify with
`cd mobile && npm run typecheck && npm test` and the Windows Expo demo script.

---

### Compact Calendar v62.0 — Focused day planning for smaller iPhones (2026-11-18)

**My Events → Calendar → Timeline** now uses a focused two-tab layout
inside each selected day: **Plan time** (default) and **My events**.
Previously the 28-cell time planner was always followed by the entire
day agenda and all free-gap controls, requiring unnecessary scrolling.
v62 keeps **only one primary tool visible at a time**, with the original
v58/59 grid under Plan time and day event cards under My events.

**Plan time** retains the current per-account v61 duration preference
and requires an explicit **Create ›** confirmation for an unpublished
new event. **My events** lists actual joined, organized, saved ★ and
completed activity cards in original chronological order; completed
activities remain visible even though they no longer block a free
start. Tap a card for existing activity details, check-in or chat.
The **Show free gaps ▾** option under My events restores the earlier
v57 expanded green intervals and all their paginated 2-hour starts.
This option stays collapsed by default, but no capability has been
removed. The day summary shows the real number of event cards and
the 08:00–22:00 ActivityMap-only unbooked minutes. No external
calendar integration or universal free/busy claim was added.

**Suggested free time** under the main calendar now defaults to a
short expandable header rather than occupying a block of the page.
Tap **Show ▾** to reveal all previous v56 Morning / Afternoon /
Evening suggestions, and **Hide ▴** to collapse again. Every old
suggestion still creates the existing two-hour unpublished draft.

In **Week** the seven days remain visible as short summary rows.
Only the currently selected day displays its Morning / Afternoon /
Evening options by default. Tap **Times ▾** on any other day to
expand its valid starting times; **Less ▴** collapses it. **View ›**
still navigates to the selected day, and period previews still
require a separate Create confirmation. Week duration follows
the same v61 account-scoped preferences as before.

All new controls use accessible 40–44 px minimum touch targets,
appropriate for the narrow iPhone 12 mini. No new dependencies,
backend routes, account permissions, migrations, or storage were
introduced. The v62-only focus and expanded state are intentionally
session-local; v61 persists the established Month/Week,
Timeline/Cards, and preferred duration.

**Manual iPhone checks**
1. Open My Events → Calendar → Timeline; default is **Plan time**.
   The full 08:00–22:00 grid is visible, without duplicate event
   cards following it. Choose a valid start and confirm the draft.
2. Tap **My events**; verify cards open their existing details.
   Tap **Show free gaps** and verify the former v57 paginated
   start-time shortcuts still work. Tap again to hide them.
3. Return to **Plan time** and check the saved duration is kept.
4. Tap **Suggested free time → Show** and verify all v56
   shortcut buttons are still accessible.
5. Open **Week**; check seven day summaries fit in a more compact
   list, and **Times** expands only the selected day's periods.
6. Change dates, durations and accounts, and verify the v61
   saved settings and v54 organizer draft confirmations are intact.

**New sources:** `calendarCompact62.ts`,
`tests/calendarCompact62.test.mjs` (18 regression and
presentation checks). The existing DayTimelinePanel51,
MyCalendarPanel46 and WeekPlannerPanel60 components are updated
without changing app navigation or API schemas.

**Local verification:** from `mobile/`, run
`npm run typecheck && npm test`, then start Expo Go using
`scripts/start_mobile_demo_windows.ps1`.

---

### Remember Calendar Preferences v61.0 — restore your personal view (2026-11-18)

**My Events → Calendar** now remembers the user's selected **Month/Week**
calendar view, **Timeline/Cards** day agenda, and **event duration**.
The six v59/v60 duration options (30 min, 1 hour, 1.5 hours, 2 hours,
3 hours, 4 hours) are **shared** by the daily Time grid and the weekly
availability planner. Changing duration in either view updates the
other; leaving and reopening My Calendar restores the last selection,
even after restarting Expo Go.

Preferences are stored using the project's existing
`expo-secure-store` dependency, isolated by the signed-in **user UUID**.
The serialized local record includes **only** `viewMode`, `dayMode`,
and `duration`. No events, selected dates, locations, private messages,
emails, passwords, or authentication tokens are persisted by this feature.
Storage keys validate the account UUID and writes are sequential so
rapid taps cannot be overwritten by an older asynchronous write.

When preferences are still loading, the calendar temporarily shows
**Loading your calendar settings…** rather than mounting controls with
stale defaults. On bad persisted values or a storage error it safely
uses the v60 defaults: **Month, Timeline, 2 hours**. Storage failure
shows a non-blocking notice; no event creation or backend permission is
affected. In-memory selections remain usable even when preferences
cannot be saved. Switching accounts cannot apply a stale asynchronous
restore from a previously viewed account.

A new signed-in account starts with the defaults and does not inherit
another account's preferences. The **selected calendar day is deliberately
not saved**; next visit starts at today's local date, preventing stale or
past calendar shortcuts. v54 encrypted drafts, v55–v60 planning constraints,
14-day/10-minute validation, authorization, confirmed vs Saved ★
bookings, and existing date/time pickers are unchanged.

**Test on iPhone:**
1. My Events → Calendar → **Week**. Select **1.5 hours**.
2. Switch to **Timeline** and confirm the Time grid also shows
   **1.5 hours** selected. Choose **Cards** if desired.
3. Navigate away to Explore and back to My Events → Calendar. Check
   **Week**, **Cards**, and **1.5 hours** are restored.
4. Restart Expo Go and verify these three preferences restore.
5. Sign into a **different account**; it should start at
   **Month / Timeline / 2 hours**, without copying the first user's
   settings. Sign back in to restore the first account's choices.
6. Make several rapid duration/mode changes and reopen calendar;
   the **last** choice should win.
7. Open the selected date and confirm event creation, conflicts and
   protected organizer drafts behave exactly as before.

**New modules:** `calendarPreferences61.ts` (validated, serialized
per-account persistence), `calendarPreferencesSecure61.ts` (Expo storage
adapter), and `tests/calendarPreferences61.test.mjs`.
No new library, backend API, migration, GPS, or native calendar
permissions. Run `npm run typecheck && npm test` from `mobile/`
before launching the existing Windows Expo script.

---

### Weekly Availability Planner v60.0 — Compare a whole week (2026-11-18)

Open **My Events → Calendar → Week**. The new **Weekly free time**
panel appears below the Monday-first weekly date strip. It shows
all **seven days** in the selected week at once, together with the
number of usable starts in three local-time periods: **Morning
08:00–12:00, Afternoon 12:00–17:00, Evening 17:00–22:00**.
Counts are **possible 30-minute-aligned starting instants** for
the selected event duration, not hours or actual reservations.
Each period shows the first currently eligible start or a dash if
none exists.

Pick one of the same **six durations** supported by v59:
30 min, 1 hour, 1.5 hours, 2 hours (default), 3 hours, 4 hours.
Each duration recalculates the overview for the whole week.
Tap a green period to preview its first suitable start, then
confirm **Create ›** to open the existing **unpublished** organizer
draft with the correct day, start and end. For all remaining starts
on any day, use **View ›** to focus the detailed daily Time grid.
Tapping a period alone never publishes or submits an event.

All calculations reuse the verified ActivityMap calendar feed.
Only ACTIVE joined and organized activities block a time slot.
Saved ★ is displayed as tentative; completed/cancelled events
do not reserve hours. Each complete candidate must pass the
existing v59 checks for overnight and partial overlaps, the
10-minute start buffer, the strict 14-day publication window,
and actual device-local dates. Invalid or past weeks still display
seven navigable days but do not show usable start times.
Before a confirmation, the weekly picker recomputes choices
using the real clock. The account-bound organizer handoff again
checks exact duration, while v54 protected drafts, v52 conflict
review, v53 preview and all previous month/week and v55–v59
controls remain intact. No new backend endpoint, native
permission, storage or migration was added.

**iPhone acceptance checks**
1. My Events → Calendar → Week: seven cards Monday through
   Sunday should appear. Navigate **Previous week / Next week**
   to check cross-month and cross-year dates.
2. Compare the numbers for **30 min** versus **4 hours**;
   longer events must offer fewer possible starts.
3. Tap a green **Afternoon** slot on a future day, confirm
   **Create ›**, verify Organize opens with that exact date/time.
4. Tap **View ›** to switch the selected date without creating.
   Timeline and the v59 daily duration picker must still work.
5. Add an ACTIVE joined or organized event, refresh, verify
   its occupied period loses conflicting starts; Saved ★
   does not block starts.
6. Test today close to the current clock, past days, a
   midnight-spanning booking and dates beyond the 14-day
   horizon. No invalid start may open a new draft.
7. Leave an unfinished organizer draft, choose a weekly
   start, and verify **Keep saved draft / Create on selected
   day** confirmation still appears.
8. Switch between Month/Week/Cards/Timeline and confirm
   previously working controls are unchanged.

**New source:** `weekAvailability60.ts` (pure weekly model),
`WeekPlannerPanel60.tsx` (accessible weekly UI), and
`tests/calendarWeekAvailability60.test.mjs` (24 scenarios).
Run `npm run typecheck && npm test` from `mobile/`, then
launch Expo Go using the Windows demo script.

---

### Flexible Duration Picker v59.0 — choose 30 minutes to 4 hours (2026-11-18)

**My Events → Calendar → a future date → Timeline → Time grid**
now includes six touch-friendly duration choices: **30 min, 1 hour,
1.5 hours, 2 hours, 3 hours, 4 hours**. Default is still **2 hours**
for complete backward compatibility with the v55–v58 calendar flows.
Pick a duration first, then tap a green half-hour start in the grid.
The preview highlights the exact selected number of half-hour cells
(1, 2, 3, 4, 6, or 8), shows the real start and end, and requires an
explicit **Create ›** tap. Nothing is published automatically.

Each duration is independently checked against the current account's
ACTIVE joined and organized ActivityMap activities, including intervals
that overlap the previous day and bookings with minute-level times.
Saved ★ remains tentative and does not block availability; completed
and cancelled activities do not reserve time. The latest possible
start depends on duration within the visible 08:00–22:00 window:
21:30 for 30 minutes, 21:00 for 1 hour, 20:30 for 1.5 hours,
20:00 for 2 hours, 19:00 for 3 hours, 18:00 for 4 hours.
Short gaps support a short activity when they cannot fit a
two-hour appointment.

v59 forwards the chosen duration as an account-scoped, one-time
intent through My Events and App to Organize. Validation runs at
initial selection, again on **Create** with the live clock, and once
more on organizer handoff; the original organizer 14-day
publication window, 10-minute start buffer, secure autosaved-draft
prompt, schedule-conflict review, and public-card preview remain
unchanged. Users can still adjust the schedule manually in the
existing native date/time picker. No new API, database migration,
third-party calendar integration or native permission.

**iPhone acceptance**
1. Open My Events → Calendar → Timeline → Time grid; switch from the
   default 2 hours to 30 min, choose 21:30 on a free eligible day.
   Check the draft shows 21:30–22:00 exactly.
2. Choose 3 hours, tap 19:00; the selected block must reach 22:00
   without spilling into the next day.
3. Create a booked 10:00–11:00 event and refresh. A 30-minute option
   can fit 09:30–10:00 but not 09:30–10:30. Longer conflicting
   choices are disabled.
4. Test a 1-hour slot in a gap too short for a 2-hour event.
5. Confirm saved ★ plans don't reserve the grid; confirmed
   joined/organized events do.
6. Recheck past dates, a start under 10 minutes from now,
   overnight commitments and dates beyond 14 days. None should
   create a false valid option.
7. Verify v57 gap shortcuts and v56 Morning / Afternoon / Evening
   suggestions still create their original two-hour drafts.
8. Verify existing unfinished drafts still require explicit
   Keep saved draft / Create on selected day confirmation.

**Local checks:** run `npm run typecheck && npm test` from `mobile/`
then test in Expo Go SDK 58. New cases live in
`tests/calendarDuration59.test.mjs`; new pure helper:
`calendarDuration59.ts`. Existing v58 model and UI extend without
replacing the earlier timeline.

---

### Visual Hourly Planner v58.0 — Touch-select two-hour windows (2026-11-18)

**My Events → Calendar → select a day → Timeline** now shows a
collapsible **Time grid · 08:00–22:00** above the original detailed
day agenda. Each of the fourteen hourly rows has two accessible
30-minute cells (08:00, 08:30, …, 21:30). The compact two-column grid
works on smaller iPhones without requiring horizontal dragging.

**How to plan:** tap any green **Free start** cell to preview a
2-hour block. Four consecutive half-hours are highlighted blue; the
chosen start is dark blue. Review the exact start/end shown beneath
the grid, then deliberately tap **Create ›** to open the existing
unpublished three-step organizer draft with the exact selected time.
Selecting a start never saves or publishes an event. Tapping another
green cell changes the selection; **Hide / Show** collapses the grid
without replacing the old v57 expanded-gap list.

**Correctness:** red **Booked** cells correspond to actual ACTIVE
joined/organized ActivityMap appointments. A Saved ★ event is a
tentative visual marker and never blocks an otherwise legal start.
Grey cells are non-actionable past time, intervals shorter than two
hours, or end-only 20:30–22:00 cells. 20:00–22:00 is the last valid
two-hour activity window. Every valid green start is sourced from the
same v57 gap helper and passes v55 10-minute buffer, device-local
half-hour alignment and 14-day backend publication limits. The
confirmation button checks against `Date.now()` again, and the
existing account-scoped organizer handoff, v54 draft protection and
v52 conflict review revalidate later. No external calendar, native
permission, new network endpoint or data migration was added.

**Test locally on iPhone**
1. `My Events → Calendar → Timeline` and a date within 14 days:
   the grid displays 14 hourly rows and offers green valid starts.
2. Tap 13:30: **13:30–15:30** is highlighted across four cells.
   Tap **Create ›** and check the organizer time fields are exact.
3. Refresh after joining or organizing a 14:00–15:00 event. Cells
   covered by the appointment become red, with no misleading
   13:30–15:30 shortcut.
4. Saved ★ activities show tentative markers without falsely
   blocking an otherwise free start.
5. Today near the current clock, past dates, outside the 14-day
   horizon, and the last three end-only cells offer no invalid start.
6. **Hide** and **Show** the grid, and verify the original timeline
   detail cards and v57 clickable gap choices still work.
7. Confirm a previously saved organizer draft is never overwritten
   automatically when choosing a calendar start.

**Checks:** `cd mobile && npm run typecheck && npm test`.
The 20 new cases reside in
`tests/calendarHourGrid58.test.mjs`; model logic is
`hourGridModel58.ts`, the UI is `CalendarHourGrid58.tsx`.
All existing calendar navigation and backend authorization rules
remain unchanged.

---

### Interactive Day Timeline v57.0 — Tap free gaps to schedule (2026-11-18)

**My Events → Calendar → select a day → Timeline** now lets you tap a
green **Free on ActivityMap** interval directly in the day itinerary.
Tapping expands a compact **Select a two-hour start** chooser with
half-hour-aligned start/end buttons. Each choice calls the same secure
v55/v56 calendar-to-Organize flow and opens a new **unpublished**
three-step draft with the precise selected day and time already set.
A full free 08:00–22:00 day has 25 possible two-hour starts.
Choices are paginated in groups of six with **Earlier / Later** for
comfortable tapping on smaller iPhones. Tap the green gap again to
collapse. Actual activity cards still open their details.

**What counts as free:** the timeline uses the authenticated in-app
calendar. Only ACTIVE joined and organizer-owned ActivityMap events
block a start. Tentative Saved ★ plans, completed history and cancelled
activities do not occupy the booking window. Half-open intervals
allow a 14:00 start when a booked event ends at 14:00.
Overnight events are correctly clipped to the selected day's
08:00–22:00 planning window. Gaps shorter than two hours offer
no creation shortcuts.

To avoid claiming availability before organizer schedule loading,
gap buttons cannot open a time picker until the current account's
organizer list has loaded successfully. Every suggested start must
be in the same selected device-local day, on a 30-minute boundary
between 08:00 and 20:00, and at least ten minutes in the future.
The existing v55/v56 validation also checks the strict backend
14-day publication horizon, daylight-saving date normalization and
exact 2-hour length. Expired options are checked again at the
calendar click and organizer handoff; an invalid selection never
silently falls back to another time.

**Previous features remain intact:** v56 Morning / Afternoon /
Evening suggestions, the blue v55 Create event button, v51 event
timeline and card view, Month and Week navigation, v54 protected
local drafts, v52 schedule conflict warnings and v53 public card
preview. If a saved unfinished draft exists, you still explicitly
choose whether to keep or replace it. The user can edit the
proposed start and end with the existing time picker before
publishing. No new API, data store, native library, permission,
external-calendar integration or automatic publishing.

**iPhone acceptance**
1. Update and open My Events → Calendar → a future day within the
   next 14 days → Timeline. Tap a green Free on ActivityMap interval.
   Verify the two-hour choices and tap the desired interval.
2. On Organize → When & where, check the exact start/end were
   prefilled. A 13:30–15:30 shortcut must not become 17:00–19:00.
3. For a long free gap use Later / Earlier to see additional
   half-hour choices; tap the same gap again to collapse.
4. Join or organize an activity that blocks part of the day.
   Refresh the schedule and verify the corresponding start times
   disappear. Check that saved ★ plans alone do not block.
5. Attempt a short gap, past day, late today and >14-day date.
   None may offer a misleading valid two-hour shortcut.
6. Save an unfinished v54 draft, select another timeline start and
   verify the Keep saved draft / Create on selected day confirmation.
   Recheck v52 conflict acknowledgement before publishing.

**Validation:** in `mobile/` run `npm run typecheck` and `npm
test` and then verify the same behaviors in Expo Go SDK 58 on
iPhone. New pure-function tests are in
`tests/timelineGapChoices57.test.mjs`.

---

### Smart Free Time Suggestions v56.0 — Find a window from My Calendar (2026-11-18)

**My Events → Calendar → select a day → Suggested free time** now
offers up to three independent, two-hour openings: **Morning**,
**Afternoon** and **Evening**. Each green choice shows its real
phone-local start and end (e.g. 10:00–12:00) and a **Use time** action.
Tap one to open the existing three-step organizer editor with **that
exact day and time already filled in**. The ordinary blue **Create
event** button still defaults to v55's 17:00/next-half-hour suggestion.

**What is considered booked:** only ACTIVE joined and organizer-owned
events from the user's loaded ActivityMap calendar. Cancelled,
completed and tentative Saved ★ plans do not block free slots. Active
bookings intersecting a candidate window make it unavailable,
including events crossing midnight. Touching endpoints are allowed:
an event ending at 14:00 does not conflict with a new 14:00 start.
Recommendations cover local 08:00–22:00, start on a half-hour
boundary, last exactly two hours, and honor the 10-minute preparation
buffer and the backend's strict **14-day** publication horizon.
Invalid dates and past starts cannot be selected.

To avoid misleading recommendations while the user's schedule is
loading, **Suggested free time** shows a loading explanation until
the organizer-owned events feed has completed successfully. Once
loaded, the screen explicitly says **only ActivityMap events** are
checked: private external calendars, personal obligations, and other
unloaded or newly changed data are not guaranteed. The v52 organizer
schedule conflict check runs again before publication, and any
required acknowledgment must still be given.

v56 reuses v55's one-shot account-scoped navigation and v54's
encrypted draft recovery. If you already have a local unfinished
draft, the app presents **Keep saved draft** or **Create on selected
day** before replacing it; nothing is auto-published or discarded.
The chosen precise slot is revalidated at navigation and organizer
handoff time, without silently reverting to 17:00 or moving days.
All existing date/time picker controls remain editable. No new
server endpoint, native permission, app dependency or external
calendar sync is introduced.

**Test on your iPhone (Expo Go):**
1. From My Events select **Calendar**, then a future date within
   14 days. Find green morning/afternoon/evening openings after the
   organizer schedule finishes loading.
2. Tap **Use time** for e.g. 14:00–16:00. In Organize → Step 2,
   verify the selected date, 14:00 start and 16:00 end are retained.
   Return to Calendar and confirm that the regular **Create event**
   still opens at the default v55 time.
3. Create a test organizer event spanning one candidate window,
   reload My Events / Calendar, and check the overlapping two-hour
   option is no longer offered. A Saved ★ plan alone should not
   block suggestions.
4. Save a partially completed draft using v54 **Save & close**.
   Choose a different green slot: select **Keep saved draft** to
   preserve it, then repeat choosing to replace it after explicit
   confirmation.
5. Try a past day, a day more than 14 days out, and late today.
   No time choice should pretend an invalid or expired date is
   available. The app still validates the final publishing time.

**Validation:** run `npm run typecheck` and `npm test` in
`mobile/`. The new unit/regression suite is
`tests/calendarFreeSlots56.test.mjs`. All calculations are local,
in the device timezone; none are availability claims about external
services.

---

### Calendar-to-Organize Quick Create v55.0 (2026-11-18)

**My Events → Calendar → choose a day → ＋ Create event** opens the
existing three-step **Organize** activity wizard with the chosen local
day prefilled. This works from the Month or Week calendar and from
Timeline or Cards on the chosen day. The suggested start is **17:00
local time** on a future day; for today, when 17:00 is too close or has
passed, the shortcut chooses the next half-hour slot with at least a
ten-minute preparation buffer. The proposed end is two hours later.
Check-in default timestamps follow the proposed start, although
attendance remains off until intentionally enabled. All four times can
still be adjusted through the existing date/time picker.

**Eligibility matches backend creation rules:** the proposed start must
be strictly in the future and no more than 14 × 24 hours away. Past
days, impossible dates, too-distant future days, and today after the
last usable time have a disabled shortcut with an explanation. The
target is revalidated on tap and again when opening the editor, so an
old calendar screen cannot silently create tomorrow instead of today.

**v54 protected drafts:** After tapping the calendar shortcut, the
Organize screen waits for account-specific SecureStore loading before
opening the wizard. If there is an unfinished event or saved local
draft, it explicitly offers **Keep saved draft** or **Create on selected
day**. Replacement clears the stored draft **before** creating the
new one; if encrypted storage deletion fails, no replacement opens.
The request is account-bound and handled only once. Editing an event
is still distinct from creating one, and v54 autosave/restore remains
available after the new wizard opens.

The shortcut only fills a local draft. It **does not publish an event**,
reserve a place, add an external calendar entry, or bypass validation.
The normal v52 schedule-conflict review and v53 public-card preview
remain in the final review step. No new backend calls, native modules,
permissions, additional app dependencies or background jobs.

**iPhone acceptance**
1. My Events → Calendar → select tomorrow in **Month** → **Create
   event**. Check that Organize opens **Step 1** with start/end on
   tomorrow (suggested local start 17:00), then continue to
   When & where and adjust via touch date/time pickers.
2. Return to My Events → Calendar → **Week**. Select another day
   and verify it opens the same existing wizard. Check both
   Timeline and Cards selection.
3. Save & close a partially written v54 draft. Tap Create event on
   another calendar day; choose **Keep saved draft**, then resume it.
   Repeat choosing **Create on selected day**, confirming replacement
   only after you accept it.
4. Pick yesterday or a date more than 14 days ahead: the action must
   be disabled and display a reason. Near the end of today it must
   never silently shift to tomorrow.
5. Complete title, place and map location, verify the v53 preview and
   v52 schedule warning/acknowledgment, then publish using the
   existing authenticated action. No event is published from the
   calendar shortcut itself.
6. Switch between test accounts: a pending calendar shortcut for one
   account must never open the other account's editor.

**Validation:** from `mobile/` run `npm run typecheck` and
`npm test`; then test date/time selections on your iPhone with
Expo Go SDK 58. Dates use the device's local timezone.

---

### Organizer Draft Autosave v54.0 — Resume instead of retyping (2026-11-18)

**Organize** now offers private, on-device autosave for its existing
three-step activity wizard. In a new event or an edit, unsaved title,
description, category, location, map coordinates, capacity, registration,
attendance, exact date/time picker entries and current step are preserved.
Saved drafts are **not published**, are never synchronized to the server,
and never bypass the existing publish-time validation.

When the editor is open, it saves shortly after input changes. **Save &
close** flushes immediately and returns to the organizer hub. Switching
tabs unmounts Organize, so v54 also flushes the most recent draft to
SecureStore during unmount. On reopening Organize the app offers an
**Unfinished event saved on this device** banner with **Resume draft**
and **Discard**. Restoration is explicitly opt-in; it does not silently
overwrite a live edit. For saved edits, the event must still exist in
the current authenticated `/me/organized` list before restoring. Date
picker inputs and the exact last wizard step are restored. An expired
date might need correction; ordinary validation still applies.

The data is encrypted using existing Expo SecureStore and is scoped to
the authenticated user UUID; another account cannot read it. Long text
is divided into UTF-8-safe chunks below a conservative per-item byte
limit, with a versioned metadata record written last. Saves, clears
and reads are serialized per account, so quick typing and explicit
clearing are not reordered. No additional npm packages, API endpoints
or cloud storage are involved. Passwords and session tokens are never
stored in organizer drafts.

**Discard** requires a confirmation and deletes the local draft.
Successful server-confirmed publication also deletes it. A storage
failure is shown honestly; the app never claims a failed save succeeded.
The existing v52 conflict acknowledgement is **not** persisted and
must be rechecked after restoring. v53 public-card preview remains
read-only.

**Acceptance test (Expo Go, one account):**
1. Open Organize → Create new activity. Fill title, description,
   location, capacity and choose start/end using calendar and time
   controls. Continue to Step 3.
2. Tap **Save & close**, then tap **Resume draft**: all values, picker
   selections and step should be restored without publishing.
3. Edit a description and switch to My Events. Return to Organize and
   resume the recovered draft. Confirm the latest text is present.
4. On the restored Step 3, verify **v52 Schedule check** still works
   and requires acknowledgment again for a conflict. Check v53
   preview still shows the exact unsaved values.
5. Publish one valid event. After returning to Organize, no recovery
   banner should remain for that published draft.
6. Start a new draft, press **Discard**, confirm, switch tabs and
   return. Nothing should be restored.
7. Sign in as another account on the same device; the first
   account's saved draft must never appear. Sign back into the first
   account to confirm its own separate recovery state.

**Limitations:** Autosave is on this device only. App deletion or
device data removal deletes drafts. Very sudden force-kill or OS
termination before the most recent local write completes may lose
the last few keystrokes; use **Save & close** when important.
No external calendar synchronization, background execution or
unrestricted remote draft recovery is implied.

**Validation:** From `mobile/` run `npm run typecheck` and
`npm test`, then test tab switches and app reopening on iPhone.

---

### Organizer Public Card Preview v53.0 — See it before you publish (2026-11-18)

**Organize → Create/Edit activity → Step 3: Review & publish** now shows the
**actual Explore-style activity card** inside an obvious **PREVIEW ONLY**
frame. This preview shares the existing `ExploreActivityCard` layout, category
emoji, local start time, schedule status, capacity wording, registration
status, title, description and venue. It is intentionally read-only: tapping
it cannot navigate, join, save, publish, or open a map. Real Explore cards
remain fully interactive. No images, ratings or attendee counts are invented.

The card updates directly from unsaved form values, including the
calendar/time pickers, registration switch, check-in switch and capacity.
It also shows duration and explains that server validation controls actual
visibility and availability. The old duplicate wall of text has been
replaced rather than shown twice.

Incomplete titles, categories, venue names, invalid capacities and invalid
start/end intervals show a clear **card not ready** state instead of a
misleading complete card. A blank capacity really is unlimited; malformed,
negative, fractional or unsafe capacity is **not** shown as unlimited.
For a cancelled or completed activity being edited, the preview does not
misrepresent the event as publicly discoverable, even if its original
registration switch remains on.

The existing v52 **Schedule check · ActivityMap only**, conflict
acknowledgement, FastAPI submit validation, protected account queries and
publication wizard remain untouched. A preview never creates an activity.

**iPhone acceptance:**
1. Open **Organize → Create new activity** and complete Basics and
   When & where (including date and time using the touch picker).
2. In Review & publish, verify **ACTIVITYMAP · EXPLORE CARD**, the
   **PREVIEW ONLY** badge, category emoji, title, description, local
   schedule, venue, registration status and capacity. Tap the preview:
   it should **not** open another screen.
3. Change capacity, registration and attendance switches. Check that
   displayed details update immediately without publishing.
4. Enter invalid capacity (e.g. `abc`, `-2`) or remove an essential
   field by going Back. The card must clearly indicate it is not ready.
   Submission must still fail existing final validation.
5. Create an event, open its actual Explore card, and compare styling.
   Real Explore details and map actions should still work.
6. Confirm v52 schedule warnings/acknowledgment work, and test cancelled
   or completed edits without suggesting they are visible in Explore.

**Validation:** From `mobile/`, run `npm run typecheck` and `npm test`.
Then confirm layout, especially on narrow devices such as iPhone 12 mini,
with Expo Go. GitHub source checks alone do not confirm phone acceptance.

**Scope:** No additional packages, server endpoints, OS permissions,
background tasks, network traffic, or mock users.

---

### Organizer Schedule Review v52.0 — Account-aware pre-publish warning (2026-11-18)

On **Organize → Create new activity / Edit activity → Step 3: Review & publish**,
the existing preview now includes the event description and duration, plus a
**Schedule check · ActivityMap only** panel.

The panel checks the new local date/time against this user's existing
**active joined and organized** activities using the already-authorized
`/me/activities` and `/me/organized` endpoints. Conflicts use absolute
instants and half-open start/end intervals, so back-to-back events are safe,
overnight activities remain comparable, and events being edited never
conflict with themselves. Cancelled, completed, departed, malformed and
duplicate activities do not create warnings. Own organized activities
win if duplicated in joined memberships.

If both sources load and no confirmed conflict exists, a green confirmation
states no overlap **with loaded ActivityMap activities only**. Otherwise the
organizer sees a named list of overlapping commitments (up to four on the
phone, with an overflow count). If either source fails, the app explicitly
says it **could not verify** the full schedule. The app never claims to check
external calendars, personal commitments, or tentative saved plans.

Overlaps are **warnings, not automatically blocked publication**. To publish
despite conflicts or incomplete schedule loading, the organizer must
**explicitly acknowledge** the warning. Any draft/date/time change or
refresh of either schedule list resets this consent. On Publish the app
reruns the existing authoritative local payload validation and recomputes
conflicts; the backend remains responsible for enforcing publication rules.
A duplicate quick tap cannot create two posts.

**Phone acceptance:**
1. Create an event that overlaps a joined activity. On Step 3 confirm its
   name, start time, and **Joined** label are shown. Try Publish without
   acknowledging: it must not send the event.
2. Acknowledge and publish deliberately. Editing the start time or details
   must clear the acknowledgment and require it again if still in conflict.
3. Create an event adjacent to an existing organized event. Both feeds
   must load and the check should report no overlap; publish works normally.
4. Edit an existing organized event without changing its own schedule. It
   must not report itself as a conflict. An unrelated conflicting event
   should still be named.
5. Simulate a failed `/me/activities` or `/me/organized` request: no
   fake success message. Explicit acknowledgment is needed before publish.
6. Confirm capacity/description/location preview, date/time picker, check-in
   setup, calendar, and chat all still work.

**Validation:** run `npm run typecheck` and `npm test` in `mobile/`;
Expo Go acceptance must also be verified on a phone. No new dependencies
or API endpoints are required.

---

### Day Timeline v51.0 — Hour-by-hour ActivityMap itinerary (2026-11-18)

Open **My Events → Calendar**, select a date, and use **Timeline / Cards**
under the day heading. **Timeline** is the default view of the selected
day; **Cards** restores the previous simple agenda list. Both work alongside
the existing **Month / Week** calendar modes and **Today / Next event**
shortcuts.

Timeline shows joined, organized, and saved-only activities in local
chronological order with each event's scheduled time, venue, and an
**Open details** action. Overnight activities remain visible on both days,
clipped to midnight with a continuation note. It also highlights **Free on
ActivityMap** gaps **within the explicit 08:00–22:00 planning window**.
An overlapping booking is counted once when calculating those gaps.
Back-to-back events do not create imaginary free intervals.

**Important accuracy boundary:** these gaps mean **no confirmed joined or
organized ActivityMap events** during the interval. ActivityMap does not
know your lectures, personal appointments, other apps, or whether you're
actually free. Tentative **Saved plans** appear in the timeline but never
block a gap or trigger a confirmed overlap warning. The gap summary is
not a device calendar availability lookup.

**iPhone acceptance:**
1. Open **My Events → Calendar → Timeline** for a day with two separated
   joined/organized activities. Confirm the gaps show correct start/end
   clock times and opening a card still opens Activity Details.
2. Check overlapping confirmed events: both stay visible, but no free
   time is shown inside their combined occupied interval. Adjacent
   events should not produce a false gap.
3. Save an event without joining: it appears as **Saved plan** while the
   same interval still counts as unbooked.
4. Check an overnight event (e.g. 23:00–02:00) on both dates; switch
   **Timeline → Cards** and **Month ↔ Week** without losing the date.
5. Test a day without events, time-zone/calendar boundaries, and
   account switching. Events and gaps must remain account-scoped.

**Validation:** on Windows, in `mobile/`, run `npm test` and
`npm run typecheck` after updating the branch. Live Expo Go acceptance
is separate; GitHub commits alone do not prove runtime success.

**Scope:** no new backend endpoints, system calendar permissions,
notifications, network requests, storage, or scheduling tasks.

---

### My Calendar Week v50.0 — Seven-day planner (2026-11-18)

**My Events → Calendar** now has **Month / Week** view controls. Week mode
shows one compact **Monday–Sunday** row, with **‹ / ›** navigation that keeps
the selected weekday when moving to a different week. This works across month
and year boundaries. Tap any weekday to see that day's usual agenda immediately
below, with the same **Joined**, **Organizing** and **Saved plan** labels and
the same event-details action.

Each week cell shows the day's number of planned activities (9+ for larger
counts); **!** means two or more confirmed joined/organized activities
overlap. A saved-only plan never raises a booked-event conflict. **Today**
and **Next event** shortcuts work in either view and also update the visible
week. The Month grid, Next Up card and organizer booking date/time picker
are unchanged. Dates respect the phone's local calendar days, including
overnight events and daylight-saving transitions.

**iPhone acceptance:** Open **My Events → Calendar → Week**. Tap a weekday
with one joined activity, one organized activity and a saved-only plan.
Verify their labels and action paths. Check that a day with overlapping joined
and organized activities shows **!**, but a saved-only day does not. Go to
the next/previous week and cross the November–December and December–January
boundary. Use **Today** and **Next event**, switch back to **Month**, and
confirm the same selected day is shown. Sign out / switch accounts and
verify no other account's events remain. From `mobile/`, run
`npm test` and `npm run typecheck` on your Windows development machine.

**Scope:** In-app local week navigation only. No background reminders, device
calendar permissions, server writes or new notification services. These
changes were committed through GitHub; device acceptance must still be done
in Expo Go.

---

### Next Up 49.0 — Confirmed events and in-app timing heads-up (2026-11-18)

The personal **My Events → Calendar** now displays a prominent
**NEXT UP · IN-APP REMINDER** card above the month grid. It selects
an upcoming, active and authenticated **Joined** or **Organizing**
activity. It never treats a **Saved plan** as a booked activity.
If an event is already underway, the banner shows **Happening now**
and the approximate time remaining; otherwise it shows **Starts
soon** when the start is within 30 minutes, or a readable count of
minutes, hours or days until its start. The card opens the app's
existing Activity Details on a deliberate tap so the member can
see the actual venue, event status and chat options.

The selection prioritizes ongoing activities before events that
have not started. Among simultaneous ongoing events it shows the
one that ends soonest, and among upcoming ones it shows the earliest
start. Expired, completed, cancelled, malformed, and invalid events
are ignored. If there is no confirmed remaining event, the card
states this clearly and explains that tentative saved plans are
not bookings. The separate v48 **Next event ›** day-jump may still
include saved plans to aid planning.

Timing is calculated locally using the same existing foreground
`discoveryNow` value that updates while the app is open
(approximately every 30 seconds). **This is an in-app cue only**:
there are no operating-system push notifications, scheduled alerts,
new background tasks, calendar permissions or new backend endpoints.
The content is restricted to the user's existing verified
calendar entries.

**iPhone acceptance:** With an upcoming joined activity, open
**My Events → Calendar** and look for NEXT UP, title and countdown.
Tap the card to open the existing Details screen and return. For
an event within 30 minutes verify **Starts soon**, and for an
ongoing event check **Happening now**. An event saved only via
Favorites should not appear in NEXT UP; it can still be visible in
the calendar grid and Next event day-jump. Check the no-bookings
message, Today/Next shortcuts, search/list, chat, calendar picker
and sign-out/account switching. Run the Windows mobile Node tests
and TypeScript check before accepting the release.

### Smart Calendar 48.0 — Today, Next event, day counts and overlap signals (2026-11-18)

The in-app **My Events → Calendar** now makes daily planning faster.
**◷ Today** jumps straight back to the device-local current date;
**Next event ›** jumps to the nearest remaining event or ongoing
activity from the account-owned calendar (including saved plans).
If no future/ongoing event is known, the next-event button is disabled.
Navigation synchronizes both the displayed month and selected agenda,
including after jumping across years. Selected-day entries still open
the existing Activity Details/Join flow.

Dates with a known scheduled item display a **count** instead of a
generic dot (capped as **9+** for legibility on a small iPhone);
a **!** mark means two or more confirmed commitments overlap that day.
The selected-day summary shows separate **Joined**, **Organizing**
and **Saved** counts, with a more detailed overlap notice when
relevant. Saved plans are useful for consideration but **do not**
count as joined activities and never create false confirmed-booking
conflict warnings. Day overlap uses the device's local midnight
boundaries and half-open intervals, so activities ending precisely
as another begins do not conflict. Overnight events are counted on
each day they occupy.

The app reuses the private joined/organized/favorites calendar sources
from v46, adds no server endpoints, queries no native device calendar
and accesses no GPS. Existing list, chat, organizer booking pickers
and Google Calendar export remain unchanged.

**Test on iPhone:** Open My Events → Calendar; advance to another
month, then tap **Today** and check the displayed month and day match.
With an upcoming joined/saved event, tap **Next event** and verify
it selects that event's day. Confirm counts on busy days and zero
events on empty days. With two overlapping joined or organized events,
expect a **!** mark, summary and card hints. An overlapping **Saved
plan** should not cause a confirmed conflict by itself. Verify
**List**, **Open event**, **Join**, **Organize**, **Chat**, **Calendar
date/time selection**, and account switching still work. Run the
full mobile Node and TypeScript checks through the Windows launcher.

### ActivityMap My Calendar v46.0 + Booking Picker v47.0 (2026-11-18)

ActivityMap now has an **in-app My Calendar**. In the existing
**My Events** tab, tap **▦ Calendar** to switch from the list to a
Monday-first month view with event dots, month navigation and a
day-by-day agenda. Events are labeled **Joined**, **Organizing** or
**Saved plan**. Joined memberships come from `/me/activities`,
organizer events from the existing authorized `/me/organized`
endpoint, and saved plans from verified, account-owned Favorites
IDs and the currently available activity feed. Duplicate event
IDs are shown only once, preferring Joined over Organizing over
Saved. Cancelled/invalid event timestamps are not plotted; events
spanning midnight appear on each local calendar day they occupy.
All dates use the phone's timezone.

To add a tentative event to the calendar, open its Activity Details
and tap **▦ Add to My Calendar**; this reuses the existing cloud-synced
Favorites toggle and never performs Join. Saved plans are clearly
marked *Not registered*. Joining an event or publishing one also
adds it to your own calendar automatically. Removing a saved plan
also removes it from Favorites. Existing Google Calendar draft
export remains available as an optional separate action. For
privacy, organizer rows are tagged with the current account and
hidden immediately during account switching; Favorites are only
shown after the current user's private saved IDs have loaded.
No new database schema, native calendar permission or SDK dependency
is required. Saved plans require the activity to be present in
the available discovery feed; these are not offline snapshots.

The organizer **When and where?** wizard now uses prominent tappable
**📅 Date** and **◷ Time** fields for Start and End, as well as
optional check-in open/close fields. Date opens a reusable month
calendar. Time offers two **scroll wheels** (hours 00-23, minutes
00-59, any minute) with snap-to-row selection and a Done button. On new events the start
date selection respects the existing 14-day publication window.
**Prefer typing? Enter date/time manually** remains as an opt-in
fallback for exact timestamps. All choices feed into the original
`resolveLocalTime`, `organizerStepError` and
`validateActivityDraft` rules; PostgreSQL microsecond preservation
for unchanged edits and the -15/+30-minute attendance defaults are
not bypassed.

**iPhone acceptance:**
1. Sign in, open **My Events → Calendar**, change months, select a
   day and open a Joined event. Verify calendar dots and the correct
   local-time agenda. Publish an event and verify it shows as
   Organizing; open another event's Details and **Add to My Calendar**,
   then verify it appears as Saved plan, not Joined.
2. Switch accounts and confirm the other account's private memberships,
   organizer events and saved plans never appear. Remove a saved plan
   and refresh.
3. In **Organize → Create activity → When and where**, tap Starts
   Date, select a day within 14 days; tap Starts Time, select hour and
   a five-minute slot. Set Ends similarly. If attendance is enabled,
   select check-in dates/times and verify restrictions still apply.
   Try the manual fallback, review, publish, and edit an existing
   event without changing its schedule.
4. Run all Node tests, TypeScript and Expo compatibility via the
   Windows launcher before scanning a new QR code.

### Schedule Conflicts 45.0 — overlapping joined activities (2026-11-18)

**My Events → Upcoming / Today** now warns when two or more *joined*
active, unexpired activities overlap in time. A local, account-scoped
interval checker analyzes already-authorized `/me/activities` rows
before applying the v43 title/category/location search. It computes
conflict pairs and the distinct event IDs involved, and shows a
non-alarmist **⚠ Schedule overlap** banner, each affected card's
**⚠ Time overlaps with [event title]** badge and an optional
**Only overlaps / Show all** toggle. The cards keep their existing
details, chat, calendar and directions actions; it never cancels an
event, drops a participation, or modifies server records.

The interval convention is `[start_at, end_at)`, so one event
ending at exactly the moment another begins is **not** counted as a
conflict. Simultaneous, nested, overlapping and multi-event
combinations are detected across midnight and across time zones,
using actual ISO instants. The checker ignores invalid schedules,
cancelled, completed, ended and left memberships, and deduplicates
event IDs defensively. For example, three simultaneous joined
activities yield three conflicting *pairs* and three affected
*events*. Only an Upcoming/Today event with a genuine overlapping
partner is marked. Past never shows conflict indicators or a
conflict filter.

The warning is derived from the **complete Upcoming membership list**,
not the visible search subset, so searching for just one of two
overlapping events does not hide that event's warning. Existing
Upcoming/Today/Past membership counts remain unmodified, while
the conflict-only view filters just the currently displayed tab
and search results. If the current tab has no affected events,
the normal view remains available. There are no new endpoints,
GPS/calendar permissions, storage changes or background processes.

**iPhone acceptance:** Join two active overlapping events and one
that starts exactly as another ends, open **My Events → Upcoming**,
and confirm the two overlapping cards show a warning with each
other's names, but the back-to-back one does not. Tap **Only
overlaps**, verify only conflicting joined events remain, then
**Show all** and ensure the original list returns. Search for
one event: its warning should still refer to the other joined
event even if the other title does not match the search.
Check the Today tab and Past (no conflicts in Past). Test
**Event details**, **Open chat**, **Directions**, **Calendar** and
Refresh as usual. Account switching must not leak another
account's overlap information. Run mobile TypeScript and all Node
tests through the Windows launcher before opening Expo Go.

### My Events Quick Actions 44.0 — Directions and Calendar from joined cards (2026-11-18)

The existing **My Events → Upcoming / Today** membership cards now
offer small, independent **⌖ Directions** and **▣ Calendar** shortcuts
above the existing **Event details / Open chat** buttons.
Both reuse the same verified, existing event helpers from Details:
`directionsUrlForActivity` creates a Google Maps HTTPS destination
from genuine latitude/longitude coordinates, without guessing or
transmitting the user's origin; `calendarDraftUrlForActivity`
constructs an encoded Google Calendar draft with event title, venue,
start and end UTC instants. The calendar form opens only after a
deliberate tap and the user still needs to review and save it.
No native location or calendar permission is requested.

Shortcuts appear only for **ACTIVE, unexpired** activities from
the authenticated `/me/activities` membership list. Directions
requires valid coordinates; when a pin is unavailable, Calendar
can still be offered. Cancelled, completed and past events do not
receive either shortcut. Both URLs are revalidated at tap time in
case the event expires while it is on screen. Errors launching
a Maps or browser app result in a visible error rather than a claim
of success. This makes meeting up easier while preserving
the previous **Joined / Checked in**, event details, direct chat,
20-hour closure, search, Today and Upcoming/Past behaviors.
No backend changes, database migration, SDK dependency or new data
sharing have been introduced.

**iPhone acceptance:** Sign in, join an active event with
valid coordinates, go to **My Events → Upcoming**, and verify
**Directions** opens an external maps destination with no specified
origin. **Calendar** should open a draft with the correct event
title and scheduled time, without silently adding an event.
Verify direct **Open chat** and **Event details** still work.
Check **Today** (including an event already in progress), and
**Past** (no shortcut buttons). Test an activity with no coordinates:
only Calendar should appear if its schedule is valid. Finally,
test search to ensure filtered results still show the correct
shortcuts, and sign-out to ensure private memberships are cleared.

### My Events Search 43.0 — Find your joined activities instantly (2026-11-18)

**My Events → Upcoming / Today / Past** now includes one account-scoped,
local search input for the user's already verified activity membership
rows. Search by **activity title, category or venue**, regardless of case
or accent marks, using multiple words in any order. For example,
`sejong cafe` matches an event named *Café & Code* at Sejong.
Punctuation and extra spaces are ignored; search is limited to 100
characters in the input. Nothing is queried from public Explore,
personal messages, other accounts or a new search API.

The three tab numbers still report the original authenticated
membership totals, while a separate line shows **N of M matching**
within the currently selected tab. Switching tabs preserves the
search, while navigating away and returning resets it; changing
accounts remounts the panel using the authenticated user ID. When
search has no results, the screen explains that the filter matched
nothing and offers **Clear search**, rather than claiming the user
has no joined events. Without a search, Today continues offering
**See upcoming events** and Explore shortcuts exactly as before.
All matching cards retain their real Join/Checked-in status, unread
counts, chat authorization and Event details navigation.

The implementation filters `groupMyEvents(...)` results on-device,
retaining the original order, deduplication, participant-only
access, and 20-hour chat closure rules. There are no new requests,
Supabase changes, GPS permissions, packages or stored query histories.

**iPhone acceptance:** Sign in and open My Events. Search by a term
from the event title, category, then location. Try mixed case,
extra spaces, accented words and two query words in reverse order.
Check that the tab counts do not change while the matching count
and visible cards do. Switch to Today and Past to confirm the same
query only searches events within the selected tab. Enter nonsense,
tap **Clear search**, and confirm the original events return.
Verify direct Chat and Event details for a matching event, and test
account switching to confirm the previous account's search and
memberships do not carry over. Run TypeScript and all mobile tests
before scanning the Expo QR.

### Today Agenda 42.0 — My Events: Upcoming / Today / Past (2026-11-18)

The existing account-owned **My Events** view now includes a third
**Today** tab, showing actual current memberships that overlap the
**device's local calendar day** and have not yet ended. This includes
live events that started yesterday and still run today, as well as
meetings starting later before tomorrow's local midnight. Tomorrow's
events do not appear until their local day; cancelled, completed,
expired, departed, invalid-schedule and missing-membership rows are
excluded. The Today count is a subset of the existing upcoming
memberships, preserving their original date order and event IDs.
The tab does not query public Explore events or assume that an
unregistered user has a place.

The same verified **✓ Joined / ✓ Checked in** participation state,
**Happening now** status, unread messages, and direct **Open chat**
and **Event details** actions remain available inside Today, subject
to their original backend authorization and 20-hour closure rules.
The arrival-not-confirmed hint also appears for eligible Today rows.
The default tab remains Upcoming, while Past and Refresh are unchanged.

If Today is empty but the account has future memberships, **See
upcoming events** switches back to Upcoming without navigating away;
if the account has no future memberships, **Explore activities**
opens discovery. The UI never fabricates an event or a check-in.
Local day boundaries are computed with `setHours(0,0,0,0)`
and `setDate(... + 1)`, so they follow the device's timezone and
daylight-saving rules rather than assuming that a day is always 24h.
No new database schema, device location permission, API endpoint or
dependency is necessary.

**iPhone acceptance:** Sign in and open **My Events → Today**. Check
events scheduled for the current local day, an event currently
in progress, and an event scheduled for tomorrow. Verify that
Today's list shows only account memberships overlapping today,
that the count is correct and that the existing Chat/Details
shortcuts work. With no today events, use **See upcoming events**;
with no future events, use **Explore activities**. Check the
**Upcoming** and **Past** tabs, manual Refresh and chat expiry.
Run TypeScript, mobile Node tests and Expo compatibility checks
before opening the app in Expo Go.

### Map Quick Actions 41.0 — Browse and save without leaving Explore (2026-11-17)

The **Explore → Map** toolbar now has an accessible **Browse ›** button
next to **Show all pins**. Starting from no selected event, Browse
selects the first valid event in the current search/filter/sort order.
Pressing it again advances to the next event with wraparound; the
existing Previous/Next controls and map camera remain the same.
It is disabled for an empty or invalid-coordinate map result set.
No pin or device location tap is required, particularly useful on
small iPhones or when events overlap at the same location.

The selected pin's preview now has two independent actions:
**Details ›** (opens the existing verified Join and chat journey)
and **☆ Save / ★ Saved** (only for authenticated accounts).
Saved status comes only from the existing account-owned Favorites API,
not from a guessed local default; while loading, the button is disabled.
If that load fails, the preview offers **Retry saved** and refreshes
the existing private list; it does not pretend the activity is saved.
The favorite mutation reuses the existing authorized
`POST /me/favorite-activities/{id}/toggle` endpoint, session-epoch
protection, response validation and serial mutation lock.
There is no new endpoint, dependency, device permission, or exposure
of another account's saved activities.

**iPhone acceptance:** Sign in, open Explore → Map and tap **Browse ›**
without selecting any marker. Verify the first result preview appears
and subsequent taps navigate through valid pins, respecting active
category/search/date/Favorites filters. Confirm **Show all pins** clears
the selection. On a preview, select **☆ Save** and verify **★ Saved**
appears only after a confirmed server response. Navigate to Favorites
and ensure the saved activity is present. Remove it from a map preview
and confirm Favorites updates. Sign out/switch account and verify a
prior account's saved badge never appears. Test a network failure to
confirm **Retry saved** appears instead of a permanent loading label.
Ensure Details, group chat, Join/Leave, map navigation, and directions
still operate as before. Run all Node tests, TypeScript and Expo
compatibility checks before scanning the QR.

### Pin Browser 40.0 — Explore map previews with previous/next navigation (2026-11-17)

**Explore → Map** now supports a more useful two-step interaction:
tap an activity pin to select it and open a compact **selected activity
preview above the map**, then tap **Details** to open the same protected
Activity Details screen as before. The selected preview displays real
API-backed title, venue, start time, registration open/closed flag,
and **Pin N of M** for the filtered, valid-coordinate result set.
It does **not** invent a live available-space count or promise a
successful registration. Marker highlighting and smooth camera focus
remain unchanged.

**Previous / Next** appears with two or more valid pins and cycles
through them, wrapping around at either end. This is particularly
useful when activities share the same map coordinates or the iPhone
screen is small. It reuses existing filtered Explore results in their
current sort order; hidden, expired, invalid-location or
filter-excluded events never enter the navigation. If filters remove
the focused event, the existing focus reset clears the preview.
**Show all pins** still fits the current results and clears the
selected activity. List card **Show on map** focuses exactly the same
new preview and preserves scroll-to-map behavior.

No device location access, background GPS, new backend request,
new database change, native Expo package, private field or user
tracking was added. The original server-controlled Join, chat,
Favorites and directions workflows remain in Activity Details.
The event pin no longer opens Details *immediately*; the explicit
**Details** action on the selected preview does.

**iPhone acceptance:** Open Explore → Map with several upcoming
events. Tap a pin and verify a preview appears above the map; tap
**Next** and **Previous** and verify the title, displayed count,
highlight and map center change. Use **Details** to see the normal
Join workflow, then Back. Toggle List and use **Show on map** on a
card, confirming it highlights the corresponding event; use
**Show all pins** to reset the selection. Filter by category, time,
search or Favorites to verify excluded activities cannot be browsed.
Try a test event without valid coordinates: it must not appear as a
pin. Full Node, TypeScript and Expo dependency checks must pass
before phone validation.

### Joining Journey 39.0 — Understand and confirm registration before opening chat (2026-11-17)

The **Explore → Activity details** screen now explains each step of
registration, without introducing new server routes or pretending
that an open sign-up guarantees places. For a guest, it says that
sign-in is needed. While membership is being verified, it shows a
loading state instead of guessing the user's participation. For the
organizer, it shows a management hint. When registration is enabled
and the real event deadline has not passed, the view explains a clear
**Review details → Join (server check) → Open group chat** sequence.
For closed, completed, cancelled or expired events, it states that
joining is unavailable, while preserving the original disabled Join
button and authoritative API rules.

A **verified existing member** sees the clear **You’re on the
attendee list** status, independent of whether the organizer has
closed new registrations. When chat access has been confirmed by
the already-existing authenticated `chat-access` API, the **Open
group chat** button appears *before* any Leave action, keeping the
social next step prominent. If access is not yet available, the UI
says that it is being checked rather than claiming that joining
has created a conversation. The arrival status is still based only
on the actual attendance fields.

The original authenticated `POST/DELETE /activities/{id}/join`,
membership polling and message permissions remain untouched.
A user now needs a deliberate second confirmation to **Leave activity**
with the native **Stay joined / Leave activity** dialog. The dialog's
activity ID is captured when it opens, and the host ignores an
outdated confirmation if the user has switched to another event.
Canceling never calls the server. The Join button itself still uses
the existing server-authorized request; it does not silently
create friendships, RSVP other accounts or promise a seat.

**iPhone acceptance:** Open an active discoverable activity. Confirm
the summary shows the actual schedule, location and registration
state, then read the joining steps. Join with a test account; wait
for the server-confirmed participation and tap **Open group chat**.
Try **Leave activity**, dismiss with **Stay joined**, and confirm the
membership remains unchanged. Reopen Leave and confirm intentionally;
the membership should end according to server rules. Open a
cancelled/closed/expired activity and confirm Join is disabled; a
currently joined user should still see their accurate participation.
Check that the attendee arrival state, Save, Invite friends, Calendar
and Directions buttons remain functional. Run the full mobile tests,
TypeScript validation and Expo compatibility check.

### Social Requests 38.0 — Pending friend requests visible from Profile tab (2026-11-17)

The bottom **Profile** tab now shows a small **incoming-request badge**
when the signed-in account has pending incoming friend requests. This
badge is calculated from the current user's existing authenticated
`GET /me/friends` response; the app holds **only the count**, not
friend names/contact information, in the global tab state. Missing or
invalid API results and network errors yield an **unknown** count
with **no badge**, never a fabricated zero. Duplicate user IDs
cannot inflate the count. Badges above 99 are displayed as **99+**.
Group and private chat unread counters remain independent.

The count is fetched when a user session is verified and the app is
foregrounded, then refreshed at most once every **60 seconds** while
foregrounded, with a guard against overlapping fetches and a
session-epoch check to ignore late responses for a signed-out or
switched account. Closing the app background stops this timer.
No push notifications, background service or new native permissions
are requested. After accepting, declining or otherwise changing a
friend relationship or block, the same authorized endpoint is
refreshed promptly. Only the server may approve/reject friend
requests or reveal the resulting relationship.

The Profile screen has a clear **Review incoming friend requests**
shortcut when the count is positive. It selects **Requests** inside
the existing Friends & requests view and scrolls toward it.
The existing Friends & requests panel is placed directly after
the account hero and before the activity, bio, photo and settings
sections, keeping accepted friends, direct messages and blocked users
just as accessible. Profile starts with **Requests** selected when
the authenticated count is already available. The shortcut does not
automatically accept any request or search for new people.

**iPhone acceptance:** Sign in as test account A with a pending
request. From another tab check the real Profile count; open Profile,
then Review incoming friend requests and confirm the Requests filter.
Accept/decline only a deliberate test request; verify the badge
updates after server response, without affecting Chats badges.
Check Profile with no pending requests and with airplane mode to
ensure no fabricated request count appears. Switch to a different
test account and confirm no badge from account A appears. Check
Friends, All, Blocked users, private messages, sign out and profile
privacy controls. Run complete mobile TypeScript, Node and Expo
dependency checks before viewing the QR.

### Social Connections 37.0 — Friend search, requests and safer profile navigation (2026-11-17)

**Profile → Friends & requests** now appears **above About me, profile
photo settings and account settings**, after the Your activities
shortcuts. You no longer need to scroll through biography and photo
privacy controls to manage incoming requests. This rearranges existing
private controls; it does not alter photo/bio sharing defaults or
remove any avatar, sign-out, security or profile-edit actions.

The social area now includes real counts for **Friends / Incoming /
Sent**, displayed only after the authenticated
`GET /me/friends` request succeeds. Three local tabs **All**,
**Requests** and **Friends** keep the pending requests easy to find;
the Requests tab shows the number of **incoming** requests (not an
invented notification count). A local **Search friends and requests by
name** input filters already-authorized friend/request rows, is case-
and accent-insensitive, and never queries or enumerates other people.
Empty search results say **No matching connections**, distinct from
the empty incoming/outgoing lists. Clearing search restores all rows
within the selected tab.

**Blocked users** is now independently collapsible and closed by
default to keep sensitive contact controls out of the main feed.
It remains available, with the existing **Unblock** button, on explicit
tap. Blocked people are not mixed into friend search. Unlike the old
UI, failed friend or block lookups say **unavailable** rather than
silently presenting zero counts; refreshing is supported. The
async-generation guard continues to prevent stale server responses
from another account replacing the current list.

Friend requests still require explicit approval. Removing a friend
or blocking someone keeps the existing native confirmation dialogs,
and the same authenticated API endpoints and RLS controls remain
authoritative. No new backend routes, database changes, Expo native
packages, permissions or public global user directory were added.

**iPhone acceptance:** Open Profile, check that Friends & requests
appears before About me and photo settings. Validate the actual
friends/incoming/sent counts against a test account. Try All,
Requests and Friends, then search a known name with different letter
case and clear the search. Confirm normal direct messaging, Accept,
Decline, Cancel request, Remove friend and Block still work with
their existing rules (use test accounts). Expand Blocked users and
confirm Unblock remains available. Switch accounts, refresh and
verify the old user's contacts are never shown. Run the complete
mobile Node and TypeScript checks before release acceptance.

### Organizer Hub 36.0 — One-screen organizer overview and direct chat (2026-11-17)

The **Organize** tab now includes an **Organizer Hub** above
**My organized events**, so organizers can quickly understand what's
happening without scrolling a long event list. The overview shows
**Happening now**, **Upcoming** and **Past / closed** totals calculated
*locally* from the signed-in organizer's existing
`GET /me/organized` response; it does **not** represent event
attendance or all events on ActivityMap. Invalid or reversed schedules
are omitted rather than making false claims, and a loading state avoids
showing zero counts before server data arrives. Switching sessions
clears the previous account's list before loading new results.

The hub highlights a running event first or the nearest upcoming
event if none is currently running, with the actual event title,
place and local start time. **Manage event** opens the existing
protected management/arrival interface and scrolls to its top.
**Chat** uses the exact same existing group chat flow as the regular
Organizer list. Within each eligible organized-event card, **Messages**
now remains visible even when there are **zero unread messages**.
Unread counts still appear only when backed by the authenticated
notification metadata. In an open **Manage** screen, organizers can
also tap **Open group chat** without returning to the event list.

All three chat shortcuts respect the known chat lifespan:
**20 hours after the scheduled end**, exclusive at its boundary.
This is only a display hint; the existing server-side
`chat-access` API remains authoritative and can deny access
independently. No new chat thread, role, backend endpoint, native
permission, database migration or activity registration is created.
The hub works even when attendance statistics are unavailable because
it uses organizer events, *not* guessed participant data.

**iPhone acceptance:** In Organize, check that event counts match
the user's actual organized activities, that an ongoing event takes
priority over a future one, and that Manage from the highlighted card
opens the existing management panel. Open Chat from the hub or
**Messages** on an event with *zero unread*; verify the existing group
chat opens and Back returns to Organize. Open Manage and use
**Open group chat**. For an event ended more than 20 hours ago,
the chat shortcut must be absent. Verify event search/filter, edit,
attendance, RFID and Quick Check-in still work. Run mobile tests,
TypeScript validation and the Expo compatibility checker before QR.

### Organizer Quick Check-in 35.0 — Safe arrival confirmation on iPhone (2026-11-17)

In **Organize → My organized events → Manage**, organizers now see a
compact **Arrival check-in** progress section *only while the event is
within its actual configured arrival window*. It shows
**Checked in / (Checked in + Awaiting)** and a progress bar based solely
on authorized attendance records, never a predicted or fabricated
physical attendance count. A large **Review waiting arrivals · N**
shortcut expands the participant roster, selects **Awaiting**, resets
search and displays the people who still need to be confirmed.
Participants who left the event are excluded from this progress.

During the verified check-in window, an eligible waiting participant
has a distinct **Awaiting** chip and a 46-point **✓ Confirm present**
button. The organizer must explicitly tap the button and then confirm
the named participant's physical presence in a second, native dialog.
**Not yet** cancels without modifying the attendance record. Both
initial tap and final confirmation recheck status, the -15/+30-minute
interval and configured limits, whether the participant already
checked in/left, and the server-supplied participant UUID. The
existing protected `POST /activities/{id}/attendance/{userId}`
remains the *only* check-in write, and the backend still enforces
authorization and timing.

A pending confirmation cannot cause repeated dialogs or duplicate
concurrent writes. Closing or switching Manage invalidates old
confirmation prompts, so an old dialog cannot accidentally check in
the wrong event or reopen its management panel. After a confirmed
server write, a small local success message appears and the protected
attendance roster is refreshed: the person disappears from Awaiting
and appears under Checked in. A failed request does not show success.
All existing role, RFID, status, event action, paging and member-name
rules remain unchanged. No new native dependencies, permissions,
database schema or backend APIs.

**iPhone acceptance:** Create a demo event with attendance enabled and
a valid current check-in window. Open Manage; verify the progress
summary and waiting count are real. Tap **Review waiting arrivals**;
tap **✓ Confirm present** on an actual present test participant,
then **Not yet**, checking the count remains unchanged. Confirm for
that test participant and verify the response, success message,
updated counts and Checked in tab. Confirm cannot be tapped again for
that participant; it must not appear on departed or already checked-in
people. Try outside the configured window and after closing/switching
events; no check-in should be possible. Run the mobile TypeScript
and Node test suites before release acceptance.

### Organizer Names 34.0 — Verified participant names in Manage (2026-11-17)

**Organize → My organized events → Manage → Participants** can now show
readable names from the existing **authenticated chat-member directory**
instead of displaying only the first 8 characters of user IDs. On
opening Manage, the app requests the existing private attendance list
and `GET /activities/{id}/members` in parallel using the same signed-in
user token. No new backend API, database schema, contact lookup or
profile enumeration is introduced. The database uses
`private.chat_readable` authorization, and the member API returns only
`user_id`, `display_name` and `role` with no-store headers.

A name is shown **only if** the directory entry is an authorized
**Participant** whose valid user ID is also present as a **currently
active** row in that event's authenticated attendance list. Names are
trimmed, bounded to 80 Unicode characters and rejected if malformed;
the display keeps an abbreviated participant ID under a verified name
to disambiguate people with the same name. For departed users, expired
group-chat access (20 hours after event end), missing names, member
directory failure or records beyond the directory's first 100 people,
the UI **falls back to the participant ID** without exposing private
profile data. Member-directory failure does not prevent attendance,
check-in, refresh, RFID or event actions from working.

The same local search input now accepts **a name or participant ID**,
is case-insensitive and accent-insensitive for names, and still applies
the existing Active/Awaiting/Checked in/Left/All filter **first**.
Showing 12 at a time, the Awaiting default during check-in, search
reset on event switching and the strict server-side manual check-in
authorization continue to work. The directory and name map are
cleared whenever another event is selected or Manage closes, and
stale requests cannot overwrite a newly selected event.

**iPhone acceptance:** Open Organize and Manage an active event where
the signed-in organizer has access to its group chat. Participant
names should appear when the server returned them, with shortened IDs
underneath. Search for a known participant name, then search by ID.
Switch to Checked in and then Awaiting, confirming the correct people
remain visible. Check an expired chat or a departed participant to
confirm the UI falls back to an ID. Close Manage or switch events and
ensure no previous participant names appear. Run the complete Node
and TypeScript test suite and check Expo Go on iPhone.

### Organizer Roster 33.0 — Find waiting participants faster (2026-11-17)

**Organize → My organized events → Manage → View participants** now
supports a private search of the organizer's existing, authenticated
attendance roster. Enter the first **8 characters of the participant ID**
shown on screen, or paste a longer ID prefix (up to 36 characters).
Search is case-insensitive and is applied *after* the existing
Active/Awaiting/Checked in/Left/All filters. The server only returns
IDs and attendance metadata, so this feature does **not** show or
invent names, search profiles, use contacts, or make new requests.

To keep the organizer screen usable for larger events, the expanded
roster initially displays **12 matching participants**. **Show more
participants** reveals the next 12, with a real match count shown.
Changing the search or attendance filter resets that page size.
A search with no results explicitly says **No matching participant
IDs**; an empty Awaiting view says **No one waiting for check-in**.
The four attendance totals stay visible while the roster is collapsed,
and backend registration/check-in values are never modified by filters.

At the beginning of an eligible check-in window, opening **Manage**
automatically expands the roster and selects **Awaiting**. This makes
**Manually confirm arrival** immediately available on eligible pending
participants. Once the backend confirms an arrival, the existing
authorized refresh updates the roster: the person is no longer in
Awaiting but remains in Checked in. Outside the verified -15/+30 minute
check-in interval, Manage retains the former default **Active** view
and the roster stays collapsed. Refreshing the same event preserves
search/filter choices; switching to another event or closing Manage
resets ID search and page size so no prior event's roster carries over.

This is mobile-only and uses the existing protected attendance endpoint.
No new backend endpoint, network/identity lookup, permission, native
dependency, schema migration or security policy change is needed.
The Windows launcher verifies **Organizer Roster v33.0** before
displaying its Expo QR.

**iPhone acceptance:** Create an event with test participants, open
Manage and expand Participants. Verify ID-prefix search, clear search,
All/Active/Awaiting/Checked in/Left and the count. If 13+ attendees
are available, confirm Show more reveals another 12. During the
configured check-in interval, close and reopen Manage: Awaiting should
be preselected and the roster expanded. Confirm arrival only for a real
present test participant, then check the person moves to Checked in.
Switch events and verify the old query and roster do not persist.
Run the TypeScript and full Node suite before release acceptance.

### Compact Manage 32.0 — Faster event management with safe disclosure (2026-11-17)

**Organize → My organized events → Manage** now opens the familiar
management panel above the event list (v29 navigation), but its default
content is concise on small iPhones. The header contains the selected
event title, **✕ Close**, current server status, location and local start
time. The four authoritative attendance counts (Active / Awaiting /
Checked in / Left) remain visible without expanding any section.

Below the counts, **View participants** expands the roster, filters and
manual arrival confirmation controls. The roster is folded by default
unless the selected event's genuine check-in interval is active, in which
case it opens automatically as **Review arrivals**. This uses the same
valid configured check-in timestamps, event status, event end and the
-15/+30-minute policy as the manual arrival action. A participant
can be checked in only while the existing authorized backend allows
it; a disclosure does not grant permission.

**RFID stations** is independently collapsible and only appears if
attendance was enabled for the event. **Event actions** is collapsed by
default, so **Complete** and **Cancel** do not occupy space or invite
accidental taps; opening the section still requires the existing alert
confirmation before issuing any server-side state transition.
**↻ Refresh attendance / stations** is always available, and a
failed fetch is never mistaken for zero participants or zero devices.
Section choices are local to the selected event; switching or closing
an event resets disclosures so one event's roster cannot leak into
another. Refreshing the same event preserves the organizer's choices.

No backend endpoint, dependency, Expo permission, storage rule or
database migration changed. The Windows launcher verifies **Compact
Manage v32.0** before showing the Expo QR code.

**iPhone acceptance:** In Organize, open Manage for a future event:
the header and attendance counts should fit near the top, while the
roster, RFID and lifecycle controls are folded. Tap **View participants**
to access the existing filters and check-in. If check-in is currently
allowed, reopen the event and ensure the roster opens automatically.
Verify **Event actions** reveals Complete/Cancel with their existing
confirmation dialogues; tap Back/Keep activity to avoid actual writes.
Toggle RFID on attendance-enabled events. Refresh, close and switch
events, checking that selections reset and no old participants appear.
Run the Node and TypeScript suite before considering this release ready.

### Organizer Cards 31.0 — Compact consistent event cards (2026-11-17)

The **Organize → My organized events** results now use compact card
layouts instead of platform-default mixed button rows. Each card shows
the title (at most two lines), a concise **Upcoming**, **Happening now**,
**Ended**, **Completed**, **Cancelled** or **Date unavailable** status,
plus one-line location and event start time. This status is derived
from the event's existing server status and schedule; an ACTIVE event
that ended is **not** falsely described as upcoming.

**Manage** is the primary, prominent action, with smaller consistent
**Edit** and **Messages · N new** secondary actions. The last appears
only when the existing authorized unread counter is positive and the
messages action is available; it never invents unread messages.
Controls are accessible native Pressables with minimum 43-point tap
heights and explicit per-event labels, plus disabled styling during
existing organizer operations. Manage still scrolls to the top via
Organizer Navigation v29.0; Edit and Messages keep their existing
navigation and authorization behavior.

The v30.0 event search, status filters and Show more pagination are
unchanged, as are the create/edit wizard, the v28.0 authorized roster,
arrival confirmation, RFID station management and lifecycle actions.
This change makes no network requests, app permissions, dependencies,
database migrations or backend schema changes. The demo launcher
checks **Organizer Cards v31.0** before starting Expo.

**iPhone acceptance:** Open Organize → My organized events. Confirm
event titles do not overflow, status labels reflect the real
schedule and Completed/Cancelled event states, and tapping Manage,
Edit and Messages still opens the expected feature. Check that
unread labels disappear after messages are read. Filter the list,
open Manage for a lower event and verify it appears at the top.
Verify a busy organizer action disables other buttons. Run the
Windows TypeScript and Node tests before release acceptance.

### Organizer List 30.0 — Search, status filters and paging (2026-11-17)

The **Organize → My organized events** list now includes a compact text
search for the organizer's own event **title, category or location**.
Search matches words case-insensitively across fields, with accent and
punctuation folding (for example `CAFE sejong` finds a `Café` at
`Sejong-University`). Input is bounded to 120 characters. The same
authorized `/me/organized` response is used; no new backend route or
exposure of another organizer's data is introduced.

Three filter chips control the list: **All** (default), **Active**, and
**Past / cancelled**. Active includes in-progress or future events whose
server status is ACTIVE and whose end time has not passed. Past / cancelled
includes completed, cancelled, expired and malformed-time records.
All shows active events first in soonest-start order, then history with
most recently ended first; ties use stable event IDs. Incoming server
arrays are not mutated.

To avoid a very long Organize screen, only **20 matching events** are
rendered initially. **Show more events** reveals 20 more per tap, and
the number shown is clearly stated. Search or filter changes reset that
page size. If no events match the query, a **Clear filters** control
restores the list. A new successful publish or data refresh retains
the current search and filter so the organizer stays oriented.

**Manage** still opens at the top of Organize after tapping the selected
event, regardless of which list filters were applied; filtering never
clears the selected event, running editor draft, attendance counts or
chat access. The existing event Edit, Manage and View messages controls
are preserved. The client-only list helper makes no backend writes,
adds no permissions or native dependencies and needs no migration.
The Windows launcher validates **Organizer List v30.0**.

**iPhone acceptance:** In Organize, create several different events.
Search for an event title and then its venue; verify the list narrows
and that Manage still scrolls to the top. Test All/Active/Past /
cancelled for active, completed, cancelled and expired examples.
Clear the search to show them again. With more than 20 organized events,
verify the count and Show more events behavior, then change a filter
and check that paging resets. Verify Edit, Manage, View messages and
check-in actions are unaffected. Run the full Node and TypeScript suite.

### Organizer Navigation 29.0 — Manage opens at the top (2026-11-17)

**Organize → My organized events → Manage** no longer appends the management
details beneath the entire list of events. The selected event's **Manage**
panel is now rendered near the **top of the Organize tab**, immediately after
the Create and Refresh controls, above the activity editor and organized
events list. Opening Manage also asks the existing parent ScrollView to
**scroll to the top**, so organizers with many events never need to scroll
to the bottom to find their selected activity.

The panel displays the event title and a **✕ Close** action in the header
instead of hiding Close management at the bottom of a potentially long
attendance list. Closing clears the selected event's attendance/stations,
restores the default roster view, and invalidates any outstanding attendance
request so a late response cannot reopen old participant details.

The existing authorized participant management, attendance counts,
check-in window validation, RFID station assignment, Complete, Cancel and
Edit activity functionality are unchanged. Opening and closing Manage is a
local UI navigation change and does not write to the server, add permissions
or install dependencies. The Windows launcher checks **Organizer Navigation
v29.0** before displaying the Expo QR.

**iPhone acceptance:** Create or open several organized events, scroll to
one far down the list and tap **Manage**. The phone should move to the top,
with **Manage: [selected event]** visible below the Organize header. Check
that Refresh attendance, participant filtering, manual check-in, RFID and
Complete/Cancel controls remain accessible. Tap **✕ Close** near the title:
the panel should disappear and the organized events list should remain.
Open a different event and verify its data replaces the old event rather
than mixing attendees. Also check Create/Edit still opens the wizard.
Run TypeScript and full mobile tests before release acceptance.

### Organizer Dashboard 28.0 — Attendance overview and roster filters (2026-11-17)

In **Organize → My organized events → Manage**, the existing authorized
attendance roster now has an at-a-glance summary: **Active**, **Awaiting**,
**Checked in** and **Left**. Active means the participant has not left.
Awaiting and Checked in partition the current participants by the
server-returned attendance status. Someone who checked in and then left
is counted in **Left**, not as currently checked in. These are
registration counts, **not promises of available event capacity**.

Below the summary, compact filters choose **Active** (default),
**Awaiting**, **Checked in**, **Left** or **All**. Only the list changes:
backend membership, check-in authorization and existing event-state
rules do not change. A different managed activity starts on Active;
refreshing the same event keeps the chosen view. The existing
**Manually confirm arrival** action appears on eligible current
participants only while the original event check-in window allows it.

The roster is displayed only after the existing authenticated
`GET /activities/:id/attendance` response succeeds. Network or
permission failure shows **Attendance unavailable** and a retry action,
rather than falsely reporting zero participants. The RFID station
panel likewise distinguishes a failed station query from a successfully
empty list. The stale-request guard continues to prevent one event's
attendance from appearing after a switch to another event. Only the
existing truncated participant identifiers are shown; no new names,
phone numbers, contacts, or private profile data are requested.

This is **mobile-only**. There is no new Expo dependency, permission,
backend endpoint, database migration or role change. The Windows
launcher checks **Organizer Dashboard v28.0** before showing its QR.

**iPhone acceptance:** In Organize, create an event and have a test
participant join. Open Manage; verify Active = 1, Awaiting = 1,
Checked in = 0. During a valid check-in window, use Manually confirm
arrival; verify Active = 1, Awaiting = 0, Checked in = 1 after refresh.
After the participant leaves, verify Left = 1 and Active = 0. Try
all five roster filters and switch between two organized events;
ensure no participant rows leak into the other activity. Test a
disconnected API: it must show Attendance unavailable, not a zero
attendance summary. Run the Windows TypeScript and Node suite.

### Activity Calendar 27.0 — One-tap Google Calendar draft (2026-11-17)

In **Activity Details → When**, a compact **▦ Add to Google Calendar**
button appears for an ACTIVE event with a valid start/end interval and
a future end time. Tapping opens an external Google Calendar **draft**,
pre-filled with the event's title, exact UTC start/end instants (which
Google Calendar displays in the account's local timezone), and optional
place name. It **does not create or save an event automatically**. The
user must review the draft and explicitly save it in Google Calendar.

The calendar link is built strictly from the activity fields already in
the authorized Details screen. Control characters are removed and title/
location are length-limited and URL-encoded, with no authentication tokens,
organizer IDs, chat messages, participants, attendance or private profile
data included. Note that the event title/time/place **are sent to Google
Calendar only after the user taps**. This action has no native Calendar
permission, no calendar API authorization, no new dependency and no backend
write; it may require a signed-in Google account and connectivity.

Invalid, reversed, cancelled, completed or fully past events do not offer
the action; a stale event is revalidated on tap. External app/browser
opening failures display an alert. The existing Details Join/Leave,
Favorites, Invite, Get directions, Where map and chat actions are unchanged.

**iPhone acceptance:** Open a future event via Explore or My Events.
Under **When** tap **Add to Google Calendar**. Confirm Google Calendar
shows the right title, dates, time and place, and only creates a calendar
entry **after** you press Google's Save button. Close the browser without
saving and verify no calendar event was created. Return to ActivityMap,
check Directions, Invite and Chat. Check cancelled and fully past events
never show the Calendar action. The Windows launcher checks **Calendar
v27.0** before showing the Expo QR code.

### Activity Directions 26.0 — One-tap route to the event (2026-11-17)

The **Where** section of Activity Details has a new **↗ Get directions**
button under the existing event map pin. It opens the universal Google Maps
Directions HTTPS destination page using only the event's validated latitude
and longitude. The external Maps app or browser chooses the route, the
origin, travel mode and navigation permissions after the user opens it.
This app **does not request phone geolocation, calculate a travel time,
claim route availability, or pass the user's GPS position**.

The button is available for valid event coordinates only. It is hidden
along with the map when latitude/longitude are absent, NaN, infinite,
or out of the legal ranges. The destination URL contains coordinates
only—never event title, participant names, organizer IDs, saved
credentials or private location text. Navigation requires a deliberate
button tap; errors from opening an external app display a retryable alert.

This is a **mobile-only** change with no database migration, backend
deployment, extra native dependency or Expo permission. The familiar
Join/Leave, Save, Invite friends, Open group chat and Back actions remain
unchanged. The Windows launcher now validates **Directions v26.0**
before showing the Expo QR code.

**iPhone acceptance:** Open any event from Explore, My Events or Organize;
open Activity Details and scroll to **Where**. Tap **Get directions**.
A real maps service should open with the event destination. Return to
ActivityMap and confirm Details, Join/Leave and Chat still work. Test
an event far from Sejong to ensure the destination uses event coordinates
rather than the original campus map center. For an invalid-coordinate
event, no route button should appear. Run the launcher TypeScript and
complete unit suite before acceptance.

### Explore Compact Filters 25.0 — Phone-friendly folded panel (2026-11-17)

The three rows of Explore date, registration and sorting controls now
start **collapsed** inside a single compact **Filters & sort** row.
Search and category chips remain immediately visible. The folded row
always shows the actual selected settings (for example,
`Today · Registration open · A–Z`) and the number of active non-default
options; with defaults it reads `Any time · Best match`.

Tap **Filters & sort** to expand the same v24.0 time, registration and
sort controls. Tap again to collapse without losing the selections.
A **Reset** action appears beside the header when any advanced option is
active, allowing one-tap return to the defaults while the panel is
collapsed. Reset and the existing **Clear filters**, **All activities** and
**Favorites** transitions close the panel to preserve the compact layout.
The header announces the selected settings through an accessible label
and exposes its expanded state to screen readers.

Only layout/visibility state changed. All active filters are still applied
to the exact same discoverable Explore results, which drive Quick
Matches, List, Map, map-fit and event details. Collapsing the options
does not turn them off, and the Reset beside the header changes only
time, registration and sort—not category or search. The full Clear
filters button resets all Explore filters as before.

This is a mobile-only UI improvement; no new native packages,
permissions, database migrations, account preferences or backend
deployments. The Windows launcher validates **Compact Filters v25.0**
before showing the Expo QR code.

**iPhone acceptance:** In Explore, ensure Search and category controls
are visible and that date, registration and sort options are folded.
Tap Filters & sort, choose Today + Registration open only + A–Z, then
collapse. The header should show all three selections, the results and
Map pins should stay filtered, and the badge should show 3 active.
Tap Reset in the collapsed header; all three should return to defaults.
Repeat with Favorites, and verify original Details, Show on map, Map
pins, messages and joining still work. Run the complete mobile launcher
typecheck and tests.

### Explore Filters 24.0 — Open sign-ups and sorting (2026-11-17)

Explore now offers a **Registration open only** switch and three sort modes:
**Best match**, **Soonest**, and **A–Z**. These operate entirely on events
already returned by the original authorized discovery endpoint. They apply
equally to the List, Map pins, Show all pins camera, map preview cards,
count, and Search v20.0 Quick Matches, while maintaining the category,
query, date, and optional Favorites-only filters.

The registration filter is deliberately truthful: it selects only events
marked `registration_open === true` by the existing server and whose
status is ACTIVE and end time is still in the future. It **does not**
guarantee available seats, and the UI explicitly explains that capacity
may still be exhausted. Registration permission and capacity are enforced
by the backend when joining, as before. No new data or private
participants are fetched.

**Best match** is the default and retains the original Search v20.0
relevance ranking; without a search phrase, chronological order is kept.
**Soonest** sorts by start time even when a search query exists.
**A–Z** sorts by normalized title (case and accent insensitive), breaking
ties by event start time and stable identifier. The incoming activity
array is never mutated. Returning to All activities or Favorites resets
the new controls, as does **Clear filters**; paging restarts from 20
after a control changes.

This is **mobile-only**. There is no extra Expo package, GPS or contacts
permission, database migration, Supabase or FastAPI deployment. The
Windows launcher verifies **Filters v24.0** before starting Metro.

**iPhone acceptance:** Explore → List → enable Registration open only;
confirm a closed-registration activity disappears and the remaining
activities still open Details. Switch between Best match, Soonest, A–Z.
Search for a keyword, repeat sorting and check Quick Matches. Switch
to Map and Show all pins to verify that excluded events are not plotted.
Test the toggle under ⭐ Favorites and Today/Next 7 days. Tap Clear
filters to return to the normal list; confirm chat, Join/Leave and
Show on map still work. Run the launcher TypeScript and unit tests.

### Explore Cards 23.0 — Honest schedule badges (2026-11-17)

The **Explore List** cards and the three **Map preview** cards now show a
short schedule badge beside the activity category. It uses real start/end
instants and the iPhone's local calendar: **Happening now** after an event
starts, **Starting soon** within the next 60 minutes, **Today** for later
events today, **Tomorrow** for the next local calendar day, and
**Upcoming** thereafter. Invalid or reversed dates yield **Time unavailable**,
while elapsed events yield **Ended**. The same background-safe
`discoveryNow` foreground clock already used by Explore updates card
badges every 30 seconds while the app is active.

The badge describes **timing only**, never registration, availability,
number of participants or spaces remaining. The separate truthful
`registration_open` label still says Open to join or Registration closed,
and the capacity field still states the configured limit, not fake
remaining seats. The date/time string remains visible and formatted
locally, and the existing location, category, summary and accessibility
labels stay available.

Cards continue to open the original authenticated Activity Details.
The independent **Show on map** action still works only for valid map
coordinates. Favorites, server-side event visibility, filters, group
chat, invitations and joining are unchanged. This is a **mobile-only**
presentation update: no added Expo dependency, location permission,
database migration or backend deployment.

**iPhone acceptance:** Check an activity starting today and one tomorrow
under Explore → List; compare the badge against the displayed device-local
date/time. Make a short demo activity to inspect **Starting soon**, then
**Happening now** (it must not imply registration is still open).
Check a registration-closed event, capacity display, Map preview cards,
Details and Show on map. Recheck older activities stay hidden from Explore.
The Windows launcher verifies **Cards v23.0** before showing the QR code.
Run the mobile TypeScript and Node test suite before accepting the release.

### Explore Map 22.0 — Show all visible pins (2026-11-17)

Explore Map has a new **⊞ Show all pins** action above the map. It uses
the **current** searched, category-filtered, date-filtered and optional
Favorites-only activities returned by the authenticated discovery flow.
The counter beside the button tells you how many of those activities have
valid locations, not how many activities are in the entire database.

Tap **Show all pins** to clear a previously selected v21.0 pin and:
- focus a single visible location with a comfortable zoom, or
- zoom/pan to fit all visible positions with padding when there are multiple.
Multiple events at exactly the same coordinates use the single-location
behavior, avoiding a zero-area bounding box.

Invalid, non-finite, or out-of-range coordinates are ignored. If there are
no valid pins, the action is disabled. The button is also disabled until
the native map reports readiness, so a fast tap cannot race initialization.
Search, favorites, date, category and organizer visibility rules remain
unchanged. The original **List → Show on map → Details** navigation and
direct marker taps still work.

This is a mobile-only change using the existing react-native-maps
implementation. There is **no GPS request**, no phone location permission,
no new Expo dependency, no database migration, and no backend deployment.
The Windows launcher checks the new **Map v22.0** marker before displaying
its QR code.

**iPhone acceptance:** Open Explore → Map, press Show all pins for
events in two distinct places and confirm both are visible. Use List →
Show on map to focus one pin, then Show all pins to reset the highlight and
show the other pins again. Try Favorites-only, searching, Today and
Next 7 days. With only one pin, confirm zoom to that location. With no
pins, confirm the action is disabled. Check My Events, Chat and Explore
details still work, and run full mobile typecheck/unit tests.

### Explore Map 21.0 — From list to exact pin (2026-11-17)

Use **Explore → List** and find an activity (the Search v20.0 keywords,
Favorites-only tab, category and time filters all remain available).
Every card with a valid map location now has a separate **⌖ Show on map**
action. Tap it to switch to Map, scroll the main view to the map, center
on the selected event's coordinates, and highlight its pin in blue.
A banner under the map identifies the chosen activity and provides a
**Details ›** shortcut to its existing Join/Leave, Save, Invite and chat
actions. Tapping the map pin still opens Activity Details directly.

The app never requests the phone's GPS or location permission for this
feature. Coordinates come only from the event supplied by the existing
authorized Explore API. Invalid, NaN, infinite or out-of-range latitude
and longitude are excluded from markers and from list-to-map navigation.
Map focus may only resolve to an event currently present in the filtered
result list; if that event disappears from results (expired, cancelled,
hidden or excluded by filters), the focus is cleared. When there is no
selection the map uses the established campus-region fallback.

This change is **mobile-only**. No database migration, backend deployment,
new deep link or operating-system permission is needed. The list card
uses separate touch targets for Details and Show on map, to avoid nested
touch handling. Existing Map/List browsing and native map provider
restrictions remain unchanged. It has not yet been accepted on a real
phone; the Windows launcher now checks **Map v21.0** before opening Expo.

**iPhone acceptance:** Explore → List → Show on map on an event with a
real pin. Verify the map centers the correct location, the pin is blue,
Details opens that event, and the Back action returns to Explore. Repeat
with a Favorites-only event, another category, and a different event.
Use Map/List toggles, check that other pins still open their own details,
and confirm search, chat, favorites and joining still work. Old or
invalid-coordinate events must never show a misleading map action.

### Explore Search 20.0 — Quick Matches and smart keywords (2026-11-17)

Enter two or more characters in **Explore → Search activities or places**.
Up to three **Quick matches** appear below the search box. Tapping a match
opens the real Activity Details, including the standard Join, Favorite, and
Invite friends actions. The Map and List continue using exactly the same
search-filtered, category-filtered, time-filtered set of activities. Search
results still respect the account's **Favorites-only** setting.

Search now matches words across titles, locations, descriptions and
categories **in any order**, ignoring letter case, accent marks, quotation
marks, and common separators. For example, `sejong lacrosse` can find
**Lacrosse practice** at **Sejong University**. A phrase copied with quotes
from the v19.0 invitation can also be searched. Exact title matches are
ranked first, then prefix and other title matches, followed by matches in
other fields; ties retain the existing soonest-first ordering. With an
empty search, regular chronological ordering is unchanged.

This feature does **not** add contacts, persist search history, read phone
location, or invent events. It operates only on activities already returned
by the existing authorized discovery API; cancelled, completed and expired
items remain filtered. No backend deployment, Supabase migration or new
mobile permission is required. Search is limited to 120 characters and
only searches the current loaded activity list; it is not a new server-wide
search service.

**iPhone acceptance:** Search `lacrosse sejong` and `sejong lacrosse` for
a test event in Sejong University; tap a Quick match and confirm the correct
details open. Try a quoted title, accented location, Favorites-only,
Map/List, Today/Next 7 days and Clear search. Make sure ended/cancelled
events are not suggested. Run the current mobile test suite and physical
device check before treating this feature as release-ready.

The version marker **Search v20.0** appears next to the retained
**Explore v18.0** Favorites marker. The Windows Expo launcher rejects
outdated source before showing a QR.

### Activity Details 19.0 — Invite Friends (2026-11-17)

Open any active, not-yet-ended activity from Explore, My Events or Organize
and tap **↗ Invite friends** below the title. The operating system opens
its native share sheet for Messages, WhatsApp, Telegram or other installed
apps. It includes the event title, starting time in the phone's local time,
venue and instructions to find the event in ActivityMap Explore. Sharing
works for signed-out visitors as well as signed-in participants.

The invitation contains **no authentication token, email address, organizer
account ID, group chat link, private messages or made-up deep link**.
There is no public app URL in the prototype, so the recipient must open
ActivityMap manually and search Explore; moderated or hidden events may not
appear there. Availability and capacity are checked inside the app before
joining. A closed registration is clearly described as closed. Cancelled,
completed, expired or time-invalid events cannot trigger a fresh invitation.

The share sheet can be cancelled, and ActivityMap never claims that the
message was delivered. Share failures show a retry hint. This is a
client-only change: **no database migration, service deployment or new
permissions needed**. It has not yet been validated on a physical phone.
A Windows-launcher guard checks `Activity Details v19.0` source before
offering a fresh Expo Go QR. Explore Favorites remains v18.0.

**iPhone acceptance:** Open a future event and tap Invite friends; choose
Messages or Telegram and verify title/time/place, or dismiss the sheet.
Test a registration-closed event, then an ended/cancelled one to confirm
the invitation is not offered. Joining, saving, and group chats must still
work independently. Never assume Share makes an event publicly discoverable.

### Explore 18.0 — Cloud Favorites for Activities (2026-11-17)

Open any activity from Explore and tap **☆ Save** in Activity Details.
Tap **★ Saved** to remove it. In Explore, use **All activities /
⭐ Favorites** to see only the favorited activities you can still
discover; Favorites switches to List, but Map remains selectable and
works with the same location markers. Saved activities are searchable
and support category/date filters like ordinary Explore activities.
Selecting a result opens the original detailed event with its real
join, leave, location and chat actions.

Favorites are synchronized to the signed-in account through Supabase
(no SecureStore cache) and are isolated by authenticated JWT. The
database stores only account+activity IDs and timestamps, never copies
of event details or personal contacts. Adding a favorite requires
the event to be non-hidden, ACTIVE, and not past its end time; the
server checks this again even if the phone has stale Explore data.
Favorites do NOT reserve a spot, join an event, create a new chat,
or bypass capacity/registration restrictions.

Old cancelled/ended/hidden favorites do not appear in the available
Favorites list. The UI shows how many saved IDs are no longer
discoverable, with a confirmation action to remove truly unavailable
entries. The cleanup RPC checks actual server status before deletion.
Up to 100 favorites can be stored per account. Neither saving nor
removing a favorite modifies the underlying event.

When the current account changes, favorites are cleared from view
until the new account's IDs are retrieved. If the request fails, the
app shows Retry rather than guessing the previous account's list.
Explore header shows **Explore v18.0**; direct chat remains v17.0,
group chat v13.0, Chats inbox v15.0. The launcher checks the latest
Explore marker before showing an Expo QR.

### Direct Messages 17.0 — emoji reactions (2026-11-17)

Long-press any non-deleted message in a private conversation and tap one
of six emoji reactions: ❤️ 😂 👍 🔥 😮 😢. Reactions appear below the message
with counts. Tap an existing reaction again to add/remove your own
selection. Both participants see the same aggregate emoji counts on
the next chat refresh; a selected reaction is highlighted for the
current account. The new API returns the latest summary immediately
to the reacting device.

This feature reuses the existing friends-only direct message auth and
blocked-user rules. The database only permits responses to messages
within the exact same DM and does not allow reactions to deleted
messages. No other user's identity or reaction timestamp is exposed in
the mobile/API response; only `emoji`, `count`, and the current
account's `mine` flag are returned. Direct table access remains
denied, and anonymous RPC calls have no execute permission.

Replies, edit/delete, saved-message snapshots, forwarding, and
archive/mute behavior are unchanged. The DM header reads
`v17.0 · reactions & replies`; group header remains `v13.0`,
Chats inbox `v15.0`. The launcher checks the DM marker before
showing the Expo Go QR.

### Direct Messages 16.0 — real replies (2026-11-17)

Swipe right on a private text message, or long-press it and tap **↩ Reply**.
A preview of the source text and sender appears above the composer; tap ×
to cancel. Reply selection does not change your draft. Tapping Send posts
`reply_to_id` as a UUID through the normal authenticated DM endpoint;
the database confirms the referenced message belongs to the SAME
conversation, is not deleted, and the friendship is still valid.
Old regular messages and send clients continue working unchanged.

Each reply bubble contains a small, tappable quote. The preview jumps
to its source when loaded, and otherwise shows "Original message
unavailable" rather than leaking a message from another chat. Deleted
source messages show a deleted label. If sending fails, the reply target
and draft remain intact; retry requires a deliberate second Send.

Existing 1-second/30-per-minute limits, block rules, edit/delete and
read receipts remain enforced. The version marker is **v16.0** on the
private chat header. Group headers remain v13.0; Chats list v15.0.
The launcher verifies all three before starting Metro.

### Chat 15.0 — Mute / Unmute in-app chat alerts (2026-11-17)

Open **Chats**, long-press a group or private conversation and choose
**Mute in-app alerts**. A small 🔕 appears next to the name. Repeat the
long-press and choose **Unmute alerts** to resume banners. Works for normal
and archived conversations (mute does not remove archive).

**What changes:** foreground blue unread-message banners above the main
tabs only show messages from unmuted group/private conversations. Counts
in those banners exclude muted chats, and the banner opens an unmuted
chat, not a different one by accident. **What does not change:** the Chats
tab unread badge, individual chat unread badges, My Events badges,
normal message delivery, read receipts, active polling and server access.
This build does **not** include iOS/Android system push notifications, so
muting is not a control over device notifications.

These preferences use Expo SecureStore locally, with only validated opaque
conversation keys (never text or contacts). They are scoped separately to
each authenticated account, capped at 32 muted chats, and not synchronized
between phones. A new login cannot display the previous account's mute
preferences while the new account's preferences load. Load failures leave
banners active after the failed load but show a warning in Chats.

Chats shows **v15.0** while group and DM message headers remain v13.0.
The Windows launcher validates the latest Chats version before displaying
an Expo QR. No backend, database, or gallery-upload changes.

### Chat 14.0 — Archive Chats (2026-11-17)

In **Chats**, long-press a group or private conversation (or tap ⋮ at the
right) and select **Archive chat**. Archived conversations disappear from
All, Unread, Groups and Private, and instead appear under the **Archived**
folder with a count. From Archived, tap any conversation to open it, or use
the same long-press menu to **Unarchive chat**. Archiving a pinned chat
removes its pin to avoid hidden pinned chats.

Archive is an **organizing preference on the current phone only**, saved to
Expo SecureStore per authenticated account, not the Supabase database.
No message bodies are stored, only validated opaque chat IDs. To stay within
mobile secure storage size constraints, a maximum of 32 chats can be archived.
A key for an expired activity or blocked/ex-removed friend cannot manufacture
a conversation: the current authenticated server inbox still determines what
can be displayed. These preferences do not sync to other phones.

**Archiving never deletes messages, never leaves groups, never blocks
friends and does not mute notifications or suppress the global unread
badge.** Groups still disappear when the underlying 20-hour chat closure
expires. Pressing archive again restores the conversation without affecting
messages. On an already archived chat, the right-side ⋮ button opens actions
and does not accidentally pin it.

The Chats header includes **v14.0**. Group/direct message headers retain
v13.0 because those message features are unchanged. The Windows launcher
requires both version markers before showing a QR.

### Chat 13.0 — private Saved Messages across devices (2026-11-17)

In a group or an existing friend DM, long-press a confirmed text message and
select **☆ Save message**. The message is copied from the server under your
authenticated identity, not from a client-supplied text field. This saves
its original text and conversation label as an immutable private snapshot.
It will remain in your account if the original message is edited, deleted,
the group closes, or your friendship changes. Only messages you can access
**at save time** can be added. Files, images, videos, deleted messages and
unconfirmed local messages are not supported.

Open **Chats → ☆ Saved** to search across the saved text and source labels,
copy an item, or remove it from Saved after confirming. Removing a bookmark
does **not** delete the original conversation message. Duplicates are
idempotent; the server caps each account at 200 text bookmarks.

Saved content is stored in Supabase with RLS enabled, no direct table grants,
and authenticated, owner-scoped functions. It is synchronized between your
devices using the same account, not local SecureStore. No other account can
read your saved messages through the API.

The chat version marker is **v13.0 · tap to edit · hold to save**. Single
tap still starts editing your own text, long-press opens all message actions.
Photo/video sharing is still paused.

### Chat 12.0 — copy and forward text between conversations

**Open actions:** long-press any confirmed (your own or another member's)
text message. Select **Copy text** to copy it using Expo clipboard,
or **Forward** to open the in-app destination picker. Ordinary single tap
on your own message continues to edit immediately. Existing reaction,
pin and swipe-to-reply controls remain unchanged.

**Forward securely:** choose **one existing joined activity chat or an
existing direct conversation with a friend**. Search destinations locally,
review the exact source text, select a recipient and explicitly tap **Send
forwarded message**. The new message uses a visible `↪ Forwarded`
prefix, and is stored as a newly sent message by the current account.
Sender identities, private source IDs, and source chat credentials are
not copied to the destination. Access to the destination is enforced again
through the existing authenticated group/DM send endpoints. Forwarding
cannot bypass group closure, block rules or friendship requirements.

Attachments, deleted content, unconfirmed messages and source text too
long to forward are excluded. This is deliberately text-only until
gallery uploads are fixed. The picker prevents duplicate taps; if a
network reply is uncertain, it tells the user to inspect the destination
before trying again. No backend migration or new public data access.

**Verification:** test long-press Copy and Forward on a group message,
forward to an active group, then to an accepted friend conversation;
check recipient account sees `↪ Forwarded` before text. Test forwarding
a message received from someone else, cancelling, and trying an ended
group (must not post). On Android, clipboard contents are flagged
sensitive to hide keyboard previews.

### Chat 11.4 — touch a bubble to edit without extra buttons

The visible Edit/Delete shortcuts were removed from every message bubble.
**Tap an editable message you sent** to open its already existing edit
composer, with the text prefilled and keyboard focused. Save is explicit;
cancel leaves the original untouched. **Long-press** any message to access
its action menu, including Delete for everyone, Reply, Pin, and reactions
where permitted. Swiping right still replies and never starts editing on
touch release. Text from other people, pending messages and already deleted
content cannot be edited. Text editing is limited to 48 hours and requires
active group chat membership or active friendship for private chats.
Read-only expired group chats are unchanged.

The group and direct chat header shows **v11.4 · tap a message to edit** to
identify the new Expo bundle. The launcher validates the same marker before
showing its QR.

### Verified ActivityMap Chat 11.3 launcher (2026-11-17)

Windows startup now checks the expected feature branch and the
ActivityMap Chat 11.3 source marker in both group and private chats BEFORE
running tests or Expo. WRONG ACTIVITYMAP BRANCH or STALE ACTIVITYMAP FILES
means that checkout cannot show the new edit/delete options. Fix branch
and pull before reopening the QR. Confirm the marker appears on iPhone.
This adds no backend changes or database migration.

### Chat v11.2 refresh check (2026-11-17)

If iPhone chat still says 'Swipe right to reply · hold for reactions',
it is serving an **old Metro bundle**: it cannot show the new Edit/Delete
actions. The new group and direct message headers must say
**v11.2 · Tap your message to Edit / Delete**. Confirm the git commit printed
by the Windows launcher, stop all old Expo terminals, restart on a new
port (e.g. 8097), close the old Expo Go preview, and scan the *new* QR.

Both chat surfaces now have a dedicated Edit/Delete action for each
own, server-confirmed editable text message, not just the hidden long-press
menu. Old chats remain valid; no database reset is needed. If the v11.2
marker appears but Edit/Delete does not, check if the message is yours,
already deleted, still locally sending or in a read-only expired activity.

### Chat 11.1 — Discoverable message actions

Your own server-confirmed text messages now show a **⋯** hint next to their
timestamp. **Tap or long-press** the bubble to open Edit / Delete for everyone
(only the actual message author has these actions). Pending local messages
show no actions until the server confirms the real message ID. Group edit
remains restricted to the first 48h, and ended activity chats remain read-only.
This update does not change photo/video uploads.

## Chat 11.0 — edit/delete text messages (2026-11-17)

In both group and private conversations, **long-press one of your own sent
text messages** to open Edit or Delete for everyone. Editing is available
for 48 hours; the server enforces the limit and sender ownership (never
trusts button visibility). The new content is saved immediately in the
open conversation, with a small "edited" marker. Deletion confirms before
sending, replaces text with "Message deleted" for everyone and marks it
"deleted", preserving stable message IDs, replies and chronological order.
A deleted message can never be edited again. For pinned group messages,
deletion clears the pin.

Group edit/delete requires active access, valid membership and an open
chat; the existing event 20-hour closure remains authoritative.
Private edit/delete requires current accepted friendship with no blocks.
Editing another user's message, or editing/deleting group attachment
messages via text APIs, is never allowed.

This update leaves photo/video upload internals unchanged and **temporarily hides**
the known-broken attachment action. The code remains for later device-level diagnosis.

Test: use two signed-in users, send group and private messages, long-press
your own message, edit, verify the other session receives the updated text,
then delete and verify the tombstone. Check that another user's text has no
edit/delete actions. Confirm old messages show no edit choice after 48 h,
and that ended group chats are still read-only.

## Reliable iPhone media upload — 2026-11-17

The Expo Go gallery upload now sends a native `expo-file-system File` as the
**raw HTTP request body** through `expo/fetch`, with explicit content type.
No multipart/FormData conversion is involved: this avoids iOS's
`Unsupported FormDataPart implementation` failure. Backend accepts both
new raw and older multipart clients through the same authenticated, gated,
EXIF-stripping, private-object publication code.

The arbitrary **3 MB photo limit is removed**. Normal iPhone gallery photos
can be sent without repeated downscaling, while the server retains a technical
40 MB per-photo upper bound for resource/abuse protection and a separate
15 MB video bound. JPEG encoding is high quality and the backend no longer
forces every photo to 1600 px. HEIC/HEIF photos are converted to JPEG in
Expo's native image manipulator. No user conversion is required.

On error, the app reports whether the problem arose preparing the gallery
asset, sending to the API, or publishing via Storage. Bearer tokens and
private file paths are never shown in errors.

### Native iPhone Photos support (2026-11-17)

Gallery image choices may be HEIC/HEIF or have missing/wrong mimeType.
ActivityMap now automatically decodes and compresses selected photos into
JPEG with `expo-image-manipulator` using compatible iOS asset selection.
No manual conversion or changing Camera settings is required. Large photos
are resized/compressed in up to three passes to stay within the backend
3 MB photo limit; if image decoding fails, a clear error is shown.

Ordinary iPhone MOV videos and MP4 clips are recognized from their filename,
URI or MIME even if one metadata field is absent. iOS requests a medium
quality exported representation to reduce size without user conversion.
The backend still caps final video files at 15 MB; longer videos can exceed
that cap and must be shortened. No server-side transcoding is used.

As a newly required SDK 58 native dependency, the Windows launcher will
synchronize `expo-image-manipulator` even if started with -SkipInstall.
Stop the previous Metro server, run the normal startup script, and rescan
the new Expo QR after the install and tests pass.

### iPhone group attachment upload fix — 2026-11-17

Expo SDK 58 uses a WinterCG-compatible multipart serializer. A React
Native-style `form.append('upload', {uri, name, type})` triggers
`Unsupported FormDataPart implementation` on iPhone.
ActivityMap now wraps the gallery asset as an actual `File` from
`expo-file-system` and uses `expo/fetch` for authenticated multipart
uploads. This streams native file bytes rather than base64, preserving
server-side validation, no redirect forwarding of bearer tokens, and
the private Storage/RLS access model.

The Windows demo launcher auto-detects the new native SDK 58 dependency
even with `-SkipInstall`, runs a one-time npm install + Expo alignment, then
typechecks and executes regression tests before printing the QR code.
If testing immediately after a pull, stop the previous Expo server and scan
the newly shown QR code.

## Group chats 10.0 — pins, group settings and private media (2026-11-17)

**Block → Unblock → Friend request:** unblocking never restores an old friendship;
both users must consent again. A new request from the same authorized activity
can now be sent immediately when the old relationship was REMOVED, while
DECLINED/CANCELLED requests still honor the 24-hour anti-spam cooldown.
A block by either party still prevents all new friendship and direct-message access.

**Pinned messages:** long-press a sent group message → Pin message. Only the
activity organizer can pin or unpin; a small pinned-message banner appears above
the chat and jumps to the message when tapped. Pins follow the group, not device.

**Group settings:** open the ⚙ control in the group chat. The organizer can
individually allow photos, allow videos, or enable **Review media before everyone
sees it**. With review ON, new images and clips remain hidden from other
participants until organizer approves; organizer and uploader can view pending
attachments. Organizer can approve or remove via long-press, uploader can remove
their own attachments. **This is human review, not automatic AI detection of
nudity or offensive content.** Until a proven classifier is integrated, no
automatic detection/deletion is promised.

**Media:** Tap ＋ in group composer → choose an image or video. Images may be
JPEG/PNG/WebP (reencoded to JPEG with EXIF removed); video may be MP4/MOV
(native iPhone QuickTime). Maximum upload 3 MB for photo and 15 MB for video.
Group thumbnails are served by the authenticated API, without a public bucket;
tapping video opens a short-lived authorized link in the phone's system viewer.
The backend validates chat access, object size and types, retains owner-only
and organizer moderation controls, and deletes removed content from Storage.
We do not offer video transcoding or AI image classifiers at this stage.

Security: `storage.objects` has three protected JWT/RLS policies; the media
bucket is private and the group_media table has RLS with no direct caller
permissions. Public execute on privileged RPCs is revoked. Media removal
revokes read authorization immediately; a previously issued temporary signed
video link can remain usable briefly until its expiration/CDN invalidation.

Test: with two accounts in an activity, block/unblock then send a new
friend request, pin/unpin a message as organizer, toggle media uploads,
switch on review, upload photo/video and confirm organizer approval and
removal. Check that other members cannot see pending content. Do not upload
sensitive images in this staging demo.

## Unified Chats 9.0 — Telegram-style inbox and saved drafts (2026-11-17)

The **Chats** tab now has one chronological list for both friends' private
conversations and activity group chats. Four folders (**All, Unread, Groups,
Private**), one local search field, true unread badges, and the latest
available server-supplied direct-message preview replace two separate panels.
Group chat rows show activity metadata only: we do not download or invent
message bodies on the inbox screen. Long-press a conversation or use its
right-hand action to **pin or unpin**. Up to 20 pin identifiers are saved
in the device's SecureStore separately for each signed-in account.
Pins do not alter server membership, chat access, unread state or a group's
automatic closure 20 hours after its event ends. The inbox preserves existing
Back navigation and opens the exact same authorized chat screens.

Unsent composer text now persists in encrypted device SecureStore per
account and per conversation, including group chats opened from Explore or My Events. Switch chats or return later and your private
or group draft is restored; a confirmed send clears its stored copy.
Drafts never go to an API before you press Send. Device encryption and
per-account isolation are necessary because drafts may contain private text.
Storage failures do not block sending, but cannot guarantee draft recovery.

Test on iPhone: type an unsent private and group message, return to Chats,
reopen each thread and verify each draft returns. Send one message and confirm
its old draft does not return. Then open Chats with two test users, send a private message,
join a group, verify both conversations appear in a single list, select
Private/Groups/Unread, search a name or DM preview, pin a conversation,
leave and return to Chats, then switch accounts to verify pins are not
shared. Existing older per-type components remain in the repository as
reference; the unified inbox is the current app route.

## Social 7.0 — Block & Safety

From a verified member card inside an activity chat, choose **Block**,
then confirm. You can also block a friend or pending contact in
**Profile → Friends & requests**. Open **Blocked users** in the same
Profile panel to **Unblock**.

A block cancels the existing friendship or request and stops both
people from accessing or sending private DMs and friend requests.
Unblocking does not automatically make you friends again; a new
accepted friend request is needed, subject to the existing 24-hour
re-request cooldown. Existing DM data remains private in the database;
it is not erased, and past screenshots/caches cannot be revoked.

Block controls do **not** yet hide public activities, group
messages in an activity you both joined, or offer abuse reports.
There is no global user search or public block list. No new native
package required, works in Expo Go SDK 58. The server-side migration
`database/updates/20261117_user_blocks.sql` must be installed
before the app is tested.

## Social 6.0 — search within private chats

Open **Chats → Direct messages → any friend → Search private messages**.
Search only covers messages already loaded into that conversation
(currently at most the latest 100). Use ↑ / ↓ to cycle matches; matching
text is highlighted and the selected bubble is scrolled into view.
Search never sends your text to a remote search service or saves it
to device storage. **Latest** returns to the newest message when you
have scrolled back. The composer shows **Sending…** and prevents editing
while that send is pending; failed sends retain the typed draft.

Group chats, friendship permissions, read receipts and Social 5.0
foreground badges are unchanged. This works in Expo Go SDK 58 with
no new package or backend deployment. Genuine APNs/FCM push (closed-
app alerts) requires a separate EAS development/production build,
credentials and explicit permission; it is **not** enabled here.
See https://docs.expo.dev/push-notifications/what-you-need-to-know/.

## Social 5.0 — in-app private-message alerts

When ActivityMap is open, the **Chats** tab now combines unread direct
and group-message counts (My Events and Organize show only group unread).
Unread private messages offer an **in-app** banner that opens the
specific friend directly. **Chats → Direct messages** now supports
private, on-device search and an **Unread** filter. A successful read
receipt refreshes the badge without waiting for the next inbox poll.

This uses the existing friend-authorized inbox endpoint, and no
private message previews are included in the global banner. The
foreground poll runs every 12 seconds; network failures retain the
last known count. There are **no iOS push notifications, background
alerts or notification permission requests** in this version.

## Social 4.0 — private messages between friends

Open **Profile → Friends & requests → Message** beside an accepted
friend, or tap **Message** from their member profile in a group chat.
New conversations appear under **Chats → Direct messages** above the
existing **group chats**, which still close 20 hours after their events.

Private chats keep messages beyond activity end dates. They require
ACCEPTED friendship on each read/send, checked in Supabase functions
against the signed-in JWT. Incoming unread counts appear in the direct
inbox; opening the thread marks the friend's unread messages as read.
After removing a friend, new reads/sends are denied. No shared group
membership is required once mutual friendship is established.

This MVP uses short foreground polling, not a live websocket, and
does not claim end-to-end encryption, attachments or global people
search. Test using two accounts after npm typecheck/unit tests pass.

## Social 3.0 — friends & connection requests

Inside a group chat, tap a participant's name or open **Members** and
choose a participant. Their card includes **+ Add friend** (or the
current relationship action). The request is sent only if the caller
and recipient belong to the same activity, the caller can currently
access its chat, and the target is a verified active member. A
request does not create friendship until the recipient chooses Accept.

From **Profile → Friends & requests**, see Incoming requests, Friends,
and Sent requests. Accept, Decline, Cancel request or Remove friend
using the appropriate action. Use Refresh to update when another
device responds. Rejected, withdrawn and removed relationships
cannot be requested again immediately (24-hour cooldown).

Friendship does **not** automatically expose email, phone, private
bio, or private avatar. It does not open a separate DM channel or
globally searchable people directory. Membership verification and
the shared-group chat privacy checks still apply.

API contract and private RPC migration:
`database/updates/20261117_friend_connections.sql`.
Run `npm test` for `friends.test.mjs` and `friendsUI.test.mjs`;
backend tests run in the Render Docker build before deployment.

## Social 2.0 — profile photographs

In **Profile**, choose **Choose photo** to pick a picture using the
system photo library UI. iOS selection can use limited library
permission. The server converts the image to a <=512px JPEG and
removes EXIF/GPS metadata before saving it in a private Supabase
Storage bucket. **Remove photo** deletes the saved avatar.

The separate **Show photo to members of my activities** switch is
off by default, independent of About me sharing. When enabled,
authorized participants in a shared active group chat may see the
photo in a member card opened from the sender name or Members.
Photo bytes are fetched through the authenticated FastAPI endpoint
using the current session token, not public image links. On opt-out,
new requests are denied; already viewed imagery may remain in a
viewer's temporary device cache. No followers, direct messages or
globally searchable profiles were added.

For Expo SDK 58 the new image picker is `expo-image-picker@~58.0.10`.
The Windows launcher checks manifest/lockfile alignment and triggers
the one-time `npm install` for a new native module even when launched
with `-SkipInstall`. See `mobile/tests/avatarUI.test.mjs` and
`backend/tests/test_avatar.py`; test on iPhone after TypeScript and
Node tests complete.

## Social 1.0 — About me and activity-scoped sharing

In **Profile**, tap **Edit** under About me to add a short introduction
(up to 160 characters). The **Show to members in my activities** switch
is **off by default**; press Save to persist the choice.

When sharing is on, members who can access the same activity group chat
may view the introduction from **Members → member profile** or by
tapping the sender name in chat. For non-shared or empty introductions
the card displays **No shared introduction yet**. Email, phone numbers,
auth metadata, location history and other personal details are never
shown. Turning the switch off prevents new authorized bio reads; the
app does not cache another member's bio permanently.

The corresponding ActivityMap Supabase migration was applied:
`database/updates/20261117_social_profiles.sql`.
All owner edits go through the authenticated API and row-level security.
The other-member lookup is additionally protected by current
chat-read authorization and active group membership.

This is **not** a global searchable profile, photo hosting or a friend
system yet. No new Expo packages. Tests:
`socialProfile.test.mjs`, `socialProfileUI.test.mjs`,
`backend/tests/test_social_profile.py`. Run the standard Windows
launcher and verify on a real iPhone.

## Chat 3.0 — true Telegram-style sending and Reply

The chat now has **one blue Send button**. The software keyboard's
Return key inserts a new line in the multiline composer. Pressing Send
immediately clears the draft and displays a local outgoing bubble with
a **Sending…** status. Typing remains focused above the iPhone keyboard,
and you can send again without waiting for network round-trips.

The backend POST returns an actual server message ID and the app
reconciles the temporary bubble by that exact UUID (not by text or
timestamp); duplicate identical messages are distinct. Network failures
show an explicit **Not confirmed** status and allow a deliberate
"Restore draft" action. The app does not automatically retry an
ambiguous timeout, which could create duplicates.

Reply transmits an actual `reply_to_id` and renders a linked preview
in the message bubble. It is never silently converted into a textual
quote if an older API rejects the request. The ActivityMap Supabase
reply migration was verified in the connected project, and the
`activitymap-api-staging` service was successfully deployed (Render
reports live). A physical-device authenticated Reply test is still
required to verify the complete end-to-end flow. Tests: `chatOutbox.test.mjs`, plus updated
`chatReply.test.mjs`, `chatKeyboard.test.mjs`,
`chatComposerUX.test.mjs`, `chatMessenger.test.mjs` and
`memberProfileUI.test.mjs`.

## Chat composer 2.0 — fast Telegram-like typing

Group chat keeps the composer visible **above the iPhone keyboard**. The
shared chat screen measures its actual frame against native keyboard
show/change/hide events so it doesn't blindly shift the whole screen by
keyboard height when Expo Go has already resized it. Android keeps its
platform's normal resize handling.

Pressing **Send** on the software keyboard or the blue **Send** button
submits through the same authorized reply-aware action. `submitBehavior`
is `submit` (not `blurAndSubmit`); successful sends **do not dismiss
the keyboard or blur the text field**. You can type another message
immediately; failed sends leave the draft for retry. The latest messages
remain scrolled into view if the user was already at the bottom.

This works in chat opened from My Events, Chats, Organizer and Activity
Details. No backend or package changes. Tests:
`chatComposerUX.test.mjs`, updated `chatKeyboard.test.mjs` and
`uxSurface.test.mjs`. On iPhone verify visible text while typing,
three consecutive sends without refocusing, and chat behavior when
keyboard changes language/height.

## Group member previews (chat)

In both chat entry routes (My Events/Chats and Activity Details),
**tap the blue sender name above an incoming message** to open an
activity-member card. The **Members** button also leads to the same card
from a member row. Back returns to the original chat or directory.

The card only displays the verified activity member's display name, role
(Organizer or Participant), an initials avatar, and the current activity.
It is *not* a globally public profile. Email, phone numbers, contact
details, followers, images and private account identifiers are omitted.
On sender tap, the app revalidates that person against the existing
JWT-authorized `/activities/{id}/members` list; old message nicknames
never authorize profile access. The directory is limited to its server
100-member result cap, and unavailable members show a safe fallback.

The sender name is a separate tap target from the bubble, preserving
swipe-to-reply and long-press reactions. No database changes or new
permissions are required. Added tests:
`memberProfile.test.mjs`, `memberProfileUI.test.mjs` and updated
`chatMembersUI.test.mjs`. Re-run the usual Windows TypeScript and unit
tests, then verify on an actual iPhone.

## Profile 2.0 — personal dashboard

The authenticated Profile tab now has an initials avatar, name,
`@username`, account status, and three figures derived from the current
account's verified participations: Joined now, Check-ins, Upcoming.
The card for the nearest ongoing/upcoming activity uses actual title,
start and location; if none is available, an empty state links to Explore.
Quick actions open My Events and Explore directly.

Tap **Edit profile & account** to expand the existing authenticated display
name and username editors. Switching accounts and signing out keep their
previous encrypted-token rules. Profile photos, followers, social links
and ratings are **not** implemented or fabricated. These need separate
consented and authenticated functionality in a future phase.

No new database, backend or native dependencies. New tests:
`mobile/tests/profileSummary.test.mjs` and
`mobile/tests/profileUI.test.mjs`. The standard Windows launcher runs
TypeScript and all Node tests before Expo Go.

## Chat: keyboard Send on iPhone

The shared full-screen chat composer now exposes a **Send** return key
even though its input is multiline. Pressing that key submits through the
same reply-aware action as the visible Send button and blurs the keyboard.
After a successful visible-button send, the keyboard also dismisses.
Failed sends keep the draft available for retry.

This applies to chat opened directly from My Events/Chats and via
Activity Details, without any backend, SQL, or dependency change.
Covered by `mobile/tests/chatKeyboard.test.mjs`; verify on an actual
iPhone after the normal Windows TypeScript/unit test launcher completes.

## My Events 2.0 — Upcoming and Past

The My Events tab now has Upcoming / Past filters, clean participant cards
and real **Joined / Checked in** indicators. Each card shows the actual
category, location, start date, registration lifecycle status and unread
badge from the existing metadata-only notification feed. **Open chat**
still goes directly to the authorized group chat and is hidden after
the known 20-hour closure; **Event details** opens the existing
full-screen activity view and returns to My Events on Back.

Only current participations are available from `/me/activities`;
`Past` means *ended or cancelled activities the user still belongs to*,
not an archival list of activities the user previously left. Empty views
provide a route to Explore. The screen uses existing API calls and adds
no permissions, database migrations or dependencies.

Run the normal Windows `scripts/start_mobile_demo_windows.ps1` checks,
then verify the two tabs, read-only chat window, check-in status,
Event details / Back and Refresh on iPhone. New tests:
`mobile/tests/myEvents.test.mjs` and
`mobile/tests/myEventsUI.test.mjs`.

## Organize 2.0 — create and edit in three steps

The **Organize** tab now guides organizers through Basics → When & where →
Review & publish. You can pick a category with one tap, enter an address
label and map pin, choose dates in local phone time, configure registration,
capacity and optional attendance, and see a preview before saving.
**Continue** provides early validation, and the original
`validateActivityDraft` still validates the final payload.

Closing a form or opening another event for editing asks whether to discard
the current unsaved draft. A draft is held in component memory until published
or discarded, **not persisted across application restarts**. The existing
10-minute demo schedule remains available on the second step. The backend
and database are unchanged.

Run `npm run typecheck` and `npm test` inside `mobile`, or launch with
`scripts/start_mobile_demo_windows.ps1` for the standard Windows checks.
Then test Create → Continue → Map & dates → Continue → Review → Publish on
iPhone, followed by editing an existing activity and managing attendance.

## Explore 2.0 — Map / List discovery

Explore defaults to the existing interactive map, now with a brief set
of three upcoming activity cards. Tap **List** to browse cards with
actual event category, schedule, location, capacity and registration status;
tap any marker or card for the same dedicated Activity Details screen.
Long lists reveal 20 at a time through **Show more**.

Search still filters visible server-authorized activities by title,
description, category or location. Category chips and **Any time /
Today / Next 7 days** filters refine the results further and show an
actionable empty state. Today follows the iPhone's local day, and event
ordering is soonest first. No device GPS permission or new third-party
dependencies are required.

The backend and database remain unchanged. Tests:
`mobile/tests/exploreFilters.test.mjs` and
`mobile/tests/exploreUI.test.mjs`. Complete the standard Windows
launcher checks and phone validation before considering this live-tested.

## Dedicated Activity Details — 17 November 2026

Map markers and Explore activity cards now open a dedicated phone-sized
activity-detail page instead of a panel buried at the bottom of Explore.
The page includes the location map, time range, description, registration
status, capacity, attendance/check-in, Join/Leave and authorized chat entry.
It opens from My Events as well; Back returns to the source tab.

Participation is checked against the verified caller's existing endpoint
before enabling Join/Leave; changing events clears prior activity state
immediately. No new API methods, mobile packages or location permissions
are required. Node 22 checks are in `mobile/tests/activityDetails.test.mjs`.
A complete Expo iPhone check is still needed.

## Messenger interactions — 17 November 2026

**Reply:** Swipe a message to the right, or hold it to open the action menu.
The permanent Reply button below every message has been removed. A reply
preview appears above the composer. Until the updated FastAPI is deployed,
legacy servers that reject `reply_to_id` with HTTP 422 automatically receive
one **plain text quote** instead. This is explicitly announced to the sender;
it is not a linked reply and avoids retrying ambiguous network failures.

**Reactions:** Hold a bubble for ❤️ 😂 👍 🔥 😮 😢. Each authenticated
participant may select one emoji per message and tap that emoji to remove it.
The database validates same-chat membership and returns only reaction
counts and the caller's own selection; React Native never receives other
reactors' identities.

**Stickers:** Tap ☺ to send one of 18 built-in emoji-style stickers as an
ordinary chat message. No image assets or copyrighted sticker packs are
bundled.

**GIF:** Tap GIF and paste a direct HTTPS `.gif` media URL from GIPHY or
Tenor. The client previews allowed provider URLs as images. This is not yet
a browsable GIF search library; a provider API integration, attribution and
app/SDK review would be required for that. GIF media loads from its hosting
provider when recipients open the chat.

**Required backend:** Reactions require the updated FastAPI GET messages
aggregator and POST messages/reactions route. The staging Supabase migration
`database/updates/20261117_message_reactions.sql` is applied already.
Without deploying the FastAPI changes, reaction taps will report a server
error, even though the updated mobile UI appears. Do not reapply that migration.
The existing Expo Go Windows launch checks TypeScript and mobile unit tests
before showing the QR; real two-account validation remains required.

## Chat reply and live display names — 17 November 2026

- Tap **↩ Reply** beneath any message in an active activity chat.
  A quoted message preview appears above the composer; **✕** cancels it.
- Replies store the original message UUID as `reply_to_id`, and show the
  original text/name where the target remains within the latest 100 messages.
  If the target is outside the loaded history, a safe placeholder is shown.
- Sender names shown on older messages now prefer current display names
  from the caller-authorized **/activities/{id}/members** directory, refreshed
  every 20 seconds while the chat is visible. Historical sender-name
  snapshots remain as a fallback, particularly for people no longer in the
  group. No emails or profile secrets are fetched.
- Requires additive Supabase migration
  `database/updates/20261117_chat_replies.sql` and a backend deployment
  supporting optional `reply_to_id` in `POST /activities/{id}/messages`.
  Plain messages continue through the original RPC for old clients.
- Replies respect the same chat participation, cancellation, and 20-hour
  close/read-only rules as ordinary messages. A target from a different chat
  is rejected by the database.

# Mobile application (Android MVP; iPhone Expo Go preview)

**For Android or iPhone previews, follow the [Expo Go and APK guide](../docs/ANDROID_RELEASE.md).** A one-command Windows launcher is available at `scripts/start_mobile_demo_windows.ps1`. Android remains the MVP release target; a standalone APK requires an Expo account/project and an Android-restricted Google Maps API key.

React Native / Expo / TypeScript. This is the sole active mobile project; the old Flutter starter remains in Git history.

## Run

Use a current Node.js 22 release. From `mobile/`:

```sh
npm install
npx expo install --fix --npm
npm run typecheck
npm test
npx expo install --check
npx expo start --clear
```

**Expo Go iPhone SDK 58:** the project's package.json is updated for Expo
58 / React 19.3 / React Native 0.88 / react-native-maps 1.29.11. The
previously committed package-lock.json is still from SDK 57 until regenerated
by an internet-connected npm install, so **do not run `npm ci` before that
first migration**. The Windows launcher detects and upgrades the old lockfile
automatically, even with `-SkipInstall`. The updated lockfile is currently
a local change until verified and committed upstream. Do not create a second
Expo project or copy files into it.

Copy `.env.example` to `.env` (or update an existing `.env`): the example now points to the shared **HTTPS staging API** at `https://activitymap-api-staging.onrender.com`. `http://10.0.2.2:8000` remains an option for an Android emulator using a backend running on the development computer. A physical phone needs a backend address it can reach. The app rejects plain HTTP for remote hosts, including LAN addresses, and forbids URL-embedded credentials. Use a reachable **HTTPS** backend for the integrated demonstration. Restart Expo after changing the environment variable.

Run the [FastAPI backend](../backend/README.md) with the [test Supabase schema](../database/README.md), then open the app in a compatible Expo Go or Android development build. Native builds using Google Maps require the corresponding Maps SDK/API-key configuration; follow the [official Expo map instructions](https://docs.expo.dev/versions/latest/sdk/map-view/).

## Implemented source

- Registration/sign-in, secure refresh-token recovery across Expo Go restarts (Expo SecureStore), category-filtered map and details.
- Four bottom navigation tabs: Explore, My Events, Organize and a read-only Profile (signed-in email, currently joined events/check-ins, Sign out). The Explore map now has horizontal category chips alongside the existing text/category search and event cards.
- Join/Leave, My Activities and own arrival status; the organizer sees an ownership note instead of a redundant Join button.
- **One-tap group chat from My Events:** each currently joined event shows an
  **Open chat** button next to **Event details**. Open chat goes straight to
  a dedicated messenger screen — no navigation to Explore or scrolling to
  a selected activity at the bottom of discovery. Back returns to My Events.
  The separate chat checks backend membership / 20-hour closure rules, polls
  while the app is foregrounded, and marks displayed incoming messages as
  read using the existing secure read tracker. Event details still opens
  the Explore screen when explicitly requested.
- Separate messenger-style group chat with sender display names for new messages (legacy messages remain 'Participant'), left/right bubbles, date separators, scroll-to-latest, keyboard-safe composer, read-only notice and drafts preserved through token refresh. Profile now displays your signup nickname returned by the verified `/me` endpoint.
- Two-second polling of the selected activity for attendance/chat updates.
- In-app unread group messages: foreground-only 15-second polling of an
  authenticated, RLS-scoped metadata-only API feed (message IDs, activity IDs,
  timestamps, no content), red unread badges on My Events and Organize, and
  a tap-to-open banner. Opening the actual chat marks loaded incoming messages
  as read; merely opening an event card does not.
  Read watermarks are stored per account in Expo SecureStore on the *device*,
  not synced between devices. First run baselines old messages as read. Counts
  are limited to the latest 500 incoming messages across accessible chats.
  No OS push permission is requested, and no notification appears when Expo Go
  is closed or the phone is locked.
- Light interface, shared API client with a 20-second request-and-body timeout (75 seconds for the initial public map request to accommodate sleeping free-tier hosting) and explicit network-error feedback.
- Organizer dashboard for publishing/editing and completing/cancelling events, placing map pins, selecting a station and viewing/manually confirming attendance.

**Quick campus demonstration:** On **Organize → Create activity**, tap **Quick test: event starts in 10 min**. Enter a title and location, then publish. This sets a two-hour event, enables attendance, and sets its allowable check-in window from 15 minutes before to 30 minutes after the start. Because the event begins in 10 minutes, its check-in window is open immediately. A second signed-in account can Join, the organizer can manually confirm arrival, and the participant can see the updated status without waiting until tomorrow. This uses the real API/database rules; it does not simulate attendance. Do not use actual student accounts or cards for staging.

Editing an existing activity preserves unchanged PostgreSQL microsecond-precision timestamps (instead of silently rounding them to milliseconds), preventing false rescheduling errors when the event has already started.

The mobile unit tests use Node.js 22's TypeScript type stripping. The API test adapter imports `apiConfig.ts` explicitly (Node ESM requires file extensions), and `allowImportingTsExtensions` is enabled for no-emit typechecking. A passing unit test does not prove native Android rendering.

The access token remains in memory. The refresh token and account email are saved using iOS Keychain / Android Keystore-backed Expo SecureStore; the app validates the refresh token against FastAPI when reopened and rotates it after each refresh. Sign out deletes the stored credential. An expired/revoked refresh token requires a fresh login; network failure does not erase the saved credential. In-flight requests from an old account are discarded after logout or new sign-in. Foreground-only activity polling pauses automatically while the app is backgrounded. Do not store tokens in plain text or AsyncStorage. Admin card pairing still uses FastAPI `/docs`. Profile supports editing the authenticated user's display name via the HTTPS API; the app refreshes the JWT afterward so new chat messages use the updated nickname. Existing messages keep their original sender-name snapshot. Organizer actions require a signed-in user and a configured backend. Organizer dates now use device-local `DD.MM.YYYY` and 24-hour `HH:mm` input (for example, `20.11.2026` and `15:00`), and API requests still use timezone-aware ISO 8601 internally. Changing unrelated event fields preserves original PostgreSQL microsecond timestamps. The backend enforces organizer ownership and check-in from 15 minutes before until 30 minutes after event start (or event end, if sooner). See [UI scope](../docs/UI.md).

A typecheck or bundle export does not establish map rendering, Supabase integration, physical check-in or the five-second target. Run the [live demonstration protocol](../docs/VERIFICATION.md).


**First run after the secure-login update:** `expo-secure-store@~58.0.3` is a new
SDK 58 dependency and is included in Expo Go. The Windows launcher now detects a
missing native module or outdated lockfile even with `-SkipInstall`, then runs
`npm install` and Expo's dependency alignment before showing a QR code.
The local `mobile/package-lock.json` can change; the repository lockfile is
still waiting for regeneration on an internet-connected machine. Do not use
`npm ci` against that stale committed lockfile. If SecureStore is unavailable,
the app still allows manual sign-in but warns that the session might not survive
a restart. This feature does not add Face ID prompts or collect extra data.

**Secure-login acceptance test:** Sign in in Expo Go, fully close and reopen
the app, and verify that Profile shows your account without retyping the
password. Then tap Sign out, fully restart and verify that the sign-in form
appears. Test airplane mode during relaunch: the app should show sign-in with
a network message rather than discard saved credentials; once connected,
sign in or reopen. Do not use real passwords in screenshots or shared logs.

**Profile name editing acceptance test:** On iPhone open **Profile → Edit display
name**, enter a new nickname and tap **Save name**. The name should update
without changing the account email, and persist after closing and reopening
Expo Go. In a joined group chat, send a *new* message and verify a second
test user sees the new nickname; previous messages must retain their
previous sender label. Test Cancel, empty/overlong names, and sign-out.
The backend never grants organizer/admin privileges based on display names.

## Forgot password (works from Expo Go)

On the sign-in screen, enter the account's email and tap **Forgot password?**.
ActivityMap asks the staging API to send a Supabase Auth recovery email. For
privacy the response is always generic; it never reveals whether an email
address is registered. The email's recovery link should open the HTTPS
`/auth/reset` page, where the user enters and confirms the new password.
That web form handles the short-lived Supabase recovery token in the URL
fragment, removes it from the browser's address bar, and sends it to the
own API over HTTPS. The application does not store reset tokens or passwords.

**Required one-time configuration (Supabase Dashboard):** Authentication →
URL Configuration → Redirect URLs must include exactly
`https://activitymap-api-staging.onrender.com/auth/reset`. The redirect
URL must point at this deployed HTTPS host. Supabase's email provider
quotas/rate limits apply; inbox delivery and the redirect flow must be
verified with a controlled test account. Do not paste a reset link or
fragment containing an access token in chat or public issue logs.

**Acceptance test:** sign out; enter a test account email; tap Forgot
password?; open the actual email and update the password in your iPhone
browser; sign in using the new password; confirm the previous password
fails. If the link lands at the generic confirmation page, fix the
Supabase redirect allowlist. A successful code-level test does not prove
that a recovery email was delivered.

## Native push notification prerequisites

Expo Go SDK 58 cannot receive remote push notifications; in-app unread
badges do not require native push credentials. After making an iOS
development build, opt-in push will require an Expo EAS project, APNs
credentials and Apple Developer Program membership. Do not register push
tokens in Expo Go or imply that push delivery is currently active.
Documentation: https://docs.expo.dev/push-notifications/push-notifications-setup/

## Email or username sign-in

The sign-in screen now accepts an **email address or @username** in one field
using the existing password. `username` is a unique case-insensitive account
handle; `display_name` remains an independent, non-unique name shown in
chats. This is **not** Google OAuth / Continue with Google.

**New users:** choose a username when registering. Valid handles use 3–30
lowercase ASCII letters/numbers/underscores, start with a letter, and are
case-insensitive. Confirm your email if Supabase requires it. A duplicate
username cannot be registered.

**Existing users:** sign in once with your current email, then
**Profile → Set username**, e.g. `sayenooo`. You can subsequently sign
in with `sayenooo`, `@sayenooo`, or your email and the same password.
**Profile → Change username** updates the handle; the old handle stops
being a login. Changing a handle never changes event/chat ownership.
Password recovery still requires the associated email address.

**Backend:** username-to-email resolution is performed only server-side
inside a secret-gated Supabase RPC; email is returned to mobile only
after successful password authentication (for secure token persistence).
The dedicated `USERNAME_LOOKUP_SECRET` must stay in Render's backend
environment and the corresponding SHA-256 digest in the private DB.
Never copy it into Expo or source control. `public.account_usernames`
is not client-readable; the caller's ownership is verified in SQL for
username edits.

**Acceptance on iPhone:** update the app, open Profile → Set username
on an existing account, save it, use Switch account and enter username
with existing password, and verify the same events/chats appear. Repeat
with email. Try the same username on a second account (should reject
without modifying the first). Check Saved test accounts still use the
verified email and do not require retyping passwords.

## Quick sign-in for repeated iPhone tests

ActivityMap automatically restores its *current* account using a rotated
refresh token stored in **Expo SecureStore** when the app restarts. The
sign-in screen now also supports **Saved test accounts** (up to three),
which lets the tester switch between multiple signed-in pilot accounts
without typing a password each time.

How to test with two accounts:

1. Sign in to account A with email/password once. ActivityMap saves only
   the email and refresh token in device-secure storage.
2. Open **Profile → Switch account**. This clears the active bearer token,
   selected event, chat messages, unread state and active session, but
   deliberately retains the secure account slots for quick switching.
3. Sign in to account B normally, once. Repeat Profile → Switch account;
   both A and B should appear in **Saved test accounts**.
4. Tap an email to restore that account through the existing authenticated
   `POST /auth/refresh` endpoint. It rotates the token and loads that
   account's own events/chats, not the previous account's private state.
5. Try force-closing Expo Go and reopening. The most recent active
   account should be restored automatically; after Switch account, the
   device should display the saved account list.
6. **Profile → Sign out · Forget saved accounts** clears all stored
   quick sign-in credentials from this device. Use it before sharing,
   returning or disposing of the phone. A revoked/expired saved login
   is removed from the picker and requires a normal password sign-in.

The standard sign-in page no longer requires the registration display
name; **Create account** reveals that field only for registration.
The email/password inputs use iOS AutoFill. No passwords or access
tokens are kept in the multi-account vault, and switching requires a
manual tap. Token storage is per-device and does not sync with other phones.

**Pilot security note:** saving multiple account sessions on one personal
device grants convenient access to those accounts while the device is
unlocked. This is designed for testing, not public kiosks or shared
devices. Full Sign out removes local stored credentials but cannot revoke
remote sessions already issued to other devices. A production release
should offer explicit account management and session revocation.

## Group members and basic member profiles

In any group chat (**Chats**, **My Events**, **Organize**, **Explore**),
tap **Members** next to Search. This loads up to 100 currently active
people from the authenticated `GET /activities/{id}/members` endpoint
(including the organizer). The list shows only their public display
nicknames, Organizer/Participant roles, an initial avatar, and **You**
for the current account. Tapping a row opens a small in-chat member
profile with name and role; no email, phone, external contacts,
profile photo, follow actions or direct messages are available.
Tap **Chat** to return to the same conversation and draft.

The database must confirm the caller's ability to access this event
chat, including its configured 20-hour closing deadline.
`Members` makes a network request only when opened and can be retried
if offline. A departing member is absent from the *current* member
list on the next load. This is not a people directory across events.
No one outside that chat should be able to retrieve its member names.

**iPhone acceptance:** open two different group chats and inspect
Members. Confirm organizer appears first, your account has **(You)**,
names match the profile display names, and Chat returns to the same
conversation without losing any drafted message. Tap a member to view
only name and role; test expired/left activity permissions, and
test a second account without membership gets a denied response.
The list is capped at the first 100 members.

## Search inside group chats (loaded history only)

The shared messenger screen now has a **Search** action in its header.
Search is private and entirely in memory: it filters the last
**100 chat messages currently loaded** from the existing API, never
uploads a search term, changes group membership or stores search history.
Matches are highlighted, the active result gets a visible border,
and the **up/down** controls step among results (wrapping at the ends).
When the user scrolls back to older messages, **Latest messages ↓**
jumps to the newest message; the existing composer and read-only
restrictions remain intact.

This feature is on every route into the same ChatScreen component:
**Chats**, **My Events**, **Organize**, and **Explore**. It is a search of
loaded messages, **not** full-message-history search. The message API
currently returns 100 items; adding safe server-side pagination/search
requires a separate future change.

**iPhone acceptance:** open a busy group chat, tap Search, type a word
that appears more than once, check the result count and yellow highlights,
tap both arrows, then Close. Scroll to old messages and try
**Latest messages ↓**. Repeat from My Events. Verify Send still works,
and expired chat remains read-only. For no results, arrow buttons must
be disabled. Search terms must never be logged or shared.

## Chats inbox — five-tab mobile navigation

A dedicated **Chats** bottom tab now combines group conversations from
activities the user has joined (`GET /me/activities`) and organized
(`GET /me/organized`) under their verified Supabase bearer token.
The list deduplicates event IDs, puts unread conversations first, displays
the last *incoming* message time when available in the existing metadata
feed, offers search by activity name and **Unread** filtering, and excludes
conversations past the scheduled 20-hour chat-closing window.
No private message contents or service credentials are downloaded for
the inbox; messages are fetched only on opening an authorized chat.
The latest incoming timestamp is not presented as the last message time
because outgoing messages are omitted from the lightweight notification feed.

Every chat card opens directly into the existing group messenger screen.
Back returns to the source tab (**Chats**, **My Events**, or **Organize**).
The same API still enforces membership and read-only/closed chat status.
The inbox refreshes at entry and every 30 seconds in the foreground;
badges continue using the existing 15-second metadata refresh.
Only the previous 500 incoming message records contribute to recent
timestamps/unread counts in this campus pilot.

**iPhone acceptance:** open Chats; confirm joined + organized events appear
only once, search for a title, select Unread, open a group conversation,
send a message, and press Back (should return to Chats). Repeat Open chat
from My Events and View messages from Organize to confirm their own
Back destinations. Ensure inaccessible, cancelled and expired chats never
bypass server access rules. The five-tab layout must fit the iPhone 12 mini.

**CI:** `.github/workflows/mobile-checks.yml` runs TypeScript and mobile
tests for pull requests. It temporarily uses `npm install` rather than
`npm ci` because the tracked `mobile/package-lock.json` still reflects
SDK 57. Commit the regenerated SDK 58 lockfile in a later pass once its
dependency tree has been verified. Windows Expo startup independently
runs typecheck and tests.

## Direct My Events chat navigation test

1. Sign in and tap **My Events**. For each joined event, verify **Open chat**
   and **Event details** are separate options.
2. Tap **Open chat**. It should load that event's group messages directly,
   without switching to Explore or scrolling through the discovery list.
3. Send a message; confirm the conversation refreshes as another test account
   replies. The unread badge should clear when incoming messages are shown.
4. Tap Back. It must return to **My Events**. Repeat with another joined event
   to ensure the old chat/draft is not displayed for the new event.
5. Tap **Event details** separately to confirm the old Explore route is
   available. Sign out while in My Events and confirm protected chat state
   is not exposed to the next signed-in account.
6. Test read-only and inaccessible chats. Opening a chat must not bypass
   membership or closure restrictions: API permissions still decide access.

## In-app unread notification test

1. Refresh the ActivityMap Expo app on two test accounts. User A opens a joined
   activity's chat once, then returns to Profile or My Events.
2. User B sends two **new** messages. Wait up to 15 seconds while User A's
   app stays open and in the foreground. My Events should show `2` unread
   and the banner should show a new-message alert.
3. User A taps View, opens the *actual group chat*, and confirms the badge
   clears. New messages during an open chat should be marked read as the
   messages load.
4. Repeat for an event organized by User A: the red badge belongs on
   Organize, and the event card offers View messages.
5. Close and reopen Expo Go. Read markers should remain for this account.
   Sign out and sign in as a different user; read markers must not cross over.
6. Test a cancelled/expired chat; the existing server policy must still hide
   inaccessible conversations after the 20-hour deadline.

**Not implemented yet:** APNs/FCM/Expo Push notification tokens, background
delivery, lock-screen notifications, server-synced read receipts, and unread
counts beyond the last 500 received message records. Do not describe the
foreground banner as a push notification.

## Optional OpenStreetMap-derived tiles

The default map continues to use the platform map SDK. To use a licensed XYZ raster tile provider, set `EXPO_PUBLIC_ACTIVITYMAP_TILE_URL` to its public `{z}/{x}/{y}` HTTPS template in `.env`. Activity discovery and the organizer's pin picker will both show that overlay; Android disables underlying native tiles. Credit to OpenStreetMap contributors is visible. Do not embed private tile API keys in an `EXPO_PUBLIC_` variable.

Do **not** blindly use `tile.openstreetmap.org` as a production endpoint: the [OSMF tile policy](https://operations.osmfoundation.org/policies/tiles/) requires identifiable native requests, caching and attribution, which the default raster overlay implementation might not satisfy. Prefer a provider licensed for mobile traffic and verify its usage requirements. Native Android map rendering still requires device validation and possibly SDK configuration.
