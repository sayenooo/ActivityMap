# Supabase database

[Schema](schema.sql) defines the campus-pilot data model and transactional business rules. It is a **fresh-project baseline**, not a migration or reset script. No live Supabase database is modified by committing this file.

## Model and access

| Table | Purpose | Client access |
|---|---|---|
| `auth.users` | Supabase-managed identity | Supabase Auth service |
| `activities` | Event details, registration, attendance window, state | Discoverable rows plus organizer/member history |
| `participations` | Unique user/event membership, soft Leave and arrival history | Own record or event organizer |
| `chats` | One chat per activity | Current participants/organizer until expiry |
| `messages` | Participant text messages | Same chat access; writes via checked RPC |
| `stations` | Reusable device, hashed secret, one current event | No direct client reads; safe metadata RPC only |
| `card_links` | Hashed UID → account; supervised enrollment | No direct client reads/writes |
| `private.admins` | Explicit pilot admin allowlist | Database owner only |

Table writes are revoked from ordinary clients. Approved RPCs check `auth.uid()`, ownership or a station-specific secret. Participation/attendance transactions lock the event; station operations also lock the station. Row-level policies protect reads independently of FastAPI. Do not grant broad client writes or replace the backend's anon key with a service-role key.

**Attendance policy:** an event can accept check-in only from **15 minutes before** its scheduled start until **30 minutes after** its scheduled start (or earlier if the event ends). Organizers may choose a narrower interval, but neither manual nor RFID confirmation can exceed those boundaries. The fresh schema enforces configured windows with a table CHECK and enforces effective time bounds again when a device scans.\n\nLeaving changes `left_at`; it does not delete a participation. Rejoining reactivates the same user/event row and retains any arrival already recorded. Physical check-in and manual check-in share the same active-membership/window checks. First confirmation wins; duplicates preserve the first timestamp and method.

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

Use the organizer APIs to create an attendance-enabled event and assign the station. Use the admin enrollment API with the holder present. See [hardware setup](../hardware/README.md). Do not commit real keys, card UIDs or participant exports.

To revoke a station, disable its row or rotate its hash and update the physical device. Card UID hashing limits raw identifier exposure but is not strong authentication or anonymization.

## Existing installations

**Important for existing installations:** the new -15/+30-minute rule changes both a table constraint and device/attendance functions. The full `schema.sql` is only for an empty project; **do not apply it to an existing database**. Existing attendance schedules must be audited for out-of-range windows and a separate reviewed, backed-up migration prepared before enforcing the new constraint. No live migration was run.\n\nFor an installation already using this canonical schema, review and apply the narrow, non-destructive [20-hour chat-window migration](migrations/20261116_chat_window_20h.sql) using the Supabase SQL editor after taking a backup. It replaces only two existing chat functions; it does not reset any tables. This migration has not been run against a live project.

Do not run this baseline against an existing prototype as an upgrade. Export/back up its data and design a reviewed migration for the changed table/field/function names. The old schema remains in [Git history](../docs/CHANGELOG.md).

## Local rule checks

```sh
npm ci
npm test
```

Tests use PGlite's PostgreSQL engine with `auth.users`, `auth.uid()` and roles supplied as fixtures. Event timestamps are derived from a common clock instant to avoid flaky boundary cases at exactly +30 minutes. Negative tests also exercise manual scans before and after the allowed time window. They exercise actual SQL/RLS, not a mock rule implementation. Real Supabase Auth/PostgREST and concurrent-client checks are still required before deployment.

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
