# ActivityMap — next MVP acceptance checks

## Baseline and recovery

- Last user-confirmed working iPhone build source:
  `backup/iphone-working-20261116` at commit
  `52682aa16a8addbe4a3dc13f612e27d8e734a59f`.
- New changes are on `feat/mobile-organizer-workflow-20261116`.
  Do **not** merge to `main` or ship an APK/iOS release before testing.
- Render staging API and Supabase staging stay unchanged by the current
  mobile-only navigation/profile iteration.

## Before opening Expo Go on the real iPhone

From `C:\Users\sayen\Documents\ActivityMap-demo`:

```bat
git status --short
git pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start_mobile_demo_windows.ps1 -SkipInstall -Port 8093
```

Watch for `Verified local Expo SDK 58.x.x`, passing TypeScript checks and
all mobile unit tests, then Metro URL `exp://<laptop-ip>:8093`. The
laptop and phone must reach one another or a tunnel must be used.

## Manual acceptance on iPhone

1. **Navigation:** Sign in. The four bottom tabs Explore, My Events,
   Organize and Profile are visible. Open each tab and return to Explore.
   The tab bar remains pinned to the bottom while scrolling.
2. **Profile:** The email is the same as the signed-in test account.
   Membership counts derive from actual participations; there is no
   editable-avatar claim. Sign out returns to the sign-in form.
3. **Explore:** Existing events load, map markers still open correct events,
   category chips narrow results, and All restores the full list.
   Free-text search works alongside categories. An empty search is handled.
4. **Organizer:** Create a test event starting within 14 days via
   DD.MM.YYYY and HH:mm fields; Save succeeds. Edit an event title without
   changing schedule; no unintended timestamp shift. Quick test starts in
   ten minutes and check-in opens within server policy.
5. **Join:** Sign in as a second test user, join an event, inspect
   My Events, then leave. Counts and membership refresh correctly.
6. **Chat:** Two test accounts can send/receive messages, names display
   their existing safe placeholders, timestamps use local time.
   Switching to Profile and back does not display stale conversations.
   Read-only mode disables sending at the scheduled closing time;
   do not bypass the 20-hour chat retention/visibility rules.
7. **Security:** Test a bad password, signing out during a network request,
   slow network reconnect and switching accounts; previous-account data
   must not leak between sessions.

## Remaining work, prioritized

**P0 — before external pilot**
- Verify Android and iOS device flows end to end with two test accounts.
- Verify the newly implemented Expo SecureStore session recovery on
  a real iPhone: sign-in → app relaunch should auto-restore; Sign out →
  relaunch should not restore. Access tokens remain memory-only and the
  refresh token is encrypted by the platform; this is not yet device-verified.
  Do not use plain AsyncStorage.
- Validate password reset, registration confirmation and Supabase's
  redirect URL in staging.
- Audit app permissions, Supabase RLS, organizer moderation, cancellation,
  notification privacy and account deletion path.
- Run the scheduled 20-hour post-event chat-closure acceptance test and
  verify device check-in on a real station.
- Resolve the Expo 58 `package-lock.json` drift by committing the
  **verified** lockfile produced on an internet-connected development
  machine; keep `npm ci` reproducible.

**P1 — usability and retention**
- Native iOS/Android date and time pickers, with locale and daylight-saving
  edge-case handling.
- Real account display names and safe per-user avatars in chat; never
  expose unrelated participants' emails.
- Unread-message states and push notifications, respecting notification
  consent and closed chats.
- Cleaner event cards, detail screen, filters, loading states and
  event/location suggestions.

**P2 — distribution**
- Proper Google Maps Android API key restrictions, standalone Android
  preview APK, and iOS test build through approved signing accounts.
- Privacy notice, terms, support contact, crash reporting and staged
  release checklist.

**Not yet claimed:** a production-ready app, successful physical RFID tests,
a signed standalone mobile build or validated security review.
