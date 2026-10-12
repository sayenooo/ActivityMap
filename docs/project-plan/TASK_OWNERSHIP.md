# ActivityMap — Task Ownership (Official Project Proposal)

**Basis:** Official team Project Proposal, page 1 and page 3 work distribution. The proposal lists three members; shared testing, integration and documentation apply to everyone.

| Team role | Team member | Ownership |
|---|---|---|
| Backend / System Architecture | Zhansaya | Python/FastAPI, REST API, service/business logic and integration |
| Database Engineer | Anna | Supabase PostgreSQL, schema design, RLS policies, persistence and database integration |
| Frontend / Security Engineer | Paul | React Native/Expo + TypeScript UI, Figma, frontend/API connection, authentication/authorization review and security tests |

## Work allocation (proposal-derived)
| Module | Backend/Architecture | Database | Security | Frontend/UI |
|---|---|---|---|---|
| Requirements and SRS | Lead/support | Support | Security requirements | UI requirements |
| Architecture and API | Lead | Support | Review | Integration |
| Database schema and Supabase | Support | Lead | Review | N/A |
| Auth and authorization | Implementation | Database support | Lead/review | UI integration |
| React Native UI and map | API support | Data support | Review | Lead |
| Join / Leave | Business rules/API | Persistence | Authorization review | Interface |
| My Activities | API | Queries | Review | Interface |
| Organizer functions | Backend logic | Persistence | Authorization review | Interface |
| Participant chat | Backend service | Message storage | Access control | Chat UI |
| Testing | Unit/API tests | DB integration | Security tests | UI tests |
| Documentation/presentation | Shared | Shared | Shared | Shared |

## Integration handshake
- FastAPI and React Native owners approve request/response contracts together.
- Supabase schema and RLS decisions are reviewed by the database, backend and security owners.
- Never assume RLS is active for requests made with a service-role key.
- Verify role, ownership, capacity and participant-only chat rules using negative tests.

See the official 13-week schedule in [PROJECT_SCHEDULE.md](PROJECT_SCHEDULE.md). Team responsibilities are as described in the uploaded Project Proposal; this file is a plan, not a record of individually completed tasks.
