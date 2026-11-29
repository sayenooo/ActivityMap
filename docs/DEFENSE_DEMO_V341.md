# ActivityMap — final defense demo (Night Edition v341)

## 1. Preparation (before the class)

Use the working Windows checkout, not main or the older category prototype.
Keep the previously tested v339 checkout as a fallback. Verify that Expo Go
is compatible with the installed SDK and that the authorized demo account
can sign in. Prepare two test accounts only if the full join/chat walkthrough
will be demonstrated. Keep all credentials and private messages off screen.

```powershell
cd "$HOME\ActivityMap-Night-Categories"
git status --short
git rev-parse HEAD
cd mobile
npm run typecheck
if ($LASTEXITCODE -ne 0) { throw 'TypeScript failed' }
npm test
if ($LASTEXITCODE -ne 0) { throw 'Mobile tests failed' }
$env:EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL = "https://activitymap-api-staging.onrender.com"
npx expo start --clear --port 8101 --tunnel
```

Use the existing working dependency installation; do not automatically
regenerate the lockfile or force upgrades immediately before presenting.
Check [API health](https://activitymap-api-staging.onrender.com/health)
and [readiness](https://activitymap-api-staging.onrender.com/ready).
Scan the actual QR with iPhone camera.

## 2. Five-minute presentation (English)

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:30 | Explore home | ActivityMap helps students discover activities and meet people through shared interests. |
| 0:30–1:20 | All Activities, select category, map and details | Eleven categories remain visible even when empty. Counts reflect real discoverable events. A category filter applies to both the list and map. |
| 1:20–2:00 | Event details and My Events | Participants review time, location and registration before joining. Their actual memberships appear in My Events and Calendar. |
| 2:00–2:40 | Chats | Group chat access follows event membership and lifecycle; direct messages require accepted friendship. Show a consented test conversation. |
| 2:40–3:30 | Organize: Basics, When & where, Review | Select a category, optionally enter a custom category, choose time and location, and review before publishing. Show attendance options. |
| 3:30–3:55 | Profile | Account, friends, privacy and card status in the same Night Edition interface. |
| 3:55–4:35 | Architecture diagram in root README | Expo and TypeScript client, HTTPS FastAPI, Supabase Auth/PostgreSQL and private storage. ESP32/RC522 is a separate hardware actor. |
| 4:35–5:00 | Release evidence | 4,683 automated tests passed before the dependency update; Android Metro export succeeded afterwards and the updated app launched in Expo Go on iPhone. Full live and hardware acceptance remain separate. |

## 3. Optional live scenario (rehearse first)

Use an isolated authorized test backend and disposable events. Organizer A
creates a future Study event; Participant B filters Study, opens details and
joins before start; both open the authorized group conversation. Show calendar
and organizer roster, then clean up the disposable event. Never seed the
shared staging database without explicit permission. If no safe fixture or
second account is ready, use read-only navigation and the unpublished event
preview. Do not say a join or message succeeded if it was not executed.

## 4. Opening

“ActivityMap is a mobile-first platform that helps students discover local
activities, organize events and connect with people who share their interests.
Our Night Edition combines map-based discovery, personal scheduling and
authorized communication in a consistent mobile interface.”

## 5. Closing

“Our latest candidate passed 4,683 automated mobile tests and TypeScript
checking before the Expo compatibility update. The Android JavaScript export
then succeeded, and the app was launched on iPhone through Expo Go. We
distinguish these results from full live two-account and physical RFID
acceptance.”

## 6. Fallback and screenshot capture

Capture genuine screenshots from the working iPhone: Explore with categories,
filtered map, event details, My Events/calendar, Chats, category picker and
Profile. Mask email, private messages, identifiers and QR/token values.
Store only sanitized screenshots in `docs/screenshots/v341/` when available;
no placeholder images are represented as proof. If network fails, show
those screenshots or a genuine recording and label it as recorded evidence.
If the v341 checkout fails, use the previously verified v339 snapshot and
identify the version explicitly. Manual arrival is not a physical RFID scan.

[Candidate record](RELEASE_CANDIDATE_V341.md) · [Technical documentation](README.md)
· [Defense Q&A (v339 baseline)](DEFENSE_QA_V339.md).
