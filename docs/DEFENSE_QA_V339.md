# ActivityMap — defense questions and answers

Prepared for the Night Edition v339 demo candidate. These are concise English practice answers, not a record of new tests. Adapt the team contribution answer to the actual agreed division of work.

## Product and scope

**1. What problem does ActivityMap solve?**

Students often discover activities through scattered messages and have to coordinate registration, communication and attendance separately. ActivityMap combines these workflows around a single activity.

**2. What is the main difference from a messaging app?**

The activity is the central entity. Discovery, registration, a personal calendar, membership-based communication and attendance are linked to the event lifecycle. Messaging is one part of that workflow.

**3. Who are the system actors?**

Visitors browse public activities. Participants register and communicate. Organizers manage their own events and attendance. Administrators handle limited moderation and supervised card enrollment. An RFID station is an external device actor.

## Architecture and database

**4. Why React Native and Expo?**

They allow us to develop a shared TypeScript mobile application for iOS and Android. Expo Go supports rapid classroom testing. We verified the interface on an iPhone; native store builds are a separate step.

**5. Why FastAPI and Supabase together?**

FastAPI provides our application-specific HTTP contract, validation and error handling. Supabase provides authentication, PostgreSQL and private storage. PostgreSQL transactions and restricted RPCs enforce sensitive business rules. The API forwards the caller's identity rather than trusting a client-supplied user ID.

**6. How do you prevent an event from exceeding capacity?**

Joining is performed through a database transaction that locks the event row, checks the event state, registration, time and remaining capacity, and then creates or reactivates membership. A unique user-event key prevents duplicate membership records.

**7. What happens when an event ends?**

The candidate allows voluntary joining and leaving only before the scheduled start. Group chat access requires an active, visible event before its scheduled end and an eligible user. Cancellation or completion closes access immediately. Attendance follows a separate configured window.

**8. How do you distinguish registration from attendance?**

A participation row represents membership. Its attendance status and check-in fields represent recorded arrival. Joining an event does not prove that the person attended. A correction requires the organizer's authorization and a reason and is recorded in the audit trail.

## Security and communication

**9. How is private data protected?**

We use authenticated requests, server-side authorization, PostgreSQL row-level security and restricted RPCs. The staging metadata check found RLS enabled on all 19 public tables and two private application storage buckets. Those checks do not establish that every policy is flawless; role-specific tests are also necessary.

**10. Can an outsider read a group chat?**

The backend and database check eligible membership or organizer ownership, event status and expiry. Hiding a button in the UI is not the security mechanism. Earlier restored-lab tests covered access denial and revocation; a full live multi-account walkthrough remains open.

**11. Are messages delivered in real time?**

The current app refreshes messages and notifications by foreground polling. We do not claim WebSocket delivery or push notifications when the app is closed. Those would require additional implementation and verification.

**12. Why use private storage?**

Media and profile photos should not be publicly accessible just because someone knows a path. Authorized endpoints and short-lived links restrict access. Media byte transfer was tested in the restored lab, but complete iPhone media playback acceptance remains pending.

## RFID

**13. How does the RFID station work?**

The ESP32 reads a compatible card through the RC522 reader. It obtains its current activity assignment and submits the scan through HTTPS using a station credential. The backend checks the device, assignment, card mapping, membership and check-in window before recording arrival.

**14. What if the card is scanned twice or the network fails?**

A duplicate scan preserves the first confirmed arrival instead of creating a second record. Network failure must not display a new success. The organizer can use authorized manual confirmation within the allowed window when connectivity is restored.

**15. Is the physical RFID integration complete?**

The firmware, API, database and mobile management interfaces are implemented in the candidate. Earlier automated and restored-lab tests support the software path. Actual compile/flash, physical reader tests, assignment reuse and latency measurements remain unconfirmed. We do not present a manual check-in as a physical RFID result.

## Verification and limitations

**16. What does 4,675 out of 4,675 mean?**

All automated mobile test cases passed in the local Windows run at commit 83df5c8, with zero failures or skipped tests. TypeScript also passed. These include unit and source-level regression checks, not 4,675 physical end-to-end tests.

**17. Why is GitHub Actions failing if local tests pass?**

The observed workflow jobs failed without recorded runner steps. The exact cause is not established. We therefore report the independent local results and do not claim a successful CI run.

**18. Is ActivityMap ready for production?**

It is an Expo Go demo release candidate with a deployed staging backend, verified local mobile regression and user-confirmed iPhone interface. Full live multi-account acceptance, physical RFID verification and native release readiness remain open.

**19. What would you improve next?**

First close the remaining acceptance gates, especially real two-account workflows, device media and physical RFID. Then resolve CI reproducibility and evaluate native builds, performance and delivery infrastructure.

**20. What was your personal contribution?**

Describe the components you actually implemented or reviewed, the specific technical decisions you made and the tests you performed. Refer to the team's agreed work allocation and Git history; do not present proposed roles as verified individual contributions.

## Evidence to keep ready

- [Test report and accepted source](RELEASE_CANDIDATE_V339.md)
- [Final acceptance record](FINAL_ACCEPTANCE_M343.md)
- [System architecture](ARCHITECTURE.md)
- [Logical ERD](DATA_MODEL_V339.md)
- [RFID procedure](../hardware/README.md)
- [Defense runbook](DEFENSE_DEMO_V339.md)
