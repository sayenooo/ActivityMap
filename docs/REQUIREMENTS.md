# ActivityMap requirements

**Candidate SRS — 29 November 2026.** The [15 October proposal](proposal/ActivityMap_Project_Proposal.pdf) remains the course baseline. This document updates the repository's earlier SRS to match the v300–v339 implemented candidate; it is not a fresh clause-by-clause audit of the original PDF. [Release evidence](RELEASE_CANDIDATE_V339.md) separates requirements from acceptance.

## Actors and system boundary

| Actor | Goal |
|---|---|
| Visitor | Browse discoverable campus activities |
| Participant | Sign in, join/leave, coordinate in chat and see their own arrival status |
| Organizer | A registered user managing their own event, registration, station and attendance |
| Administrator | Supervised test-card pairing and limited activity removal |
| Check-in station | External ESP32 device requesting its assignment and submitting RFID scans |

Map and chat are application features. FastAPI and Supabase are internal components of the ActivityMap system, not human use-case actors. Supabase Auth is the identity service used by the backend.

## Functional requirements and use cases

| ID | Requirement / primary use case | Verification |
|---|---|---|
| FR-01 | Register/sign in and maintain a basic profile | Auth and profile journey on Android |
| FR-02 | Discover activities by map location and category; inspect details | Map/category demonstration |
| FR-03 | Organizer publishes, edits, completes or cancels their own activity | Ownership and lifecycle checks |
| FR-04 | Join once, leave, and list joined activities; enforce capacity atomically | API/database checks; My Activities |
| FR-05 | Active participants and the organizer can read/write one event chat during its lifetime | Message and permission checks |
| FR-06 | An authorized team administrator links a compatible test card with its holder present | Supervised enrollment test |
| FR-07 | Organizer assigns the available shared station to an attendance-enabled event | Two-event station demonstration |
| FR-08 | Valid RFID scan records arrival and updates the app; organizer can confirm manually | Arrival, duplicate and invalid-scan checks |
| FR-09 | Organizer sees their full attendance list; participants see only their own record | RLS and authorization checks |
| FR-10 | Administrator can remove an inappropriate activity from discovery | Moderation authorization check |

## Business rules

| ID | Rule |
|---|---|
| BR-01 | New publication or changed start time must satisfy `now < start_at <= now + 14 days`; end follows start. Other edits do not republish an ongoing activity. |
| BR-02 | Join requires an ACTIVE, visible event, open registration, available capacity and a time strictly before scheduled start. Voluntary Leave also closes at scheduled start. |
| BR-03 | Duplicate active joins fail. Leaving sets `left_at`; it does not delete attendance. A rejoin reactivates that event membership without erasing its recorded arrival. |
| BR-04 | Completion ends registration, check-in and group chat access immediately. An ACTIVE event's chat closes at its scheduled end. |
| BR-05 | Cancellation ends registration, check-in and group chat access immediately. |
| BR-06 | Only active participants and the organizer have group chat access while the event is ACTIVE and before scheduled end. Expiration is checked on every request and database read; a scheduler is not required for access enforcement. |
| BR-07 | Attendance is optional per event. RFID and manual confirmation require active membership and an enabled check-in window ending no later than event end. |
| BR-08 | One station has one current assignment. Assignment to another event is allowed after the former event ends, completes, is cancelled or is removed. A stale event ID is rejected. |
| BR-09 | The first successful confirmation records timestamp/method. Repeated confirmation preserves the first record. |
| BR-10 | JOINED means registered; CHECKED_IN means recorded arrival. Missing check-in is unconfirmed attendance, with no automatic penalty or public score. |

## Quality and delivery constraints

- Target Android first; use React Native/Expo/TypeScript, FastAPI, Supabase Auth/PostgreSQL, and ESP32 C++ with RC522.
- Verify three test accounts and three cards across two sequential events with one real station.
- Measure card tap to visible app confirmation. Target at least 9 of 10 connected trials within five seconds; record actual results.
- A network/server failure must not show a new successful arrival. No offline queue is included. Manual confirmation also needs the backend and an open window.
- User JWTs preserve RLS. The station stores only its own revocable device secret, never a database/service-role key or user session.
- Card identifiers and full attendance lists are private. A card UID is not strong identity proof.
- OLED is optional. QR, BLE, offline sync, reliability scores and penalties are outside this pilot.

## Implemented extensions (candidate scope)

| ID | Requirement | Acceptance status |
|---|---|---|
| FR-11 | Save public activities and combine joined, organized and saved plans in a calendar; saved plans do not establish membership. | Mobile regression; device UI confirmed. |
| FR-12 | Accepted friends can exchange direct messages; blocking revokes private communication access. | Restored-lab HTTP and regression; comprehensive live two-account test pending. |
| FR-13 | Authorized group participants can reply, react and use supported media; moderation, pin and removal permissions are server enforced. | Restored-lab and regression evidence; full live media/role test pending. |
| FR-14 | Organizer can correct attendance with a reason and current revision, retaining a private audit trail. | Baseline database/API tests; physical station integration pending. |
| FR-15 | Users can inspect and unlink their own active card; administrator can revoke cards; station can be reused. | Baseline automated coverage; physical verification pending. |

The initial Android-first target is retained as a course planning constraint; the recorded physical UI evidence is iPhone Expo Go. Native Android runtime and app-store release are not claimed.
