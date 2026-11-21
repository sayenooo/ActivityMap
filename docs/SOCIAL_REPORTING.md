# ActivityMap Social 8.0 — private member reporting

Reports are submitted from a **verified member profile** inside an activity chat. The reporter selects Harassment, Spam, Unsafe behavior or Other and may add 500 characters of detail. The reported user is **not notified**; friendship and block status do not change. The API returns only `{"status":"submitted"}`.

## Staging installation and verification

1. Apply `database/updates/20261117_member_reports.sql` to the staging Supabase project, **after** the base schema and Social 7.0 SQL. Review the migration before applying it. Do **not** reset an existing database with `database/schema.sql`.
2. Deploy the updated feature branch to Render (auto-deploy is disabled). A Git commit alone does not update the running service.
3. In `backend/`, run `python -m pytest -q`. In `mobile/`, run `npm test` and `npm run typecheck`. Verify with two authenticated accounts in Expo Go.
4. Test user A reporting user B within an accessible group chat, a self-report rejection, unrelated UUID rejection, a repeated report (idempotent inside 24h), and the five-report daily cap.
5. Review report rows only with authorized backend or database administration. Do not expose reporter details to any client.

## Access and limitations

- The table has row-level security and no direct app-client policies. The narrow `SECURITY DEFINER` RPC derives the reporter from `auth.uid()`, validates current group-chat access and verifies the reported account is a current participant or organizer.
- Repeated reports against one person within the same activity in 24 hours return the same acknowledgement. A five-distinct-report 24-hour limit is serialized per reporter to discourage abuse.
- Reports are stored privately but **not automatically reviewed or acted on**. No moderator dashboard, staffed process, appeals procedure or retention/deletion schedule is implemented. These need explicit operational ownership before a public release.
- Reports work only while the relevant activity chat remains readable. Friend-only DMs and expired group chats are not in scope.
- The live SQL migration, Render deploy and end-to-end tests are **not** verified by the code commit.
