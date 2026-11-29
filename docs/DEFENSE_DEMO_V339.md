# ActivityMap — defense demo v339

**Purpose:** a reproducible classroom demonstration of the accepted mobile candidate, not a claim of full acceptance.

## Before the defense

- Use the existing tested Windows checkout at mobile commit `83df5c804bea6d0dd82b3eed407d453ce60c43b5`; no new dependencies are required for the already-installed checkout.
- Have Expo Go, a charged iPhone, reliable Internet and an authorized email-based demo account ready. For a two-account demonstration, arrange an additional authorized test account; never use real users' private conversations.
- Open [health](https://activitymap-api-staging.onrender.com/health) and [readiness](https://activitymap-api-staging.onrender.com/ready) before the presentation. A successful readiness response does not certify authentication or hardware.
- Use a disposable event and innocuous test text. Do not expose passwords, session tokens, private user identifiers or raw RFID identifiers.
- If physical hardware is available, follow the [hardware procedure](../hardware/README.md) separately and record actual results. Do not present a manual arrival as a successful RFID scan.

## Start the accepted mobile build

From the already-installed Windows demo checkout, with the previous Expo process stopped:

```powershell
cd "$HOME\ActivityMap-Night-Review-64ae7d2\mobile"
git rev-parse HEAD
$env:EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL = "https://activitymap-api-staging.onrender.com"
npx expo start --clear --port 8099 --tunnel
```

Confirm HEAD is the accepted SHA (or a separately reviewed documentation-only descendant). Scan the actual Expo QR with the phone camera. For a new checkout, follow the root README instead.

## Suggested five-minute demo

| Time | Screen / action | Talking point |
|---|---|---|
| 0:00–0:35 | Explore, map/list and details | Discover actual nearby activities and inspect their venue and schedule. |
| 0:35–1:15 | My Events and calendar | Membership and saved plans are distinct; plan the day without inventing registrations. |
| 1:15–2:00 | Chats | Authorized group and private inboxes. If a supervised test conversation exists, show an actual message. |
| 2:00–3:05 | Organize | Publish a disposable future event and show the roster and attendance settings. |
| 3:05–3:35 | Profile | Account, friends, privacy and RFID card status. |
| 3:35–4:20 | Architecture | Expo mobile → HTTPS FastAPI → Supabase Auth/PostgreSQL/private storage. ESP32 is an external station actor. |
| 4:20–5:00 | Verification and limitations | Show the 4,675/4,675 local mobile test result and iPhone UI acceptance. Identify open live and hardware gates honestly. |

If two accounts are ready, demonstrate A creating an event, B joining before start and both opening its group chat. Do not claim this live sequence passed until performed. Cancel disposable test events when appropriate.

## Short English opening

“ActivityMap is a mobile-first platform for discovering activities and connecting people around shared plans. We combine map-based discovery, event registration, personal scheduling and authorized communication in one application. Organizers can manage their events and attendance, while the RFID station is designed as a separate physical integration.”

## Short English closing

“Our accepted mobile candidate passed all 4,675 automated mobile tests and TypeScript checking, and its interface was confirmed on iPhone through Expo Go. The staging backend is deployed. We distinguish these results from complete two-account and physical RFID acceptance, which require additional supervised testing.”

## Fallback

If the network or Expo tunnel fails, use genuine screenshots or a recording of the previously accepted build, clearly labeled as recorded evidence. If RFID is unavailable, explain the architecture and demonstrate manual attendance only if verified. Do not substitute simulated results for physical measurements.

See [release notes](RELEASE_NOTES_V339.md), [M343 checklist](FINAL_ACCEPTANCE_M343.md) and [technical documentation](README.md).
