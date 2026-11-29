# API reference — Night Edition v339
Source: `backend/app/main.py`, candidate source `83df5c8`. This is a categorized endpoint index, not a substitute for generated request/response schemas. [Live OpenAPI UI](https://activitymap-api-staging.onrender.com/docs) · [OpenAPI JSON](https://activitymap-api-staging.onrender.com/openapi.json).

All paths below use `/api/v1` unless shown otherwise. Public browsing uses a restricted anonymous context; private user calls require a bearer session, and station requests use the provisioned device credential. Authorization is checked by the server, including the database RPC. Never expose tokens or device secrets in a demo.

| Method | Path | Purpose |
|---|---|---|
| GET | /health, /ready (root-level) | Liveness and database-read readiness, respectively |
| POST | /auth/register, /auth/login, /auth/refresh | Account/session lifecycle |
| POST | /auth/forgot-password, /auth/reset/complete | Recovery flow |
| GET | /activities, /activities/{activity_id} | Discover / inspect visible activities |
| POST | /activities | Publish event |
| PUT | /activities/{activity_id} | Owner edits event |
| PATCH | /activities/{activity_id}/state | Owner lifecycle transition |
| POST / DELETE | /activities/{activity_id}/join | Join / voluntary leave |
| GET | /activities/{activity_id}/participation | Own membership/arrival |
| GET | /me/activities, /me/organized | Joined and owned activities |
| GET / PUT | /me | Identity/profile operations |
| PUT | /me/username | Claim username |
| GET / PUT | /me/social-profile | Own social profile |
| GET / POST / DELETE | /me/avatar | Own private avatar |
| GET | /me/favorite-activities | Saved public activities |
| POST | /me/favorite-activities/{activity_id}/toggle | Toggle favorite |
| GET | /activities/{activity_id}/chat-access | Authorized chat metadata |
| GET / POST | /activities/{activity_id}/messages | Group history / send |
| PATCH / DELETE | /activities/{activity_id}/messages/{message_id} | Authorized edit / deletion |
| POST | /activities/{activity_id}/messages/reactions | Group reactions |
| POST | /activities/{activity_id}/pinned | Authorized pin action |
| GET / PUT | /activities/{activity_id}/group-settings | Group settings |
| GET | /activities/{activity_id}/members | Authorized roster of chat members |
| PUT | /activities/{activity_id}/members/{member_id}/admin | Delegation |
| DELETE | /activities/{activity_id}/members/{member_id} | Authorized removal |
| POST | /activities/{activity_id}/members/{member_id}/allow-rejoin | Restore eligibility |
| POST | /activities/{activity_id}/media/raw | Authorized media upload |
| GET | /activities/{activity_id}/media/{message_id} | Protected media read |
| POST | /activities/{activity_id}/media/{message_id}/video-link | Authorized short-lived video URL |
| GET | /me/chat-notifications | In-app unread notifications |
| GET | /me/friends | Own connections |
| POST | /me/friends/action | Friendship command |
| GET / POST | /me/direct-messages/{peer_id} | Authorized DM history / send |
| GET | /me/direct-messages | DM inbox |
| GET | /me/blocks | Own blocks |
| POST | /me/blocks/action | Block / unblock |
| GET | /me/saved-messages | Own saved messages |
| GET | /activities/{activity_id}/attendance | Organizer attendance list |
| POST | /activities/{activity_id}/attendance/{user_id} | Manual arrival |
| POST | /activities/{activity_id}/attendance/{user_id}/correction | Reasoned revision-checked correction |
| GET | /activities/{activity_id}/attendance/{user_id}/history | Private audit history |
| GET | /stations | Station overview |
| PUT | /stations/{station_id}/assignment | Assign station |
| POST | /admin/cards | Supervised enrollment |
| GET | /me/card | Own card status |
| DELETE | /me/card/{link_id} | Own unlink |
| DELETE | /admin/cards/{user_id}/{link_id} | Administrator revocation |
| DELETE | /admin/activities/{activity_id} | Limited activity moderation |
| GET | /hardware/assignment | Station assignment |
| POST | /hardware/check-in | Validate and record scan |

This is a selected index of existing routes, not a list of newly tested endpoints. Use live schemas for payloads and error responses. Do not exercise writes through the public API docs on real user data. Username sign-in, physical station operations and complete two-account live acceptance are still gates; see [release record](RELEASE_CANDIDATE_V339.md).
