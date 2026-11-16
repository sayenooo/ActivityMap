# ActivityMap staging: Supabase email confirmation on a phone

## Symptom

After a user taps **Confirm email address** in Supabase Auth email on
an iPhone, Safari says it cannot connect to `localhost`. This is unrelated
to Expo Go login, the Metro port, or the mobile SDK: Supabase Auth's default
**Site URL** still points at localhost. The verification can already have
succeeded before the browser fails to open the redirect.

## Fix the URL on the actual staging Supabase project (manual dashboard setting)

1. Open the [ActivityMap staging URL Configuration](https://supabase.com/dashboard/project/czledzfecigynsfnufny/auth/url-configuration).
   The project ref is `czledzfecigynsfnufny`.
2. In **Authentication → URL Configuration**, set **Site URL** to:
   `https://activitymap-api-staging.onrender.com/auth/confirmed`
   (do not use `localhost`, `172.16.109.2`, or `exp://`).
3. Save changes. Optionally add the exact same HTTPS address in
   **Redirect URLs** for future explicit email redirects.
4. Keep **Email confirmation enabled** under Authentication → Providers → Email.
   Do not bypass the verification requirement or use a secret/service-role
   key in the mobile app.
5. If an older email link has already been clicked, try **Sign in** in
   ActivityMap with that same email and password: Supabase's verify request may
   have succeeded even though the later redirect was unreachable. Do not
   repeatedly register with the same email to debug this.
6. For a *new* confirmation link, create a separate **test account** (or
   request a resend if the account is unconfirmed) and click the email link.
   Expect a page headed "Return to ActivityMap", then switch back to Expo Go
   and press **Sign in**. A page load alone is not proof of confirmed email.
7. If the email redirects somewhere else after changing the Site URL, check
   the Supabase email template for a hard-coded `localhost` or `{{ .SiteURL }}`
   / `{{ .RedirectTo }}` mismatch and verify which URLs were built into the
   specific email. Previously generated links may retain old redirect values.

**Important:** `/auth/confirmed` is a minimal static public landing page.
The email verification happens at Supabase `/auth/v1/verify`; the FastAPI
page does **not** receive, log, store, verify or reuse confirmation tokens.
Do not paste raw email confirmation links in chats or issue trackers: links
contain single-use verification credentials.

## Verification checklist

- `GET https://activitymap-api-staging.onrender.com/auth/confirmed` returns
  HTTP 200 with a generic return-to-app message, no secrets.
- The response has `Cache-Control: no-store` and
  `Referrer-Policy: no-referrer`.
- A newly generated email link opens the reachable HTTPS landing page.
- Sign in in ActivityMap succeeds using the verified test account.
- Supabase Site URL settings cannot be changed through the currently
  connected management actions, so these dashboard steps must be performed
  by a project administrator before the redirect issue is fully resolved.

Supabase reference: https://supabase.com/docs/guides/auth/redirect-urls
