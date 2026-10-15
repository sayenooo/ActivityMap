# Architecture and system models

## Components

```mermaid
flowchart TB
  M["Android app · Expo / TypeScript"] -->|"HTTPS + user session"| A["FastAPI · validation and API"]
  S["ESP32 + RC522"] -->|"HTTPS + device key"| A
  A -->|"User JWT / restricted device RPC"| D["Supabase · Auth and PostgreSQL"]
  D --> R["Transactions and row access rules"]
```

`backend/app/schemas.py` validates request shape and time ranges. `db.py` creates request-scoped Supabase clients and maps failures. `main.py` exposes the API. Transactional business rules and authorization-sensitive mutations live in `database/schema.sql` so direct Data API calls cannot bypass them.

The API uses a public/anon Supabase key, forwarding the signed-in user's JWT for user operations. Device RPCs accept a separately provisioned key and return limited assignment/check-in results. No service-role key is used by this prototype. Private helper functions and table write grants are restricted.

## Join and chat sequence

```mermaid
sequenceDiagram
  participant U as Participant
  participant A as FastAPI
  participant D as Supabase
  U->>A: Join event with session
  A->>D: join_activity RPC
  D->>D: Lock event, check registration/capacity
  D-->>A: Membership stored
  A-->>U: Joined
  U->>A: Open participant chat
  A->>D: Check membership and expiration
  D-->>A: Authorized messages
  A-->>U: Participant chat
```

## RFID sequence

```mermaid
sequenceDiagram
  participant O as Organizer
  participant S as Station
  participant A as FastAPI
  participant D as Supabase
  O->>A: Assign available station
  A->>D: Check ownership and old assignment
  S->>A: Retrieve assignment with device key
  A-->>S: Event ID, title, window state
  O->>S: Confirm displayed/reported event
  S->>A: RFID UID and current event ID
  A->>D: Atomic check-in RPC
  D->>D: Check device, assignment, window, member
  D-->>A: Check-in result
  A-->>S: Success or rejection
```

The app polls its selected activity's own participation every two seconds. This is the initial update strategy, not a measured latency guarantee. The firmware refreshes assignment before sending a scan; the database rejects stale assignment IDs, including a change between retrieval and submission.

## State models

```mermaid
stateDiagram-v2
  [*] --> Active
  Active --> Completed: Organizer completes
  Active --> Cancelled: Organizer cancels
  Completed --> [*]
  Cancelled --> [*]
```

An ACTIVE row whose scheduled end has passed is no longer joinable/checkable, regardless of whether its stored status was manually completed. Chat expiration is derived from the scheduled end or cancellation timestamp on every access. This avoids a background job being the only access-control mechanism.

Membership and arrival are separate: `left_at` controls current membership, while `attendance_status`, `checked_in_at` and method preserve arrival history.

## Data relationships

| Parent | Relationship |
|---|---|
| Supabase Auth user | Owns activities; has participation rows and card links |
| Activity | Has many participations and exactly one chat |
| Chat | Has many messages |
| Station | Has zero or one current event assignment; can be reused |
| Card link | Maps a private hash of a compatible UID to one user |
| Participation | Unique user/event pair; retains recorded arrival after leaving |

See [database setup and access rules](../database/README.md) and [hardware procedure](../hardware/README.md).
