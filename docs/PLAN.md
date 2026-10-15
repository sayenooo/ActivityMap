# Course plan and work allocation

Based on the [15 October proposal](proposal/ActivityMap_Project_Proposal.pdf). Course weeks are planning milestones, not claims of completed work. At the next team session, map remaining items to actual submission dates.

## Iterative development

Build one complete journey, demonstrate it, collect team/instructor feedback, then refine it. Run the first card-to-backend experiment before optional interface polish so equipment, Wi-Fi and compatibility issues appear early.

## Proposed responsibilities

| Lead | Owned work | Support |
|---|---|---|
| Zhansaya | FastAPI, architecture, participation/attendance rules, API tests | Station API contract and database integration |
| Anna | Database/RLS, card enrollment data, limited ESP32 firmware and assembly | Pair with Zhansaya for the first card-to-backend connection |
| Paul | Mobile map, event screens, My Activities, participant chat and attendance screens | Mobile acceptance; security review with the team |
| Whole team | Integration, security checks, documentation and demonstration | Confirm the split and remaining effort before treating it as agreed |

## Thirteen-week schedule

| Week | Work and checkpoint |
|---|---|
| 1–3 | Problem, team roles, actors, requirements and MVP boundaries |
| 4–6 | Estimates, WBS, system/data models, UI mockups and repository workflow |
| 7 | Confirm kit/budget, read one test card, verify map and reachable HTTPS API from app and station |
| 8 | Creation, discovery, Join, My Activities and basic participant chat as one journey |
| 9 | Supervised enrollment, station assignment and working card-to-app check-in |
| 10 | Access control, duplicate/invalid requests and station reassignment |
| 11 | Organizer UI/confirmation, attendance views, cancellation/chat expiry and limited moderation |
| 12 | Integration and acceptance tests; measure delays and fix failures |
| 13 | Regression checks, final app/station, documentation and demonstration |

## Work breakdown structure

| Work package | Deliverable | Dependency |
|---|---|---|
| WP-01 Requirements/design | SRS, actors, models, prototype scope | Proposal |
| WP-02 Foundation | Supabase Auth/schema, API, Android map, demo network | WP-01 |
| WP-03 Participation/chat | Discovery → Join → My Activities → text chat; lifecycle rules | WP-02 |
| WP-04 Station | Equipment, first read, TLS connection | WP-02; start early |
| WP-05 Attendance | Enrollment, assignment, RFID/manual confirmation, private views | WP-03 + WP-04 |
| WP-06 Organizer/admin | Mobile management UI, profile completion, moderation | WP-03 + WP-05 |
| WP-07 Verification/delivery | Negative tests, timing sheet, documentation and demonstration | All core packages |

## Effort and equipment assumptions

The earlier course estimate used **5 KLOC** with Basic COCOMO Organic:
`effort = 2.4 × KLOC^1.05 ≈ 13.01 person-months`,
`duration = 2.5 × effort^0.38 ≈ 6.63 months`,
`average staff ≈ 1.96`.
These are historical illustrative assumptions, not a validated forecast for the revised app and firmware. Estimate remaining work by package and available team hours after the first integration; do not equate 13 person-months with a 13-week schedule.

The proposal allows **KRW 50,000** for one basic ESP32/RC522 kit, three compatible test cards, wiring, prototyping board and delivery, with laptop USB power. This is a planning allowance, not a purchase quote. Anna confirms current availability, the full quote or a laboratory loan. OLED is optional. The supplier reference and check date are in the proposal; no purchase has been made by this repository update.

## Immediate next session

1. Anna confirms equipment/loan, card quantity and first reader result.
2. Zhansaya makes the HTTPS API reachable from the demonstration network and checks its contract with Anna.
3. Paul verifies the Android map and login-to-Join-to-chat journey.
4. The team confirms responsibilities, dates and remaining effort; record evidence in [STATUS.md](STATUS.md).

If time is tight, defer OLED and visual refinements first. Map discovery, Join, participant chat and functioning hardware integration remain delivery priorities.

## Working in Git

Use a short-lived branch for each feature/fix, include its test result in the pull request, then merge. Keep local `.env` and `config.h` files untracked. Change the API, database and calling client together when a contract changes. Do not treat tests with mocks as proof of a live deployment.
