# Architecture and system models

**Current candidate, 29 November 2026.** Read with [API reference](API_REFERENCE_V339.md), [logical ERD](DATA_MODEL_V339.md) and [release evidence](RELEASE_CANDIDATE_V339.md).

## Components

```mermaid
flowchart TB
  M["Mobile app · Expo / TypeScript"] -->|"HTTPS + user session"| A["FastAPI · validation and API"]
  S["ESP32 + RC522"] -->|"HTTPS + device key"| A
  A -->|"User JWT / restricted device RPC"| D["Supabase · Auth and PostgreSQL"]
  D --> R["Transactions and row access rules"]
  A --> ST["Private Supabase Storage"]
```

`backend/app/schemas.py` validates request shape and time ranges. `db.py` creates request-scoped Supabase clients and maps failures. `main.py` exposes the API. Transactional rules are defined by the base schema and ordered updates, including `database/proposal/lifecycle_v300.sql`, `attendance_audit_v302.sql` and `rfid_card_lifecycle_v303.sql`. The baseline file alone is not the full deployed schema. Restricted grants and RPC checks enforce the rules.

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

Join and voluntary Leave close at scheduled start. Group chat is authorized only for an ACTIVE, visible event before its scheduled end; cancellation and completion close access immediately. Check-in follows its own configured window. Expiry is checked by the server, not solely by the UI or a background job.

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

## UML use-case overview (logical)

```mermaid
flowchart LR
  V[Visitor] --> Discover((Discover / view activity))
  P[Participant] --> Discover
  P --> Join((Join / leave))
  P --> Chat((Group chat))
  P --> Social((Friends / private messages))
  P --> Arrival((View own attendance))
  O[Organizer] --> Publish((Publish / edit / cancel / complete))
  O --> Manage((Manage roster / attendance))
  O --> Assign((Assign station))
  O --> Chat
  Admin[Administrator] --> Enroll((Enroll / revoke test card))
  Admin --> Hide((Remove inappropriate activity))
  Station[RFID station] --> Scan((Poll assignment / submit scan))
```

Actors represent capabilities, not mutually exclusive account types. A registered participant may organize an event. The station is an external device actor; FastAPI and Supabase are internal components.
