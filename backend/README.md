## Group chat replies (17 November 2026)

`POST /api/v1/activities/{activity_id}/messages` accepts an optional
`reply_to_id` UUID in addition to `content`. Without that field, the
original `send_message` RPC is called unchanged for compatibility. With it,
the backend uses `send_message_reply`, which verifies the caller's chat
access, writable state, message length, and **same-chat** target ownership
inside a database transaction. The database migration
`database/updates/20261117_chat_replies.sql` was applied to the staging
Supabase project on 17 November 2026; verify the Render service is running a
backend commit containing this route before testing reply sends. Adding the
database column alone does not update a running backend container.

# FastAPI backend

The canonical API uses Supabase Auth and PostgreSQL. Request models are in `app/schemas.py`, database/session helpers in `app/db.py`, and routes in `app/main.py`. Transactional rules are maintained once in [database/schema.sql](../database/schema.sql).

## Health and readiness

`GET /` provides a non-sensitive service index (API docs and health/readiness paths). `GET /health` is liveness only. `GET /ready` checks if the backend can perform an anonymous read-only Supabase activities query. A 503 indicates unconfigured or unreachable database, without disclosing connection details. On each service startup a bounded 12-second, read-only version of the same database query logs **`Supabase startup readiness: passed`** or **`unavailable`** without exception details. Startup success does not replace `/ready`, and no endpoint verifies authentication or the RFID station.

## Authentication sessions

Login returns short-lived access and rotating refresh tokens with `Cache-Control: no-store`; `POST /api/v1/auth/refresh` accepts `{\"refresh_token\":\"...\"}` and returns the next pair. Never log, store in source, or commit refresh tokens. Client sessions are currently memory-only. `GET /api/v1/me` returns only the authenticated caller's UUID for client-side 'You' and organizer display; it does not expose other profiles.

## Minimal group member directory

`GET /api/v1/activities/{activity_id}/members` requires a verified
Supabase session and invokes the
`public.activity_members(p_activity_id)` RPC using the caller's JWT.
The database checks current chat readability, including active
participation/organizer status, hidden events and the 20-hour chat
closure. Requests without access fail with 403. The endpoint returns
only `user_id`, `display_name` (up to 80 characters) and
`role` (`Organizer` or `Participant`), sets `Cache-Control: no-store`,
and does not expose email addresses or phone numbers.
The first 100 names are returned, organizer first. This is a limited
in-chat member list, not a public user search service.

The additive function has already been applied to staging as migration
`activitymap_chat_members_20261116`; see
[database notes](../database/README.md). Never use a service-role key
in the API just to read member data. Membership permissions belong
in the database RPC, not the caller's editable display name.

## Username or email sign-in

ActivityMap accepts either the user's verified email or a globally unique
`@username` with the same Supabase-managed password.
`POST /api/v1/auth/login` accepts `{"identifier":"@handle","password":"..."}`
and still accepts the legacy `{"email":"...","password":"..."}` shape.
A successful login returns the verified account's email alongside the
rotating session token pair; neither a nonexistent username nor an
incorrect password reveals an email.

For username inputs, the API calls `login_email_for_username` with a
random, server-side-only `USERNAME_LOOKUP_SECRET` held as an environment
variable in Render; the private DB has only its SHA-256 digest. The
function itself is SQL SECURITY DEFINER, but refuses access when the
secret is missing or incorrect. It does not grant public SELECT over
`auth.users` or `account_usernames`, and returns an email only to the
backend. Secret rotation must update the DB digest and the Render secret
together. Avoid logging RPC inputs or putting secrets in mobile bundles.

The additive migration `activitymap_username_login_20261116` creates
the unique handle table, signup trigger, private secret configuration,
and authenticated `claim_username`/`my_username` RPCs. Signups with
`username` claim a unique handle at user creation; older users may set
a username through `PUT /api/v1/me/username`. The `GET /api/v1/me`
response now includes `username` or null. The handle is never an
authorization credential; authenticated user IDs still decide all
membership, chat and organizer privileges.

## Password recovery on iPhone (Expo Go compatible)

An unauthenticated user can call `POST /api/v1/auth/forgot-password` with an
email address to request a Supabase Auth recovery link. Its response is always
generic and uses HTTP 202 to prevent email enumeration. The fixed redirect
origin is `https://activitymap-api-staging.onrender.com/auth/reset`; configure
that exact HTTPS URL in **Supabase → Authentication → URL Configuration →
Redirect URLs** before device testing.

The recovery email redirects to `GET /auth/reset`, a same-origin browser
form. The short-lived bearer token from Supabase's URL fragment is removed
immediately from the address bar and is not persisted. The browser submits
`POST /api/v1/auth/reset/complete` over HTTPS with the token and newly
chosen password; FastAPI forwards the *caller's* token only to
`/auth/v1/user` using the publishable key, and does not log or echo it.
The response disables caching and never returns credentials.
`GET /auth/password-reset.js` contains only static browser logic.

This first version implements Supabase's **implicit recovery flow** (a
`#type=recovery&access_token=...` fragment). It is not a PKCE code-exchange
handler; if the project's configured template uses a `?code=...` flow,
adapt the endpoint and tests accordingly. The backend Docker test stage
covers server contracts, not real email delivery. For complete acceptance,
test recovery with a dedicated throwaway account and ensure the old
password stops working.

**Remote push notifications are not enabled:** iPhone Expo Go cannot
receive remote push; standalone iOS development build and Apple APNs
credentials are prerequisites.

## Run locally

Use Python 3.12. From `backend/`:

```sh
python -m venv .venv
# Activate .venv for your shell.
python -m pip install -r requirements-dev.txt
```

Copy `.env.example` to `.env`, then enter the test project's `SUPABASE_URL` and public/anon key. The application never needs a service-role key. Follow [database setup](../database/README.md) before expecting data-backed routes to work.

```sh
python -m uvicorn app.main:app --env-file .env --reload --host 0.0.0.0
python -m pytest -q
```

Open `http://localhost:8000/docs` for the generated API forms, or `/openapi.json` for the contract. `/health` is liveness only. A real station demonstration needs reachable HTTPS; localhost/emulator addresses are not suitable for the ESP32.

## Deploy a shared HTTPS backend for Android and ESP32

The `backend/Dockerfile` now packages FastAPI in a non-root Python 3.12 container.
It is compatible with providers that build Dockerfiles and supply a public HTTPS
address (for example Render or Railway), but **no hosting service has been
deployed or billed by this repository change**.

1. Connect the **private** ActivityMap GitHub repository to your chosen host.
   Use the feature branch while testing, the service root directory `backend/`,
   and its Dockerfile. Ensure the hosted container runs on its provided `PORT`.
2. In the hosting dashboard set `SUPABASE_URL` and
   `SUPABASE_ANON_KEY` from `backend/.env.example` (these are for the isolated
   ActivityMap staging project). These are **public/publishable** credentials;
   do not use `service_role` or `sb_secret_` keys.
3. Verify `https://<your-host>/health` returns `{"status":"ok"}` and
   `https://<your-host>/ready` returns `{"status":"ready"}`. Readiness is
   a database reachability check, not evidence of a successful login.
4. In `mobile/.env`, set `EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL` to the
   **HTTPS origin only**, such as `https://your-service.example`. Do not
   append `/api/v1` — the app adds that prefix itself. Restart Expo.
5. Use the same HTTPS origin and the appropriate trusted CA in the ESP32
   firmware's untracked `config.h`; never disable certificate checks.

The Dockerfile now runs the FastAPI pytest suite in a required build stage; a failing test prevents deployment of the new image. Runtime remains a separate non-root Python image. **A passing Docker build does not prove Android, live authenticated flows or RFID hardware.**

The Dockerfile includes a liveness health probe on `/health`. Full Android
device, authentication, RLS and RFID verification are still required.
See [demo acceptance runbook](../docs/DEMO_RUNBOOK.md).

### Ready-to-review Render staging Blueprint

The repository includes [`render.yaml`](../render.yaml), configured for a
**free** Docker web-service instance in Singapore using the **feature branch**.
It uses `backend/Dockerfile`, checks `/health`, and leaves future automatic
deploys disabled. Applying the Blueprint is a separate action: the user must
select/confirm the Render workspace and approve its planned resources.

During approval, supply `SUPABASE_ANON_KEY` from the checked-in *public*
`backend/.env.example`. Render stores this as an environment variable;
it is intentionally not duplicated in `render.yaml`.
The Supabase project URL is already configured in the Blueprint.
After deployment, verify both `/health` and `/ready`. Do not report Android
or RFID as integrated until their separate acceptance tests pass.

## API groups

| Path under `/api/v1` | Purpose |
|---|---|
| `/auth/register`, `/auth/login` | Supabase Auth; login returns a bearer token |
| `/activities` | Discovery and publication |
| `/activities/{id}` | Read details / PUT full editable event fields |
| `/activities/{id}/state` | Organizer completes or cancels |
| `/activities/{id}/join` | POST Join / DELETE soft Leave |
| `/me/activities`, `/me/organized` | Joined / created event lists |
| `/activities/{id}/participation` | Current user's membership/arrival |
| `/activities/{id}/chat-access`, `/messages` | Participant chat status and messages |
| `/activities/{id}/attendance` | Organizer's full list |
| `/activities/{id}/attendance/{user_id}` | Organizer manual confirmation |
| `/stations`, `/stations/{id}/assignment` | Available station metadata / assignment |
| `/admin/cards`, `/admin/activities/{id}` | Supervised enrollment / hide inappropriate activity |
| `/hardware/assignment`, `/hardware/check-in` | Device assignment and RFID scan |

User operations require `Authorization: Bearer <access_token>`. Device operations require `X-Device-Key`; they do not use user sessions. In `/docs`, enter these headers on the operation you test. Use the Auth dashboard to identify the pilot account UUID for supervised pairing.

Errors reject unauthorized/stale/invalid requests without exposing SQL or secrets. Database/network failures return an error, never a fabricated attendance success. Session refresh, rate limiting and live Supabase end-to-end tests remain follow-up work; see [status](../docs/STATUS.md).
