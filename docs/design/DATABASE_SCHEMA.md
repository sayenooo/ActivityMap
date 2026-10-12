# ActivityMap — Database Schema

**Version:** 1.0  
**Status:** Historical logical/schema draft under review; Supabase migration and RLS policies pending  
**Database:** Supabase-managed PostgreSQL  
**Persistence:** Supabase Client (supabase-py), reviewed RLS policies and team-approved SQL migrations

## 1. Purpose

This is a **provisional schema outline** adapted from the pre-proposal direct PostgreSQL implementation. The official proposal requires Supabase-managed PostgreSQL and Row Level Security. Data types/identity mapping must be validated against the chosen Supabase Auth strategy before migrations are applied.

The schema supports the core product rule:

> A user discovers an activity, joins it, gains access to that activity's participant chat, and loses messaging access when they leave or 24 hours after the activity ends.

## 2. Core Tables

**Proposal note:** The official PDF explicitly includes **categories** among stored data. This earlier six-table design models category as an Activity attribute; the team must decide whether a separate `categories` table is needed before approval. A Supabase Auth account may need a linked application profile instead of storing authentication password hashes in `users`. Do not run this historical schema without reviewing that design.

### Required RLS policy design and tests
- Define publicly discoverable activity reads and restrict create/edit to authorized users/organizers.
- Restrict participation writes to the authenticated user and enforce unique join/capacity in a trusted backend operation.
- Restrict chat/messages to current participants and deny writes to closed chats.
- Restrict profile access and administration according to approved roles.
- Verify actual JWT context. Supabase service-role access bypasses RLS; keep it server-side with explicit authorization in FastAPI.



The MVP uses six primary tables:

```text
users
activities
participations
chats
messages
reports
```

## 3. `users`

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | PK, generated identity |
| display_name | VARCHAR(80) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password_hash | VARCHAR(255) | NOT NULL |
| role | VARCHAR(20) | NOT NULL, default `USER` |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Allowed roles:

```text
USER
ADMIN
```

Organizer is not a permanent account role. A normal authenticated user becomes the organizer of an activity by creating it.

## 4. `activities`

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | PK, generated identity |
| organizer_id | BIGINT | FK → users.id, NOT NULL |
| title | VARCHAR(150) | NOT NULL |
| description | TEXT | NOT NULL |
| category | VARCHAR(50) | NOT NULL |
| latitude | DOUBLE PRECISION | NOT NULL |
| longitude | DOUBLE PRECISION | NOT NULL |
| location_name | VARCHAR(255) | NOT NULL |
| start_at | TIMESTAMPTZ | NOT NULL |
| end_at | TIMESTAMPTZ | NOT NULL |
| capacity | INTEGER | nullable |
| status | VARCHAR(20) | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Allowed statuses:

```text
UPCOMING
ACTIVE
COMPLETED
CANCELLED
```

Constraints:

- `end_at > start_at`;
- `capacity IS NULL OR capacity > 0`;
- latitude between -90 and 90;
- longitude between -180 and 180.

## 5. `participations`

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | PK, generated identity |
| user_id | BIGINT | FK → users.id, NOT NULL |
| activity_id | BIGINT | FK → activities.id, NOT NULL |
| status | VARCHAR(20) | NOT NULL, default `ACTIVE` |
| joined_at | TIMESTAMPTZ | NOT NULL |
| left_at | TIMESTAMPTZ | nullable |

Allowed statuses:

```text
ACTIVE
LEFT
```

Constraints:

- UNIQUE (`user_id`, `activity_id`);
- `ACTIVE` participation must have `left_at IS NULL`;
- leaving sets status to `LEFT` and records `left_at`;
- if rejoining is permitted before the activity ends, the existing row may be reactivated instead of inserting a duplicate row.

The backend must count only `ACTIVE` participation rows when validating activity capacity.

## 6. `chats`

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | PK, generated identity |
| activity_id | BIGINT | FK → activities.id, NOT NULL, UNIQUE |
| status | VARCHAR(20) | NOT NULL, default `ACTIVE` |
| created_at | TIMESTAMPTZ | NOT NULL |
| scheduled_close_at | TIMESTAMPTZ | nullable; set to 24 hours after activity completion |
| closed_at | TIMESTAMPTZ | nullable |

Allowed statuses:

```text
ACTIVE
CLOSED
```

The UNIQUE constraint on `activity_id` enforces exactly one chat per activity.

When the activity is completed, the chat remains `ACTIVE` for 24 hours and then transitions to `CLOSED`. When the activity is cancelled, the chat transitions to `CLOSED` immediately.

## 7. `messages`

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | PK, generated identity |
| chat_id | BIGINT | FK → chats.id, NOT NULL |
| sender_id | BIGINT | FK → users.id, NOT NULL |
| content | TEXT | NOT NULL |
| sent_at | TIMESTAMPTZ | NOT NULL |

Application validation shall reject blank messages and enforce a reasonable message-length limit.

Before inserting a message, the service layer must verify:

1. chat status is `ACTIVE`;
2. sender has an `ACTIVE` participation for the chat's activity;
3. if the activity is completed, the current time is still before `scheduled_close_at`;
4. the activity is not cancelled.

## 8. `reports`

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | PK, generated identity |
| reporter_id | BIGINT | FK → users.id, NOT NULL |
| activity_id | BIGINT | FK → activities.id, NOT NULL |
| reason | TEXT | NOT NULL |
| status | VARCHAR(20) | NOT NULL, default `OPEN` |
| created_at | TIMESTAMPTZ | NOT NULL |
| resolved_at | TIMESTAMPTZ | nullable |

Allowed statuses:

```text
OPEN
REVIEWED
RESOLVED
DISMISSED
```

## 9. Relationships

```text
users 1 ─────< activities
      organizer_id

users 1 ─────< participations >───── 1 activities

activities 1 ───── 1 chats

chats 1 ─────< messages
users 1 ─────< messages

users 1 ─────< reports >───── 1 activities
```

## 10. PostgreSQL DDL Baseline

```sql
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    display_name VARCHAR(80) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'USER'
        CHECK (role IN ('USER', 'ADMIN')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE activities (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organizer_id BIGINT NOT NULL REFERENCES users(id),
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    location_name VARCHAR(255) NOT NULL,
    start_at TIMESTAMPTZ NOT NULL,
    end_at TIMESTAMPTZ NOT NULL,
    capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'UPCOMING'
        CHECK (status IN ('UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_at > start_at)
);

CREATE TABLE participations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    activity_id BIGINT NOT NULL REFERENCES activities(id),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'LEFT')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    left_at TIMESTAMPTZ,
    UNIQUE (user_id, activity_id),
    CHECK (
        (status = 'ACTIVE' AND left_at IS NULL)
        OR
        (status = 'LEFT' AND left_at IS NOT NULL)
    )
);

CREATE TABLE chats (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    activity_id BIGINT NOT NULL UNIQUE REFERENCES activities(id),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'CLOSED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_close_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ
);

CREATE TABLE messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chat_id BIGINT NOT NULL REFERENCES chats(id),
    sender_id BIGINT NOT NULL REFERENCES users(id),
    content TEXT NOT NULL CHECK (char_length(btrim(content)) > 0),
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reports (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reporter_id BIGINT NOT NULL REFERENCES users(id),
    activity_id BIGINT NOT NULL REFERENCES activities(id),
    reason TEXT NOT NULL CHECK (char_length(btrim(reason)) > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);
```

## 11. Indexes

Recommended initial indexes:

```sql
CREATE INDEX idx_activities_status_start
    ON activities(status, start_at);

CREATE INDEX idx_activities_category
    ON activities(category);

CREATE INDEX idx_activities_location
    ON activities(latitude, longitude);

CREATE INDEX idx_participations_activity_status
    ON participations(activity_id, status);

CREATE INDEX idx_participations_user_status
    ON participations(user_id, status);

CREATE INDEX idx_messages_chat_sent
    ON messages(chat_id, sent_at);

CREATE INDEX idx_reports_status_created
    ON reports(status, created_at);
```

A dedicated geospatial extension such as PostGIS is not required for the MVP baseline. It may be introduced later only if location-query requirements justify the added complexity.

## 12. Referential Action Policy

Destructive cascading should be used cautiously because activity/chat/message history may be needed for debugging, moderation, or demonstration.

Initial policy:

- normal application flows should change status rather than physically delete activities;
- cancelling an activity should not delete participation/messages;
- completing an activity should schedule its chat to close 24 hours later, not delete it;
- moderation may disable an activity without erasing related history;
- hard-deletion rules, if required, must be added explicitly during implementation.

## 13. Transaction Boundaries

The following operations should execute transactionally:

### Join Activity

```text
validate activity
→ validate capacity
→ create/reactivate participation
→ commit
```

### Create Activity

```text
create activity
→ create its one chat
→ commit both together
```

### Complete Activity

```text
update activity status to COMPLETED
→ set chat scheduled_close_at = activity end/completion time + 24 hours
→ keep chat ACTIVE during the 24-hour post-activity window
→ close chat when scheduled_close_at is reached
```

### Cancel Activity

```text
update activity status to CANCELLED
→ close associated chat immediately
→ commit both together
```

If one step fails, the transaction should roll back to avoid inconsistent state.

## 14. Week 7 Implementation Target

Week 7 shall translate this schema into:

- Supabase client repository adapters;
- Supabase SQL migrations and policy tests;
- PostgreSQL connectivity;
- repository/data-access classes;
- basic persistence integration tests.