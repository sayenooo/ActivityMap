# FastAPI backend

The canonical API uses Supabase Auth and PostgreSQL. Request models are in `app/schemas.py`, database/session helpers in `app/db.py`, and routes in `app/main.py`. Transactional rules are maintained once in [database/schema.sql](../database/schema.sql).

## Health and readiness

`GET /` provides a non-sensitive service index (API docs and health/readiness paths). `GET /health` is liveness only. `GET /ready` checks if the backend can perform an anonymous read-only Supabase activities query. A 503 indicates unconfigured or unreachable database, without disclosing connection details. On each service startup a bounded 12-second, read-only version of the same database query logs **`Supabase startup readiness: passed`** or **`unavailable`** without exception details. Startup success does not replace `/ready`, and no endpoint verifies authentication or the RFID station.

## Authentication sessions

Login returns short-lived access and rotating refresh tokens with `Cache-Control: no-store`; `POST /api/v1/auth/refresh` accepts `{\"refresh_token\":\"...\"}` and returns the next pair. Never log, store in source, or commit refresh tokens. Mobile access tokens remain memory-only; refresh tokens are encrypted in Expo SecureStore. `GET /api/v1/me` returns only the verified caller's UUID, display name and optional username; it does not expose other profiles.

## Email or @username authentication

Registration accepts `display_name` (visible nickname), `username` (unique lowercase
3–30 characters, letters/digits/underscores, first character a letter), a real
email address and password. The sign-up trigger reserves the username atomically.
For existing accounts, `PUT /api/v1/me/username` assigns/changes a handle without
a new account. `GET /api/v1/me` returns the owner's `username` alongside the
existing ID and display name.

`POST /api/v1/auth/login` accepts `{"identifier":"sayenooo","password":"..."}`,
`{"identifier":"@sayenooo","password":"..."}` or a normal email address.
Legacy clients can still submit `{"email":"user@example.org","password":"..."}`.
After successful password verification the API returns the canonical email
alongside tokens, so encrypted quick-account switching remains keyed by the
actual email instead of an arbitrary username. A Gmail address is an ordinary
email login, NOT Google OAuth.

Username login uses `public.login_email_for_username`, which can resolve a
username only with a separate high-entropy backend secret. Provision it as follows
**only in a protected SQL editor**, not in GitHub or Expo:

1. Generate a unique 64-character random value using
   `python -c "import secrets; print(secrets.token_hex(32))"`.
2. Set that exact string as `USERNAME_LOOKUP_SECRET` in the **backend's**
   secret environment variables (local `.env` or hosting provider).
3. In the same Supabase project, store only its SHA-256 using parameterized SQL
   or a private SQL-editor session:

```sql
insert into private.username_lookup_keys (id, sha256_hex)
values (true, encode(extensions.digest('REPLACE_WITH_NEW_64_CHAR_SECRET', 'sha256'), 'hex'))
on conflict (id) do update set sha256_hex = excluded.sha256_hex;
```

Delete any temporary copy of the secret after provisioning. Never place it in
mobile config, logs, source, issue comments or chat. The current pilot already
has the username database objects; do not rerun the
[additive username migration](../database/migrations/20261116_username_login.sql)
against it. Deployments without the matching backend secret can still sign in
by email, but username sign-in returns HTTP 503.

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
| `/auth/register`, `/auth/login` | Supabase Auth via email or @username; login returns verified account email and tokens |
| `/me`, `/me/username` | Own profile and unique username claim/edit |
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
