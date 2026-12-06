# Supabase database

[Schema](schema.sql) defines the campus-pilot data model and transactional business rules. It is a **fresh-project baseline**, not a migration or reset script. No live Supabase database is modified by committing this file.

## Unique login usernames (staging, November 2026)

An additive migration `activitymap_username_login_20261116` creates
`public.account_usernames` for globally unique lowercase handles, an
`auth.users` signup trigger for new accounts, and owner-scoped
`claim_username`/`my_username` RPCs. Existing user IDs and chat/
event ownership stay unchanged. Old accounts may claim a username later
after ordinary email/password sign-in.

Username → email lookup is a special *backend-only* operation. The
`login_email_for_username` function requires a 256-bit random server
secret before reading private auth email data; only its SHA-256 digest
is stored in `private.username_lookup_keys`. Access to the username
table is revoked for anon and authenticated; neither role can query it
directly. The Render-only `USERNAME_LOOKUP_SECRET` must be rotated
together with the DB hash and **never included in the frontend**.
The lookup function is exposed via PostgREST solely for this gated
backend call; audit its SECURITY DEFINER implementation on every update.

Security verification confirmed no anonymous username claims, no
direct public username table reads and a configured private secret
digest. This does not replace testing a complete verified sign-in on
an actual iPhone.

## Group member directory (staging, November 2026)

The live pilot database has an additive migration
`activitymap_chat_members_20261116`, tracked in Supabase migration history.
Its reviewable SQL is in [activity_members_rpc.sql](updates/activity_members_rpc.sql)
and the same function is included in [schema.sql](schema.sql) for brand-new
database setups. **Do not reapply the initial schema to the live database.**

`public.activity_members(activity_id)` runs only after checking
`auth.uid()` and `private.chat_readable(activity_id)`, the same server-side
membership, event visibility and 20-hour chat expiry rules as messages.
The function returns at most 100 currently active participants plus organizer,
deduplicated by user ID, with only a display nickname, a role and the ID
required to label the current user's own profile. Display nicknames are
read from user-editable metadata for UI only, NEVER authorization. It
returns no email, phone, attendance timestamps or arbitrary auth metadata.
`anon` has no EXECUTE privilege; `authenticated` does. SQL security
verification confirmed fixed empty search_path, chat access check and
no anonymous execution. The existing Supabase Advisor flags callable
SECURITY DEFINER functions, as it does for other checked project RPCs.
See [the Supabase advisor rule](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).
Review new functions against their explicit authorization before deployment.

## Model and access

| Table | Purpose | Client access |
|---|---|---|
| `auth.users` | Supabase-managed identity | Supabase Auth service |
| `activities` | Event details, registration, attendance window, state | Discoverable rows plus organizer/member history |
| `participations` | Unique user/event membership, soft Leave and arrival history | Own record or event organizer |
| `chats` | One chat per activity | Current participants/organizer until expiry |
| `messages` | Participant text messages | Same chat access; writes via checked RPC |
| `stations` | Reusable device, hashed secret, enable flag, owner in `managed_by` (admin or organizer; null = shared pool of admins) | No direct client reads; safe metadata RPC only |
| `station_activities` | Station ↔ event link: one station carries **one** event at a time (unique index on `station_id`) | No direct client access; RPCs `assign_station` / `unassign_station` only |
| `private.event_scan_queue` | Scans to review: one row per (event, card), STANDARD events only; plain UID only for an unknown card | No privilege for API roles; RPCs `activity_scan_queue`, `add_scanned_participant`, `link_scanned_card` |
| `card_links` | Hashed UID → account; supervised enrollment | No direct client reads/writes |
| `private.admins` | Explicit pilot admin allowlist | Database owner only |

Table writes are revoked from ordinary clients. Approved RPCs check `auth.uid()`, ownership or a station-specific secret. Participation/attendance transactions lock the event; station operations also lock the station. Row-level policies protect reads independently of FastAPI. Do not grant broad client writes or replace the backend's anon key with a service-role key.

**Attendance policy:** an event with attendance enabled accepts check-in only from `check_in_opens_at` until `check_in_closes_at`. The only rules are that both are set and opening precedes closing (a table CHECK); the window may outlast the event end, and the station stays reserved until the later of the two.

**Test mode (`check_in_mode = 'TEST'`, "User check"):** an admin-only mode, offered only to `private.is_admin()`. It has no check-in window (both bounds must be null) and requires attendance enabled. At a scan, every card is accepted while the event is live (`ACTIVE`, not hidden, and not `COMPLETED`/`CANCELLED`, even after `end_at`). A presence is written only when the card belongs to an active participant of that event; no registration and no account is created. Manual check-in on a test event has no window either, but the active registration is still required. A test event never puts a scan in the review queue. Pass a test event to `COMPLETED` or unassign it when the tests are over, otherwise it keeps accepting any card on its station.

**One event per station:** since `20261207_station_single_event_participants`, a station carries one live event at a time. Assigning another event moves the station: the previous link is deleted, and the station's title becomes the new event's title. The server returns `409 stale assignment` to a station still holding the previous event until it reloads its assignment. At a scan, a STANDARD event records arrival when the card's holder is registered and the window is open. Otherwise the scan is refused with `UNKNOWN_CARD` (card not linked to any account) or `NOT_REGISTERED` (linked account not registered for the event), and it goes to the organizer's review queue. The legacy `stations.activity_id` column stays null.

**Station owner (`managed_by`):** an organizer can assign only the stations they own. `managed_by = null` is the shared pool of admins (unchanged for existing stations). Only an admin can change a station's enrollment mode. There is no app screen for this yet: grant a station to an organizer in SQL:

```sql
update public.stations set managed_by = 'ORGANIZER_AUTH_USER_UUID' where label = 'Station 01';
```

**Participants review (organizer):** the queue is filled only on STANDARD events, including before the check-in window opens, and it is emptied when the event is no longer live. An active member's scan is recorded as arrival directly and never queued. `add_scanned_participant` works only on a queued scan of a live event (it does not record arrival; the next scan does). `link_scanned_card` links an unknown card to an exact username, only if the scanning station belongs to the organizer, the card and the target account have no card yet, and the event is live. With `register=true`, a full event refuses the registration and the link is rolled back too.

Leaving changes `left_at`; it does not delete a participation. Rejoining reactivates the same user/event row and retains any arrival already recorded. Physical check-in and manual check-in share the same active-membership/window checks. First confirmation wins; duplicates preserve the first timestamp and method.

## Fresh test-project setup

1. Create/select an isolated Supabase project and use its Auth system to register the test accounts.
2. Review `schema.sql`, then apply it once in that empty project's SQL editor. Existing ActivityMap tables cause the transaction to fail instead of silently replacing data.
3. Set the project's URL and **public/anon** key in the backend's untracked `.env`.
4. With database-owner access, add the designated team's admin UUID to `private.admins`.
5. Generate a random device secret of at least 32 characters outside the repository. Store its SHA-256 hash in `stations`, and put the secret itself only in the station's untracked `config.h`.

Illustrative provisioning SQL; replace placeholders locally:

```sql
insert into private.admins(user_id) values ('YOUR_ADMIN_AUTH_USER_UUID');
insert into public.stations(label, device_secret_hash)
values ('Station 01', encode(extensions.digest('YOUR_RANDOM_DEVICE_SECRET', 'sha256'), 'hex'));
```

A station inserted this way has `managed_by` null, so it belongs to the shared admin pool; to give it to an organizer, see "Station owner" above. Use the organizer APIs to create an attendance-enabled event and assign the station. Use the admin enrollment API with the holder present. See [hardware setup](../hardware/README.md). Do not commit real keys, card UIDs or participant exports.

To revoke a station, disable its row or rotate its hash and update the physical device. Card UID hashing limits raw identifier exposure but is not strong authentication or anonymization.

## Existing installations

**Important for existing installations:** the full `schema.sql` is only for an empty project; **do not apply it to an existing database**. After taking a backup, review and apply these 3 December migrations in the Supabase SQL editor, in this order:

1. [20261203_station_modes.sql](migrations/20261203_station_modes.sql)
2. [20261203_checkin_no_limits.sql](migrations/20261203_checkin_no_limits.sql) (removes the former time limits)
3. [20261203_station_multi_events.sql](migrations/20261203_station_multi_events.sql) (`check_in_mode`, `station_activities`)
4. [20261207_station_single_event_participants.sql](migrations/20261207_station_single_event_participants.sql) (one event per station, station owner, review queue for scans)

**Re-apply steps 3 and 4 whenever an older migration (1 or 2) is replayed:** those files recreate the older functions. Step 4 is re-runnable.

**Step 4 rule for stations that carried several events:** before applying, check them with `select station_id, count(*) from public.station_activities group by 1 having count(*) > 1;`. For each station, the migration keeps the link to the event that is still live first, then the most recently assigned one (`assigned_at desc`, then `activity_id desc`), and deletes the others. If the last assignment was a TEST event and the STANDARD event is older, the TEST event is kept: check that result before applying, and decide with the organizer if it is wrong. Then the migration creates the unique index on `station_activities(station_id)`. It changes no table column and grants no table privilege.

Deployment order: (1) SQL migrations above, up to step 4; (2) backend on Render (accepts `check_in_mode`, adds the `unassign_station` route and the scan-queue routes); (3) mobile app; (4) station: nothing to flash. The new backend must not be deployed before step 1, because `unassign_station` does not exist before it. The old app and old backend keep working after step 1 (same signatures, messages and inherited fields). After step 4, the station list returns `activity` (one object or null) instead of `activities`, and `hardware_assignment` no longer returns `events`. An old mobile app therefore shows no station event until it is updated (step 3). The firmware reads the same `title`, `mode`, `check_in_open` and `reason` keys, so it does not change.

For an installation already using this canonical schema, review and apply the narrow, non-destructive [20-hour chat-window migration](migrations/20261116_chat_window_20h.sql) using the Supabase SQL editor after taking a backup. It replaces only two existing chat functions; it does not reset any tables. This migration has not been run against a live project.

Do not run this baseline against an existing prototype as an upgrade. Export/back up its data and design a reviewed migration for the changed table/field/function names. The old schema remains in [Git history](../docs/CHANGELOG.md).

## Local rule checks

```sh
npm ci
npm test
```

Tests use PGlite's PostgreSQL engine with `auth.users`, `auth.uid()` and roles supplied as fixtures. Event timestamps are derived from a common clock instant to avoid flaky boundary cases. Negative tests also exercise manual scans before and after the allowed time window. They exercise actual SQL/RLS, not a mock rule implementation. Real Supabase Auth/PostgREST and concurrent-client checks are still required before deployment.

References: [Supabase database functions](https://supabase.com/docs/guides/database/functions), [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Sender display names (staging migration)

The incremental migration
[`20261116_chat_sender_names.sql`](migrations/20261116_chat_sender_names.sql)
adds a non-null `messages.sender_name` text field defaulting to `Participant`.
It preserves previous messages and snapshots new senders' self-selected
`display_name` from the authenticated JWT at send time. This name is
**presentation-only**: authorization continues to use `auth.uid()` and
`private.chat_readable`; no access to the `auth.users` table is granted to
the mobile client. A participant may change their nickname, so it must
never be used to decide organizer privileges or identity.

Applied to isolated staging Supabase project `czledzfecigynsfnufny` on
16 November 2026. Verified the new column exists, authenticated users
may execute `send_message`, and anonymous users cannot. Existing sender
names are not backfilled from confidential user data. Backend deployment
and a two-account iPhone UI test are still required.

Security adviser notes: Supabase flags existing purpose-built
`SECURITY DEFINER` station/device RPCs and RLS-protected private tables.
These are inherited from the existing pilot architecture; review them
before a public launch instead of removing device authentication casually.
