# ActivityMap requirements

Revised 15 October 2026 to match the [proposal](proposal/ActivityMap_Project_Proposal.pdf). Requirements describe the target; [STATUS.md](STATUS.md) records implementation and verification separately.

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
| BR-01 | End must follow start; there is no limit on the chosen dates, at creation or edit. A closed event (ended, completed, cancelled or removed) cannot be edited. |
| BR-02 | Join is allowed before or during an event if registration is open, capacity remains, status is ACTIVE and scheduled end has not passed. |
| BR-03 | Duplicate active joins fail. Leaving sets `left_at`; it does not delete attendance. A rejoin reactivates that event membership without erasing its recorded arrival. |
| BR-04 | Normal completion ends registration/check-in. Chat remains accessible until scheduled end + 20 hours, even after early completion. |
| BR-05 | Cancellation ends registration/check-in immediately, displays a notice and allows read-only chat until cancellation + 20 hours. |
| BR-06 | Only active participants and the organizer have chat access. Expiration is checked on every request and database read; a scheduler is not required for access enforcement. |
| BR-07 | Attendance is optional per event. When enabled, both window bounds are required and opening precedes closing, with no other limit (the window may outlast event end). RFID and manual confirmation require active membership and a time inside the window. |
| BR-08 | One station has one current assignment. Assignment to another event is allowed after both the former event's end and its check-in close have passed, or once it is completed, cancelled or removed. A stale event ID is rejected. |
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
