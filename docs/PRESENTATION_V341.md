# ActivityMap — Final Presentation (v341)

Software Engineering · Fall 2026 · Night Edition

This is the repository's presentation outline, accompanying the separately delivered editable 14-slide PowerPoint. The binary PPTX is not committed here. See the [defense walkthrough](DEFENSE_DEMO_V341.md) for the live demo and [verification record](RELEASE_CANDIDATE_V341.md) for evidence.

| # | Slide | Main message |
|---|---|---|
| 01 | ActivityMap | Discover activities. Join people. Make plans together. |
| 02 | Why ActivityMap? | Connect discovery, coordination and attendance in one campus workflow. |
| 03 | Five connected modules | Explore, My Events, Chats, Organize, Profile. |
| 04 | Discover & plan | Eleven persistent categories, exact filters, activity details and calendar. |
| 05 | Create in three steps | Basics, When & where, Review; server-confirmed publication. |
| 06 | Coordinate with the right people | Membership-gated group chat, friendship-gated direct messages. |
| 07 | UML use-case overview | Visitor, participant, organizer, administrator and station actor. |
| 08 | Architecture & trust boundaries | Expo / TypeScript, FastAPI on Render, Supabase Auth/PostgreSQL and private storage. |
| 09 | UML sequence: join → chat | Transactional eligibility/capacity checks and separate chat authorization. |
| 10 | Logical ERD | Core activity, membership, user, chat, message and card-link relationships. |
| 11 | RFID pilot workflow | Assignment, card read, validation, atomic check-in, status update. Physical target not measured. |
| 12 | Iterative delivery plan | Thirteen-week proposal plan and Git review workflow. |
| 13 | Verification | 4,683/4,683 tests before Expo update; Android Metro export after update; iPhone launch confirmed. |
| 14 | Live demo & closing | Current candidate walkthrough and remaining acceptance gates. |

The deck uses original iPhone captures, not the AI-edited fictional-data previews. These captures establish visible UI only, not real-user adoption or full end-to-end acceptance. Post-update regression, hosted CI, live two-account acceptance and physical RFID acceptance remain open.

## Reference documents

- [Requirements](REQUIREMENTS.md)
- [Architecture and UML](ARCHITECTURE.md)
- [Logical ERD](DATA_MODEL_V339.md)
- [Course plan](PLAN.md)
- [Release candidate evidence](RELEASE_CANDIDATE_V341.md)
- [Defense demo](DEFENSE_DEMO_V341.md)
