# ActivityMap — Entity Relationship Design

**Official-proposal alignment:** This logical data model is intended for Supabase-managed PostgreSQL. Table naming/IDs, Supabase Auth mapping, and RLS policies need team approval and implementation; the existing ERD alone does not establish a deployed Supabase schema.

**Version:** 1.0  
**Status:** Final — Week 5

---

## 1. Purpose

This document defines the logical database model for the ActivityMap MVP. The physical PostgreSQL schema and migrations will be implemented later, but the entities, relationships, keys, lifecycle fields, and important constraints are fixed here as the Week 5 design baseline.

---

## 2. ER Diagram

```mermaid
erDiagram
    USER ||--o{ ACTIVITY : organizes
    USER ||--o{ PARTICIPATION : joins
    ACTIVITY ||--o{ PARTICIPATION : has
    ACTIVITY ||--|| CHAT : owns
    CHAT ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE : sends
    USER ||--o{ REPORT : submits
    ACTIVITY ||--o{ REPORT : receives

    USER {
        uuid user_id PK
        string display_name
        string email UK
        string password_hash
        string role
        datetime created_at
        datetime updated_at
    }

    ACTIVITY {
        uuid activity_id PK
        uuid organizer_id FK
        string title
        text description
        string category
        decimal latitude
        decimal longitude
        string location_name
        datetime start_datetime
        datetime end_datetime
        int capacity
        string status
        datetime created_at
        datetime updated_at
    }

    PARTICIPATION {
        uuid participation_id PK
        uuid user_id FK
        uuid activity_id FK
        datetime joined_at
    }

    CHAT {
        uuid chat_id PK
        uuid activity_id FK,UK
        string status
        datetime created_at
        datetime closed_at
    }

    MESSAGE {
        uuid message_id PK
        uuid chat_id FK
        uuid sender_id FK
        text content
        datetime sent_at
    }

    REPORT {
        uuid report_id PK
        uuid reporter_id FK
        uuid activity_id FK
        text reason
        string status
        datetime created_at
        datetime resolved_at
    }
```

---

## 3. Entity Definitions

### 3.1 USER

Represents an authenticated application account.

| Field | Purpose |
|---|---|
| `user_id` | Primary identifier |
| `display_name` | Name shown in UI/chat |
| `email` | Unique login identity |
| `password_hash` | Secure password hash; never plaintext |
| `role` | User/admin authorization role |
| `created_at` | Account creation timestamp |
| `updated_at` | Last profile update timestamp |

Important constraints:
- `email` is unique and not null;
- `password_hash` is not null;
- `role` uses an approved finite set of values.

---

### 3.2 ACTIVITY

Represents a temporary location-based activity shown on the map.

| Field | Purpose |
|---|---|
| `activity_id` | Primary identifier |
| `organizer_id` | User who created the activity |
| `title` | Activity title |
| `description` | Detailed description |
| `category` | Search/filter category |
| `latitude` | Map latitude |
| `longitude` | Map longitude |
| `location_name` | Human-readable place |
| `start_datetime` | Activity start |
| `end_datetime` | Activity end and lifecycle boundary |
| `capacity` | Optional participant maximum |
| `status` | `ACTIVE`, `COMPLETED`, or `CANCELLED` |
| `created_at` | Creation timestamp |
| `updated_at` | Last update timestamp |

Important constraints:
- `organizer_id` references `USER.user_id`;
- `end_datetime > start_datetime`;
- latitude and longitude must be valid geographic values;
- `capacity` is null or greater than zero;
- completed/cancelled activities are not joinable.

---

### 3.3 PARTICIPATION

Represents a user joining an activity.

| Field | Purpose |
|---|---|
| `participation_id` | Primary identifier |
| `user_id` | Participant |
| `activity_id` | Joined activity |
| `joined_at` | Join timestamp |

Important constraints:
- `user_id` references `USER.user_id`;
- `activity_id` references `ACTIVITY.activity_id`;
- unique constraint on (`user_id`, `activity_id`) prevents duplicate joins.

Participation is also the source of chat authorization: a user must have valid participation before sending messages to that activity chat.

---

### 3.4 CHAT

Represents the single participant chat associated with one activity.

| Field | Purpose |
|---|---|
| `chat_id` | Primary identifier |
| `activity_id` | Owning activity |
| `status` | `ACTIVE` or `CLOSED` |
| `created_at` | Chat creation timestamp |
| `closed_at` | Closure timestamp, null while active |

Important constraints:
- `activity_id` references `ACTIVITY.activity_id`;
- `activity_id` is unique, enforcing **Activity 1 — 1 Chat**;
- when the activity is completed, the chat remains `ACTIVE` for 24 hours and then becomes `CLOSED`; cancellation closes the chat immediately.

---

### 3.5 MESSAGE

Represents a text message inside an activity chat.

| Field | Purpose |
|---|---|
| `message_id` | Primary identifier |
| `chat_id` | Chat containing the message |
| `sender_id` | User who sent the message |
| `content` | Message text |
| `sent_at` | Sending timestamp |

Important constraints:
- `chat_id` references `CHAT.chat_id`;
- `sender_id` references `USER.user_id`;
- content must satisfy application validation limits;
- message insertion is allowed only when service-level authorization confirms current participation and active chat state.

The database relationship alone is not sufficient to authorize messaging; this is enforced by backend business logic.

---

### 3.6 REPORT

Represents a moderation report submitted against an activity.

| Field | Purpose |
|---|---|
| `report_id` | Primary identifier |
| `reporter_id` | User submitting report |
| `activity_id` | Reported activity |
| `reason` | Report reason/details |
| `status` | Moderation state |
| `created_at` | Submission timestamp |
| `resolved_at` | Resolution timestamp if resolved |

Important constraints:
- `reporter_id` references `USER.user_id`;
- `activity_id` references `ACTIVITY.activity_id`.

---

## 4. Cardinalities

| Relationship | Cardinality |
|---|---|
| User organizes Activity | 1 user → 0..N activities |
| User joins Activity | N:M through Participation |
| Activity has Participation | 1 activity → 0..N participation records |
| Activity owns Chat | 1:1 |
| Chat contains Message | 1:N |
| User sends Message | 1:N |
| User submits Report | 1:N |
| Activity receives Report | 1:N |

---

## 5. Recommended Indexes

In Supabase, enforce database foreign keys/unique constraints and add appropriate Row Level Security (RLS) policies for users, activities, participation, messages and reports. Authorization for participant chat still requires backend checks; do not assume an unrestricted service-role client is protected by RLS.

Indexes should support the principal query patterns.

Recommended indexes include:

- `USER(email)` unique;
- `ACTIVITY(status, start_datetime, end_datetime)`;
- `ACTIVITY(category)`;
- geographic/location support appropriate to the final PostgreSQL implementation;
- `PARTICIPATION(user_id, activity_id)` unique;
- `PARTICIPATION(activity_id)` for participant lists;
- `PARTICIPATION(user_id)` for My Activities;
- `CHAT(activity_id)` unique;
- `MESSAGE(chat_id, sent_at)` for ordered chat history;
- `REPORT(status, created_at)` for moderation queues.

---

## 6. Delete / Retention Rules

The MVP should prefer state transitions and controlled retention over destructive deletion.

Design rules:

1. Ending an activity does not delete it.
2. Closing a chat does not delete previous messages.
3. Completing an activity schedules its chat to close 24 hours later; cancelling an activity closes its chat immediately.
4. A reported or moderated activity may be hidden/disabled while preserving referential integrity.
5. Hard-deletion behavior, if later required, must explicitly define cascading behavior before implementation.

---

## 7. Transaction Boundaries

The following operations should be atomic where practical:

### Join Activity

```text
validate activity
+ validate capacity
+ validate no duplicate participation
+ create participation
```

### Cancel / Complete Activity

```text
update activity status
+ set chat scheduled_close_at = completion time + 24 hours
+ keep chat active until the deadline
+ close immediately only for cancellation
```

These rules prevent invalid lifecycle states while allowing the intentional 24-hour post-activity chat window.

---

## 8. Lifecycle Consistency

Required invariant:

```text
ACTIVITY.status = CANCELLED => CHAT.status = CLOSED
ACTIVITY.status = COMPLETED AND now < activity completion + 24h
        => CHAT.status MAY be ACTIVE for existing participants
ACTIVITY.status = COMPLETED AND now >= completion + 24h
        => CHAT.status = CLOSED
```

Required authorization invariant:

```text
MESSAGE creation
        =>
User participates in Chat's Activity
AND Chat.status = ACTIVE
```

---

## 9. Week 5 Database Design Baseline

The MVP logical data model is therefore:

```text
USER
 ├──< ACTIVITY
 ├──< PARTICIPATION >── ACTIVITY
 ├──< MESSAGE >── CHAT ──1:1── ACTIVITY
 └──< REPORT >── ACTIVITY
```

This ERD is the baseline for the Supabase PostgreSQL schema, approved SQL migrations, and RLS policy plan.
