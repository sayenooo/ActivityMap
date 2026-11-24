# ActivityMap Direct — chat milestone acceptance gate (v275)

**Date:** 23 November 2026  
**Development PR:** [Draft #58](https://github.com/sayenooo/ActivityMap/pull/58)  
**Branch:** `feat/telegram-inspired-chat-v178-20261122` (do not merge to `main` yet)

## Decision

**Not yet ready for an Expo QR or release acceptance.** Source-level and isolated pure-handler tests do not replace a complete strict Expo build, native keyboard/menu interactions, backend checks or account-switch acceptance.

The Instagram Direct-inspired experience should remain original ActivityMap design. Keep the existing event-group responsibilities and privacy/authorization rules.

## Gate A — reproducible validation on the exact feature branch

- [ ] GitHub Actions Mobile, API and Database jobs **start real runners**, execute steps and pass. Prior runs ended before assignment (`runner_id=0`, `steps=[]`); failure here is **not** evidence of an application compile failure.
- [ ] Preserve the existing user's organizer-workflow checkout and local modifications. Use a separate Git worktree for this feature, or explicitly reconcile all dirty files before a checkout.
- [ ] Check out **the latest commit of the PR branch**, not an old organizer/main branch. Record `git branch --show-current`, `git rev-parse --short=12 HEAD`, and `git status --short`.
- [ ] On Windows with Node 22 and npm 10, run from the chat feature worktree root: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify_windows.ps1 -MobileOnly -RequireChatBranchV271 -CheckExpoBundle`.
- [ ] The Windows script must pass its dependency-free `node scripts/check_mobile_test_syntax.cjs` gate **before** npm install, then Expo SDK/dependency check, strict `npm run typecheck`, and complete `npm test`.
- [ ] Run the Windows mobile gate **including a Metro JavaScript bundle** on the exact PR HEAD:
  `powershell -NoProfile -ExecutionPolicy Bypass -File .\\scripts\\verify_windows.ps1 -MobileOnly -RequireChatBranchV271 -CheckExpoBundle`.
  This performs `node --check` on all mobile tests, locked Expo dependencies, strict TypeScript, the entire mobile test suite, Expo dependency alignment and `npx --no-install expo export --platform android` with a temporary output directory that is cleaned up. **No QR is generated.** Android Metro export is **not** a native binary build or iPhone QA.
- [ ] Run API and database tests through the full `verify_windows.ps1` mode or CI when the environment is ready.
- [ ] Report explicit run logs, counts, exact Git SHA and any warnings. Do not convert skipped TSX parsing checks or a runner-allocation failure into PASS.

### Safe independent Windows checkout (only when beginning device acceptance)

These commands **do not change the user's existing branch or stash**. They require a free worktree directory and that the named local branch does not already exist.

```cmd
cd /d C:\Users\sayen\Documents\ActivityMap-demo
git status --short
git fetch origin
git worktree add -b feat/telegram-inspired-chat-v178-20261122 C:\Users\sayen\Documents\ActivityMap-chat-milestone origin/feat/telegram-inspired-chat-v178-20261122
cd /d C:\Users\sayen\Documents\ActivityMap-chat-milestone
git branch --show-current
git rev-parse --short=12 HEAD
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify_windows.ps1 -MobileOnly -RequireChatBranchV271 -CheckExpoBundle
```

If Git reports that the worktree or local branch already exists, **inspect it first**; do not force/reset/delete it.

## Gate B — native messaging QA (real device)

Use **two test accounts**, and at least two different peers plus one event group. No production-user data or real private messages are needed.

- [ ] Open direct inbox, switch A → B → A, return via back button, and confirm only the correct participant and messages appear.
- [ ] Send ordinary text twice quickly; observe one optimistic bubble per deliberate send, correct eventual success/failure state, no double-send from one tap.
- [ ] Send a Reply in private and group chats; verify the specific parent ID, preview, jump to original and back-to-writing; test deleted/missing parent.
- [ ] Edit own message, Save, Cancel, start a second Edit before the first network result, and confirm keyboard focus/draft ownership; no stale Save ACK may close the newer editor.
- [ ] With Edit active, Swipe to Reply and open Reply in a context menu: existing unsaved Edit must not disappear.
- [ ] Keep multiline text visible above the iOS/Android keyboard; blur/reopen; verify Send does not accidentally dismiss keyboard or hide text.
- [ ] Fail a send (offline/timeout) and show **Not confirmed**. Do **not** automatically retry ambiguous POSTs; keep Restore and Copy distinct.
- [ ] Try Restore while a newer draft, Edit, or Reply is active: preserve the existing composer; use Copy or a disabled Restore.
- [ ] Delete the original of a failed Reply: never silently convert it to an ordinary message.
- [ ] Test failed outbox Copy/Dismiss and earlier-unsent notice after switching peer/account and when backgrounded: old callbacks must do nothing.
- [ ] **Token-only change with the same user + same peer:** previous session's optimistic bubbles and earlier-unsent notice must be hidden immediately and cleared, even before effects finish. Then verify sending works in the new authenticated session.
- [ ] Navigate A → B → A while an old send is pending; an old success/failure must not clear the new session's draft or reinsert old outbox rows.
- [ ] Verify group attachment preflight, gallery, stickers/GIF where available, Copy/Forward, six reactions, block/unblock, unread badges and chat entry from My Events. Record backend-limited behavior as a blocker rather than pretending unsupported actions work.
- [ ] Screen-reader labels, contrast, dynamic text and touch targets acceptable for composer, Reply/Edit actions, latest button and failed message actions.

## Gate C — release decision

**PASS only when** Gate A produces actual complete logs, Gate B passes on a real phone with test accounts, and no P0/P1 privacy, cross-account, send duplication, draft loss or confusing false-delivery bug remains.

**Blockers as of v275:**
1. GitHub-hosted CI has been failing before runners are assigned. Root cause not yet confirmed.
2. Full mobile TypeScript / all npm tests / Metro bundle have not been confirmed on the exact PR HEAD.
3. iPhone/Android native keyboard, modal, media and token-refresh behavior have not been accepted on-device.

**Workflow policy:** keep PR #58 in Draft; do not merge/deploy or ask the user to scan a QR after each small commit. Prepare one milestone QR only when the broad visual/native checkpoint is worth their review.
