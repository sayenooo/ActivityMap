# Logical data model — v339
This ERD represents selected core entities from `database/schema.sql`, the v302 attendance audit and social updates. It is not a generated dump of the live database, nor an exhaustive physical schema. Use the source SQL for columns, keys and grants.

```mermaid
erDiagram
  AUTH_USER ||--o{ ACTIVITY : organizes
  AUTH_USER ||--o{ PARTICIPATION : joins
  ACTIVITY ||--o{ PARTICIPATION : contains
  ACTIVITY ||--|| CHAT : owns
  CHAT ||--o{ MESSAGE : contains
  AUTH_USER ||--o{ MESSAGE : sends
  AUTH_USER ||--o| ACCOUNT_USERNAME : claims
  AUTH_USER ||--o{ CARD_LINK : holds
  ACTIVITY o|--o{ STATION : assigned_to
  STATION o|--o{ PARTICIPATION : records_arrival
  PARTICIPATION ||--o{ ATTENDANCE_AUDIT : logical_history
  AUTH_USER ||--o{ DIRECT_MESSAGE : sends
  AUTH_USER ||--o{ USER_BLOCK : initiates
  ACTIVITY {
    uuid id PK
    uuid organizer_id FK
    timestamptz start_at
    timestamptz end_at
    integer capacity
    text status
  }
  PARTICIPATION {
    uuid user_id PK,FK
    uuid activity_id PK,FK
    timestamptz joined_at
    timestamptz left_at
    text attendance_status
    timestamptz checked_in_at
  }
  CHAT {
    uuid id PK
    uuid activity_id FK,UK
  }
  MESSAGE {
    uuid id PK
    uuid chat_id FK
    uuid sender_id FK
    text content
  }
  STATION {
    uuid id PK
    uuid activity_id FK
    text device_secret_hash UK
  }
  CARD_LINK {
    text card_hash PK
    uuid user_id FK
  }
  ACCOUNT_USERNAME {
    uuid user_id PK,FK
    text username UK
  }
  ATTENDANCE_AUDIT {
    bigint id PK
    uuid activity_id
    uuid user_id
    bigint revision
    text action
    text reason
  }
  DIRECT_MESSAGE {
    uuid id PK
    uuid user_low FK
    uuid user_high FK
    uuid sender_id FK
    text body
  }
  USER_BLOCK {
    uuid blocker_id PK,FK
    uuid blocked_id PK,FK
  }
```

The audit-to-participation edge is a **logical association** through event/user identifiers, not a declared foreign key. The card link relationship includes historical revoked mappings; v303 restricts active links per user. Direct messages identify a canonical ordered user pair and sender. Blocking uses a directed pair. The diagram omits additional fields and auxiliary entities (favorites, friendships, reactions, saved messages, media, moderation and other extensions).

## Rules and trust boundaries

- Participation has a composite user/event key. Joining checks capacity and eligibility within the transactional RPC.
- Chat has a unique activity ID. Access is constrained by membership/ownership, visibility, ACTIVE status and scheduled end.
- Station records store a secret hash and one current event reference; the station cannot become a user or organizer.
- Attendance is separate from membership. Revisioned corrections preserve the audit trail; repeated arrival does not create a second membership.
- Card hashes and enrollment metadata are private; a UID is not strong identity proof. Private media access must be authorized independently.
- The active database uses RLS and restricted RPCs; this design is not a blanket security audit.

## Source map

[Base schema](../database/schema.sql) · [Lifecycle v300](../database/proposal/lifecycle_v300.sql) · [Attendance audit v302](../database/proposal/attendance_audit_v302.sql) · [Card lifecycle v303](../database/proposal/rfid_card_lifecycle_v303.sql) · [DM update](../database/updates/20261117_direct_messages.sql) · [Block update](../database/updates/20261117_user_blocks.sql).

The fresh base schema is not sufficient to reproduce the complete release without the reviewed integration/update sequence. Do not run these files against shared staging from this document.
