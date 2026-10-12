#  UML and System Models

---

**Official proposal:** React Native (Expo)/TypeScript, FastAPI, Supabase client, Supabase PostgreSQL. Diagrams are conceptual until implementation is verified.

## 1. Context Model

```mermaid
flowchart LR
    Guest[Guest]
    User[Registered User]
    Org[Organizer]
    Admin[Administrator]
    Mobile[ActivityMap Mobile App]
    Backend[FastAPI Backend]
    DB[(PostgreSQL)]
    Map[Map Provider]

    Guest --> Mobile
    User --> Mobile
    Org --> Mobile
    Admin --> Mobile

    Mobile -->|REST / realtime| Backend
    Mobile -->|map rendering / location| Map
    Backend --> DB
```

---

## 2. Use-Case Model

```mermaid
flowchart TB
    Guest((Guest))
    User((Registered User))
    Organizer((Organizer))
    Admin((Administrator))

    UC1[Register]
    UC2[Login]
    UC3[Browse Map]
    UC4[View Activity]
    UC5[Search / Filter]
    UC6[Join Activity]
    UC7[Leave Activity]
    UC8[Use Activity Chat]
    UC9[View My Activities]
    UC10[Create Activity]
    UC11[Edit / Cancel Own Activity]
    UC12[View Participants]
    UC13[Report Activity]
    UC14[Moderate Reports / Activities]

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC4

    User --> UC3
    User --> UC4
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9
    User --> UC13

    Organizer --> UC10
    Organizer --> UC11
    Organizer --> UC12

    Admin --> UC14

    UC6 -. grants access .-> UC8
```

---

## 3. Sequence Diagram - Join Activity and Enter Chat

```mermaid
sequenceDiagram
    actor User
    participant App as React Native App
    participant API as FastAPI
    participant PS as ParticipationService
    participant AR as ActivityRepository
    participant PR as ParticipationRepository
    participant DB as PostgreSQL

    User->>App: Tap Join
    App->>API: POST /activities/{id}/join
    API->>PS: join(userId, activityId)
    PS->>AR: get(activityId)
    AR->>DB: SELECT activity
    DB-->>AR: activity
    AR-->>PS: activity
    PS->>PR: exists(userId, activityId)
    PR->>DB: check participation
    DB-->>PR: result
    PR-->>PS: not joined
    PS->>PS: validate active + capacity
    PS->>PR: create participation
    PR->>DB: INSERT participation
    DB-->>PR: saved
    PR-->>PS: participation
    PS-->>API: success + chat access
    API-->>App: 200 Joined
    App-->>User: Show Chat action
```

---

## 4. Sequence Diagram - Send Chat Message

```mermaid
sequenceDiagram
    actor User
    participant App as React Native App
    participant ChatAPI as Chat Endpoint
    participant CS as ChatService
    participant PR as ParticipationRepository
    participant CR as ChatRepository
    participant MR as MessageRepository
    participant DB as PostgreSQL

    User->>App: Send message
    App->>ChatAPI: authenticated message
    ChatAPI->>CS: sendMessage(userId, chatId, text)
    CS->>PR: verify active participation
    PR->>DB: query participation
    DB-->>PR: participant
    PR-->>CS: allowed
    CS->>CR: get chat
    CR->>DB: SELECT chat
    DB-->>CR: ACTIVE
    CR-->>CS: chat active
    CS->>MR: save message
    MR->>DB: INSERT message
    DB-->>MR: saved
    MR-->>CS: message
    CS-->>ChatAPI: publish message
    ChatAPI-->>App: realtime message
    App-->>User: Display message
```

---

## 5. Sequence Diagram - Activity Ends and Chat Closes After 24 Hours

```mermaid
sequenceDiagram
    participant Scheduler as Lifecycle Trigger
    participant LS as LifecycleService
    participant AR as ActivityRepository
    participant CR as ChatRepository
    participant DB as PostgreSQL

    Scheduler->>LS: process ended activities
    LS->>AR: find activities past end time
    AR->>DB: SELECT ended active activities
    DB-->>AR: activities
    AR-->>LS: activities
    loop each activity
        LS->>AR: mark COMPLETED
        AR->>DB: UPDATE activity
        LS->>CR: close activity chat
        CR->>DB: UPDATE chat status=CLOSED
    end
```

---

## 6. Domain / Class Model

```mermaid
classDiagram
    class User {
      +UUID userId
      +String displayName
      +String email
      +String passwordHash
      +UserRole role
      +DateTime createdAt
    }

    class Activity {
      +UUID activityId
      +UUID organizerId
      +String title
      +String description
      +String category
      +Decimal latitude
      +Decimal longitude
      +String locationName
      +DateTime startDateTime
      +DateTime endDateTime
      +Integer capacity
      +ActivityStatus status
    }

    class Participation {
      +UUID participationId
      +UUID userId
      +UUID activityId
      +DateTime joinedAt
    }

    class Chat {
      +UUID chatId
      +UUID activityId
      +ChatStatus status
      +DateTime createdAt
      +DateTime closedAt
    }

    class Message {
      +UUID messageId
      +UUID chatId
      +UUID senderId
      +String content
      +DateTime sentAt
    }

    class Report {
      +UUID reportId
      +UUID reporterId
      +UUID activityId
      +String reason
      +ReportStatus status
      +DateTime createdAt
    }

    User "1" --> "0..*" Activity : organizes
    User "1" --> "0..*" Participation : joins through
    Activity "1" --> "0..*" Participation : has
    Activity "1" --> "1" Chat : owns
    Chat "1" --> "0..*" Message : contains
    User "1" --> "0..*" Message : sends
    User "1" --> "0..*" Report : submits
    Activity "1" --> "0..*" Report : receives
```

---

## 7. Activity State Model

```mermaid
stateDiagram-v2
    [*] --> ACTIVE
    ACTIVE --> COMPLETED: end time reached
    ACTIVE --> CANCELLED: organizer/admin cancels
    COMPLETED --> [*]
    CANCELLED --> [*]
```

If the implementation introduces `UPCOMING`, the allowed extension is:

```text
UPCOMING → ACTIVE → COMPLETED
UPCOMING → CANCELLED
ACTIVE   → CANCELLED
```

---

## 8. Chat State Model

```mermaid
stateDiagram-v2
    [*] --> ACTIVE
    ACTIVE --> CLOSED: activity completed
    ACTIVE --> CLOSED: activity cancelled
    CLOSED --> [*]
```

A closed chat never accepts new messages. A completed activity's chat remains writable only for eligible participants during the defined 24-hour post-activity window.

---

## 9. Component Responsibility Model

```mermaid
flowchart TB
    UI[React Native Screens / Components]
    State[Client State / Controllers]
    Client[API + Realtime Clients]
    Routes[FastAPI Routes]
    Services[Services / Domain Rules]
    Repos[Repositories]
    ORM[ORM / DB Infrastructure]
    DB[(PostgreSQL)]

    UI --> State
    State --> Client
    Client --> Routes
    Routes --> Services
    Services --> Repos
    Repos --> ORM
    ORM --> DB
```

Dependency direction is one-way. Core business rules do not belong in React Native components or repository code.

---

## 10. Model-to-Requirement Traceability

| Model | Requirements primarily covered |
|---|---|
| Context model | product scope, actors, platform boundaries |
| Use-case model | UC-01 through UC-13 and FR groups |
| Join sequence | FR-PART, FR-CHAT-02, duplicate/capacity rules |
| Chat sequence | FR-CHAT, NFR-SEC chat authorization |
| End lifecycle sequence | FR-LIFE, FR-CHAT-10/11/12 |
| Class model | database scope and core domain relationships |
| State models | activity/chat lifecycle and business rules |
