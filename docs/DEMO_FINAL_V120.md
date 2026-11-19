# ActivityMap v120 — final mobile demo and readiness runbook

**19 November 2026** · Branch: `feat/mobile-organizer-workflow-20261116` · [PR #2 (Draft)](https://github.com/sayenooo/ActivityMap/pull/2)

This is a reproducible **acceptance plan**, not proof that the phone scenarios passed. Use only authorized test accounts and test-only events. Never expose passwords, JWTs, API keys, private messages, or `mobile/.env` contents in logs, screenshots or PR comments.

## 1. Verified baseline

| Area | Verified | Remaining |
|---|---|---|
| GitHub mobile | v119.1, commit `709a068`; invalid date fixture fixed | Re-run full mobile suite |
| Render staging | LIVE at backend `151945a` (v117); v107 moderator API routes present | Authenticated two-account role tests |
| Supabase | Healthy; v107 moderator migration applied | Verify real multi-account RLS |
| Backend pytest | 203 passed in Render v117 build | Staging E2E |
| Mobile tests | Last full Windows log: 1822 pass, 1 fail *before* v119.1 fixture fix | Zero-failure recheck **not yet confirmed** |
| Expo dependencies | Manifest requires 58, **committed lockfile still 57** | Regenerate and commit lockfile |
| GitHub Actions | Runner never allocated; 0 job steps | Restore runner allocation |

## 2. Windows dependency and build gate

Node.js **22** and npm must be accessible on PATH. Reopen CMD after installing/updating Node. If installed at `C:\Program Files\nodejs`, check PATH before reinstalling.

```bat
cd /d C:\path\to\ActivityMap-demo
git pull --ff-only origin feat/mobile-organizer-workflow-20261116
node -v
npm -v
node scripts\verify_mobile_lockfile_v120.cjs
cd mobile
npm install --no-audit --no-fund
npx expo install --fix --npm
npm ci --no-audit --no-fund
npm run typecheck
npm test
cd ..
node scripts\verify_mobile_lockfile_v120.cjs --strict
git status --short
```

Commit the **npm-generated** `mobile/package-lock.json` if changed. Do **not** manually edit version numbers inside the lockfile. The v120 verifier is offline and read-only; `--strict` exits nonzero if the lockfile remains out of sync. Installing dependencies does require access to the npm Registry.

## 3. Credential-free staging API probe

```bat
cd /d C:\path\to\ActivityMap-demo
python scripts\check_deployed_api.py --require-group-admin-v107
```

The script checks readiness, public discovery, private endpoint 401 responses, and required moderation routes in OpenAPI. This checks *route presence* and reachability, **not authenticated role correctness**. Do not run destructive tests against shared staging.

## 4. iPhone and two-account acceptance

Use deliberately created **Organizer A** and **Participant B** test accounts; a nonparticipant C is useful for negative authorization checks. All writes below should use test-only activities.

| ID | Action | Expected | Result |
|---|---|---|---|
| D01 | Open a fresh Expo Go QR on port 8093 | SDK 58 compatible, no stale Metro bundle | ☐ |
| D02 | Sign in using email or username | Same intended server-verified account | ☐ |
| D03 | Switch A → B → A | No account crossover in messages, favorites, drafts or badges | ☐ |
| D04 | A creates an event using the date/time picker and map | Valid event within 14-day publication window | ☐ |
| D05 | B searches Explore, uses Map and opens Details | Same server event and actual pin | ☐ |
| D06 | B joins; My Events → Chat | Chat visible after authenticated access check | ☐ |
| D07 | B sends and A replies/reacts | Exactly one server-confirmed message per Send | ☐ |
| D08 | Disable/re-enable network in the open chat | Existing history read-only during outage; Retry now rechecks | ☐ |
| D09 | A promotes joined B to admin | Organizer-only action succeeds; role confirmed by server | ☐ |
| D10 | B admin moderates within scope; non-admin C attempts action | Allowed succeeds; unauthorized denied | ☐ |
| D11 | A removes B; B tries to rejoin; A allows rejoin | No automatic membership restore; permission respected | ☐ |
| D12 | B leaves an ordinary test activity | B loses private group chat access | ☐ |
| D13 | Calendar / Today / Up Next | Real authenticated schedule; saved-only events have no chat rights | ☐ |
| D14 | Accepted-friend DM, reply, edit, block/unblock | Authorized state changes only | ☐ |
| D15 | Cancelled and completed test chats | Close at cancelled_at/end_at +20h, with read-only cancellation | ☐ |
| D16 | Back from Chats, My Events, Calendar and Organizer | Returns to correct origin, without unwanted Explore detour | ☐ |

**Test order matters:** Complete D09–D11 before leaving the event in D12, or use separate test events. Do not cancel real participants' events or manipulate a shared staging database merely to test the cutoff. Boundary arithmetic is covered by unit tests; full +20-hour device expiry may need an existing test-only expired fixture.

## 5. Security and UI checklist

- Keep JWTs, service keys and personal/private content out of GitHub, screenshots and terminal logs.
- Enforce authorization server-side using caller JWT and PostgreSQL RLS.
- Verify unknown users cannot see private member directories or group history.
- A temporary HTTP 503 must not clear known message history or enable writes.
- Check keyboard, tap targets, chat scroll, send duplication and date/time picker on iPhone 12 mini-sized screens.
- Test media picker with ordinary test-only photo/video files, not private personal photos.
- Hardware RFID station acceptance is **separate**; Expo Go tests do not demonstrate ESP32/RFID operation.

## 6. Sign-off

**READY FOR MOBILE DEMO** requires: regenerated, checked-in SDK 58 lockfile; passing typecheck and full mobile tests; staging API probe; physical phone demonstration; and completed A/B authorization walkthrough.

**READY TO MERGE PR #2** additionally requires runnable GitHub Actions jobs, review of changes/migrations, and explicit decision on remaining security and operational risks.

This document does **not** claim production readiness, native push delivery, app-store publication, or physical RFID acceptance.
