# ActivityMap — v245 staging rollout (23 November 2026)

This checklist applies **only** to the existing Render web service
[`activitymap-api-staging`](https://dashboard.render.com/web/srv-dbtee7rm8hqs73amd8t0)
in the confirmed **My Workspace**. Never deploy to production by mistake.

## Verified facts (live connectors)

| Resource | Result |
| --- | --- |
| Supabase project | `ActivityMap`, ref `czledzfecigynsfnufny` |
| SQL migration | `activitymap_group_quick_heart_add_only_v245`, version `20261123053320`, **APPLIED** |
| Database RPC | `public.ensure_message_heart(uuid,uuid)` exists |
| Database permissions | `anon: no EXECUTE`; `authenticated: EXECUTE`; checks membership, same activity, nondeleted message |
| Database behavior | Shared advisory lock with legacy toggle; add-only upsert, never DELETE |
| Render service | `activitymap-api-staging`, id `srv-dbtee7rm8hqs73amd8t0` |
| Render backing repo | `sayenooo/ActivityMap` |
| Render linked branch | `feat/mobile-organizer-workflow-20261116` **(old)** |
| Render auto-deploy | **OFF** |
| Last live Render commit | `151945a85a3b60a39349e2476ca41690afc91a74` |
| Feature candidate | `aa4fc5394ec5833632b1da5a3f1ef0cc78e880fa` (includes v245 backend and read-only acceptance probe) |
| Draft review | [PR #58](https://github.com/sayenooo/ActivityMap/pull/58), not merged |

## One required dashboard action: deploy the exact feature commit

The connected Render tools can trigger *latest linked branch only* and cannot
select a commit or change an existing service's linked branch. **Do not use
`trigger_deploy` now:** it would rebuild the November 16 branch, not v245.

1. Open [the existing staging service](https://dashboard.render.com/web/srv-dbtee7rm8hqs73amd8t0) and select **Deploys**.
2. Choose **Manual Deploy → Deploy a specific commit**, not *Deploy latest commit*.
3. Enter commit `aa4fc5394ec5833632b1da5a3f1ef0cc78e880fa` from the connected ActivityMap repo and confirm the manual deploy. If Render cannot select that commit, **stop** rather than choosing a different branch/commit.
4. Check build logs: `backend/Dockerfile` intentionally runs Python test suite during the image build; if tests fail, the new build must not be marked live.
5. Verify the deployed SHA matches the chosen feature commit before opening the mobile demo.

This does not change Render's linked branch or enable auto-deploy. The previous
live deploy can be redeployed/rolled back if verification fails.

## Read-only API acceptance after deployment

From a checkout of the feature branch:

```powershell
python scripts/check_deployed_api.py --require-quick-heart-v245 --require-group-admin-v107
```

Expected: HTTP 200 on `/health`, `/ready`, public activities and OpenAPI;
HTTP 401 on anonymous private endpoints; OpenAPI contains both routes:

- `POST /api/v1/activities/{activity_id}/messages/reactions/quick-heart` (v245)
- `POST /api/v1/activities/{activity_id}/messages/reactions` (legacy toggle)

The check uses **GET only**, no credentials and no mutations. It cannot prove
authenticated Send/Reply, emoji correctness, network recovery or iPhone UX.
Complete those separate acceptance checks before distributing a QR.

## Explicit no-go signals

- New quick-heart OpenAPI path missing or the old toggle path missing
- Wrong deployed SHA, failing container tests, failing `/ready`, 401 leaks
- Authenticated quick ❤️ still behaves like toggle, repeated quick ❤️ removes it
- Group access missing, removed user can react, deleted message accepts reaction
- Concurrent Send/Reply loses an encrypted draft or duplicates messages
- Mobile tests/typecheck not validated on the actual candidate

GitHub Actions were failing with **zero executed steps** as of this checkpoint;
that is not evidence the code passes or fails. PR #58 stays Draft, `main`
untouched, and the Expo QR is deferred until a substantial accepted milestone.

References: [Render manual deploy docs](https://render.com/docs/deploys)
and [Supabase function security note](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).
