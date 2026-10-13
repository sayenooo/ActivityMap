# Software Requirements Specification (SRS)

**Official-proposal alignment:** React Native/Expo + TypeScript, FastAPI, Supabase (PostgreSQL); 13-week schedule. Source: team-provided ActivityMap Project Proposal, pages 1–6. Requirements not explicitly defined by the proposal are retained as existing project details for team validation, not invented as official commitments.

**Project:** ActivityMap mobile application

---

## 1. Purpose

ActivityMap is a location-based mobile application for discovering temporary local activities on an interactive map, joining activities, and communicating with other participants through an activity-specific group chat.

The application centralizes activity discovery, participation, and short-term communication in one system.

The core user journey is:

> **Open map → discover an activity → view details → join → enter the activity chat → communicate with participants → activity ends → chat remains open for 24 hours → chat closes.**

---

## 2. Product Scope

ActivityMap shall provide:

- map-based discovery of nearby or relevant activities;
- activity details and location information;
- user registration and authentication;
- activity participation through Join and Leave actions;
- one participant group chat per activity;
- chat access only for users who joined the activity;
- automatic chat closure 24 hours after an activity ends;
- activity creation and management by organizers;
- personal tracking of joined and created activities;
- persistent storage of users, activities, participation, chats, and messages;
- basic moderation and role-based access control;
- optional hardware-assisted venue check-in for physical activities, as an instructor-requested extension.

The official project proposal specifies a React Native (Expo) + TypeScript mobile client, Python/FastAPI REST backend, service layer, and Supabase-managed PostgreSQL accessed using the Supabase client. Supabase RLS policies must be designed and tested as part of authorization.

---

## 3. Stakeholders

| Stakeholder | Interest |
|---|---|
| Guest | Discover public activities and decide whether to register |
| Registered User | Discover, join, leave, and participate in activities and chats |
| Organizer | Create and manage activities and view participants |
| Administrator | Moderate users, activities, and reports |
| Development Team | Design, implement, test, deploy, and maintain the system |
| Course Instructor | Evaluate requirements, design, implementation, testing, and engineering process |

---

## 4. Actors

### 4.1 Guest

A Guest is a user who is not authenticated.

A Guest may:

- open the application;
- view public activities on the map;
- open public activity details;
- register;
- log in.

A Guest may not:

- join an activity;
- send chat messages;
- create or manage activities;
- access protected user functionality.

### 4.2 Registered User

A Registered User may:

- browse activities on the map;
- search and filter activities;
- open activity details;
- join eligible activities;
- leave joined activities;
- access chats of joined activities;
- send and receive chat messages while the chat is active;
- view joined activities;
- manage supported profile information.

### 4.3 Organizer

An Organizer is an authenticated user who creates an activity.

An Organizer may perform Registered User actions and may additionally:

- create activities;
- edit their own activities;
- cancel their own activities;
- complete their own activities where manual completion is supported;
- view participants of their own activities.

### 4.4 Administrator

An Administrator may:

- review submitted reports;
- remove inappropriate activities;
- moderate users;
- perform protected administrative actions.

---

## 5. User Needs

### UN-01 — Discover Activities

Users need a simple way to discover temporary local activities without searching across multiple social networks, chats, posters, or websites.

### UN-02 — Understand Location

Users need to see where an activity takes place before deciding whether to join.

### UN-03 — Understand Activity Details

Users need sufficient information about an activity, including time, place, category, organizer, and participation information.

### UN-04 — Join Easily

Users need a simple way to join an activity and become a participant.

### UN-05 — Communicate with Participants

Users need a temporary group chat containing the people who joined the same activity.

### UN-06 — Avoid Irrelevant Chat Access

Only actual participants should be able to participate in an activity's chat.

### UN-07 — Temporary Communication

The activity chat should remain available during the activity and for 24 hours after the activity ends, then close automatically.

### UN-08 — Track Personal Activities

Users need one place to see activities they joined and activities they created.

### UN-09 — Create Activities

Users need to be able to create and manage their own activities.

### UN-10 — Persistent Data

Users expect accounts, activities, participation, and messages to remain stored correctly across application restarts and backend redeployments.

### UN-11 — Safety and Moderation

Users need inappropriate or misleading activities to be reportable and manageable by administrators.

### UN-12 — Confirm Physical Attendance

For physical meetups or campus activities, organizers may need a lightweight way to distinguish users who only joined in the app from users who actually arrived at the venue.

---

# 6. Functional Requirements

## 6.1 Authentication and Account

### FR-AUTH-01 — Registration

The system shall allow a new user to create an account.

The registration flow shall collect at least:

- display name or username;
- email;
- password.

### FR-AUTH-02 — Login

The system shall allow a registered user to authenticate using valid credentials.

### FR-AUTH-03 — Invalid Login

The system shall reject authentication attempts with invalid credentials.

### FR-AUTH-04 — Logout

The system shall allow an authenticated user to log out.

### FR-AUTH-05 — Protected Actions

The system shall require authentication for protected actions including joining an activity, sending messages, creating an activity, and administrative operations.

### FR-AUTH-06 — Profile

The system shall allow authenticated users to view and update supported profile information.

---

## 6.2 Map and Activity Discovery

### FR-MAP-01 — Interactive Map

The system shall provide an interactive map as a primary activity-discovery interface.

### FR-MAP-02 — Activity Markers

The system shall display active discoverable activities as markers according to their geographic coordinates.

### FR-MAP-03 — Activity Preview

When a user selects an activity marker, the system shall display a preview containing key activity information.

### FR-MAP-04 — Activity Details

The system shall allow the user to open the full details of an activity.

Activity details shall include at least:

- title;
- description;
- category;
- location;
- start date and time;
- end date and time;
- organizer;
- activity status;
- participant count where applicable;
- capacity where applicable.

### FR-MAP-05 — Search

The system shall allow users to search activities using supported keywords.

### FR-MAP-06 — Filtering

The system shall allow users to filter discoverable activities by supported criteria such as category and location.

### FR-MAP-07 — Inactive Activities

The system shall not present completed or cancelled activities as joinable active activities.

---

## 6.3 Participation

### FR-PART-01 — Join Activity

An authenticated user shall be able to join an active activity when all participation conditions are satisfied.

### FR-PART-02 — Participation Record

When a user successfully joins an activity, the system shall create a participation relationship between that user and activity.

### FR-PART-03 — Duplicate Join Prevention

The system shall prevent the same user from joining the same activity more than once.

### FR-PART-04 — Capacity Validation

If an activity defines a maximum capacity, the system shall prevent additional users from joining after the limit has been reached.

### FR-PART-05 — Inactive Activity Protection

The system shall prevent users from joining completed, cancelled, expired, or otherwise inactive activities.

### FR-PART-06 — Leave Activity

A current participant shall be able to leave an activity before it ends, subject to the activity's participation rules.

### FR-PART-07 — Leave Removes Chat Access

When a user leaves an activity, the system shall remove that user's permission to participate in the activity chat.

### FR-PART-08 — My Joined Activities

The system shall allow authenticated users to view activities they have joined.

---

## 6.4 Activity Chat

### FR-CHAT-01 — One Chat per Activity

Each activity shall have exactly one associated participant group chat.

### FR-CHAT-02 — Automatic Chat Access

After a successful Join action, the system shall automatically grant the user access to the corresponding activity chat.

No separate chat registration shall be required.

### FR-CHAT-03 — Participant-Only Access

Only current participants of an activity shall be allowed to participate in its chat.

### FR-CHAT-04 — Send Messages

Users with valid access shall be able to send text messages while the activity chat is active.

### FR-CHAT-05 — Receive and View Messages

Users with valid access shall be able to view messages sent by other participants in the same activity chat.

### FR-CHAT-06 — Message Metadata

The system shall display at least the following for each message:

- sender identity or display name;
- message content;
- sending time.

### FR-CHAT-07 — Chat History

Current participants shall be able to view available message history for the activity chat while they have access.

### FR-CHAT-08 — Unauthorized Messaging Prevention

The system shall reject attempts to send a message when the user is not a current participant of the associated activity.

### FR-CHAT-09 — Chat Status

A chat shall have a lifecycle state that indicates whether new messages are allowed.

At minimum, chat states shall include:

- `ACTIVE`;
- `CLOSED`.

### FR-CHAT-10 — Automatic Chat Closure

When an activity reaches its end time or becomes completed, the associated chat shall remain active for a 24-hour post-activity period. After exactly 24 hours, the system shall automatically change the chat state to `CLOSED` and reject new messages.

### FR-CHAT-11 — Cancelled Activity Chat

When an activity is cancelled, the system shall close the associated chat.

### FR-CHAT-12 — Closed Chat Protection

The system shall prevent new messages from being sent to a closed chat.

### FR-CHAT-13 — Message Persistence

Closing a chat shall not require deletion of its previously stored messages.

Previously stored messages may remain available according to the product's retention and UI rules, but the chat shall not accept new messages after closure.

---

## 6.5 Activity Creation and Organizer Functions

### FR-ORG-01 — Create Activity

An authenticated user shall be able to create a new activity.

The activity creation flow shall collect at least:

- title;
- description;
- category;
- geographic location;
- location name or description;
- start date and time;
- end date and time;
- optional participant capacity.

### FR-ORG-02 — Chat Association

A newly created activity shall have one associated participant chat available for activation when users join.

### FR-ORG-03 — Edit Own Activity

An organizer shall be able to edit their own activity while editing is allowed by the activity state.

### FR-ORG-04 — Ownership Validation

The system shall prevent ordinary users from editing or cancelling activities created by another organizer.

### FR-ORG-05 — Cancel Activity

An organizer shall be able to cancel their own eligible activity.

### FR-ORG-06 — Complete Activity

The system shall transition an activity to completed when its lifecycle ends. Manual completion by the organizer may also be supported if permitted by the business rules.

### FR-ORG-07 — Participant List

The organizer shall be able to view the participant list for their own activity.

### FR-ORG-08 — My Created Activities

The system shall allow organizers to view activities they created.

---

## 6.6 Activity Lifecycle

### FR-LIFE-01 — Activity States

The system shall represent the lifecycle of an activity using defined states.

At minimum, the system shall support:

- `ACTIVE`;
- `COMPLETED`;
- `CANCELLED`.

An implementation may additionally use states such as `CREATED` or `UPCOMING` if required by the final design.

### FR-LIFE-02 — End Time

Every activity shall have an end date and time so that the system can determine when the activity has finished.

### FR-LIFE-03 — Automatic Completion

When the configured activity end time is reached, the system shall ensure the activity is no longer treated as joinable. The associated chat shall remain active for 24 hours after the activity ends and shall then close automatically.

### FR-LIFE-04 — State Synchronization

Activity and chat lifecycle states shall remain consistent.

A completed activity may continue to have an active writable chat only during the defined 24-hour post-activity period. After that period, the chat shall be closed. A cancelled activity shall have its chat closed immediately.

---

## 6.7 Moderation

### FR-MOD-01 — Report Activity

An authenticated user shall be able to report inappropriate, misleading, or otherwise problematic activity content.

### FR-MOD-02 — Review Reports

Administrators shall be able to review submitted reports.

### FR-MOD-03 — Remove Activity

Administrators shall be able to remove or disable activities according to moderation rules.

### FR-MOD-04 — Administrative Authorization

Administrative functionality shall only be available to authorized administrators.

---

## 6.8 Hardware-Assisted Venue Check-In — Instructor-Requested Extension

This section is an instructor-requested extension and is not claimed to be part of the original Project Proposal baseline.

### FR-HW-01 — Activity Check-In Station

The system should allow an organizer to associate a portable check-in station with a physical activity.

### FR-HW-02 — Credential Scan

A supported station may read a test NFC/RFID credential or a QR credential presented by an attendee.

### FR-HW-03 — Backend-Mediated Check-In

The station shall send check-in requests to FastAPI over HTTP(S). The station shall not receive Supabase service-role credentials and shall not write directly to database tables.

### FR-HW-04 — Joined Participant Requirement

Only a user who already has a participation record for the activity may be marked as checked in.

### FR-HW-05 — Attendance Status

A successful check-in shall update the participation attendance state from `JOINED` to `CHECKED_IN` and record the check-in time, method and station where available.

### FR-HW-06 — Idempotent Duplicate Scan

Scanning the same valid credential again for the same activity shall not create duplicate participation or duplicate attendance state.

### FR-HW-07 — Station Feedback

The hardware station should provide immediate success/failure feedback. An OLED display, LED and/or buzzer may be used.

### FR-HW-08 — App Visibility

The mobile application should be able to display the attendee's checked-in state after the backend update.

### FR-HW-09 — Alternative Hardware

For the prototype, an ESP32 + MFRC522 can be used with compatible test tags. A PN532 reader may be substituted for broader NFC protocol support. QR-based check-in requires a camera-capable station such as ESP32-CAM or another scanner; an MFRC522 cannot scan QR codes.

---

# 7. Business Rules

### BR-01

A user must be authenticated before joining an activity.

### BR-02

A user must successfully join an activity before gaining participant chat access.

### BR-03

Joining an activity automatically grants access to that activity's chat.

### BR-04

One activity has exactly one participant group chat.

### BR-05

A user who has not joined an activity cannot send messages to its chat.

### BR-06

A user who leaves an activity loses permission to participate in its chat.

### BR-07

A user cannot join the same activity more than once.

### BR-08

A user cannot join an activity after the activity has ended or been cancelled.

### BR-09

A user cannot join an activity whose maximum participant capacity has already been reached.

### BR-10

When an activity ends, its chat must remain open for 24 hours and then close automatically.

### BR-11

When an activity is cancelled, its chat must close.

### BR-12

New messages cannot be sent to a closed chat.

### BR-13

Only the organizer of an activity or an authorized administrator may perform protected management actions on that activity.

### BR-14

Activity location must be represented by valid geographic information sufficient for map display.

### BR-15

Hardware check-in does not replace Join. A user must join the activity before being eligible for venue check-in.

### BR-16

A check-in station must be associated with the activity it is checking attendees into.

### BR-17

A valid station credential must be verified by FastAPI/Supabase logic before attendance is updated.

### BR-18

Hardware check-in is idempotent: a second scan of an already checked-in participant must not create a second participation record.

### BR-19

No Supabase service-role key or other privileged database secret may be stored on the ESP32, mobile client or committed to Git.

### BR-20

The prototype shall use approved test NFC tags or generated QR credentials unless the university explicitly authorizes integration with real student ID credentials.

---

# 8. Non-Functional Requirements

## 8.1 Security

### NFR-SEC-01 — Password Storage

Passwords shall never be stored in plaintext.

### NFR-SEC-02 — Authentication

Protected operations shall require authenticated access.

### NFR-SEC-03 — Authorization

Organizer and administrator functionality shall be protected through role- and ownership-based authorization rules.

### NFR-SEC-04 — Input Validation

User-controlled input shall be validated before it is accepted by the backend.

### NFR-SEC-05 — Safe Database Access

Database operations shall use safe parameterized ORM or query mechanisms rather than SQL strings directly constructed from user input.

### NFR-SEC-06 — Chat Authorization

The backend shall validate chat membership before accepting protected chat operations.

Client-side hiding of a chat screen alone shall not be considered sufficient authorization.

### NFR-SEC-07 — Check-In Device Authentication

Hardware check-in requests shall require a per-device secret or equivalent device credential. The stored server-side representation should not expose the plaintext secret.

### NFR-SEC-08 — Hardware Transport Security

A deployed check-in station shall use HTTPS when sending attendance credentials over an untrusted network.

### NFR-SEC-09 — Credential Privacy

The system should avoid storing raw physical-card identifiers when a hashed or random application credential can be used. Real university student ID integration requires explicit compatibility, privacy and authorization review.

---

## 8.2 Performance

### NFR-PERF-01 — API Responsiveness

Under expected project-scale usage and normal network conditions, ordinary API requests should normally complete within approximately two seconds, excluding operations inherently dependent on network latency or external map services.

### NFR-PERF-02 — Mobile Responsiveness

The mobile interface shall remain responsive during normal map browsing, activity viewing, and chat interaction.

---

## 8.3 Reliability and Data Integrity

### NFR-REL-01 — Persistent Storage

Users, activities, participation records, chats, reports, and messages shall persist across application restarts and backend redeployments.

### NFR-REL-02 — Referential Integrity

The database shall preserve valid relationships between users, activities, participation records, chats, messages, and reports.

### NFR-REL-03 — Invalid Operation Safety

Invalid operations shall not corrupt stored application data.

### NFR-REL-04 — Lifecycle Consistency

The system shall prevent activity and chat lifecycle states from becoming logically inconsistent.

---

## 8.4 Usability

### NFR-USE-01 — Graphical User Interface

All primary user journeys shall be available through the mobile graphical interface without requiring console interaction.

### NFR-USE-02 — Clear Feedback

The system shall provide understandable feedback for common failures, including:

- invalid credentials;
- missing or invalid form input;
- duplicate join attempts;
- activity at capacity;
- inactive activity;
- unauthorized action;
- closed chat;
- network or server failure.

### NFR-USE-03 — Core Navigation

The user shall be able to move clearly between map discovery, activity details, personal activities, and activity chat.

---

## 8.5 Maintainability and Architecture

### NFR-MAINT-01 — Separation of Concerns

The implementation shall separate:

- mobile UI logic;
- API/controller logic;
- business/service logic;
- database access logic.

### NFR-MAINT-02 — Database Isolation

React Native UI code shall not contain direct SQL or privileged database-access logic; primary application operations go through FastAPI.

### NFR-MAINT-03 — Business Logic Placement

Core business rules shall be implemented in service/domain responsibilities rather than being duplicated across UI widgets or API route handlers.

### NFR-MAINT-04 — Testability

Core business rules shall be structured so they can be tested independently.

### NFR-MAINT-05 — Traceability

Important implementation changes shall be traceable through Git history and corresponding documentation updates where necessary.

---

## 8.6 Platform Constraints

### NFR-PLAT-01 — Mobile Client

The client application shall be implemented as a React Native (Expo) and TypeScript mobile application.

### NFR-PLAT-02 — Backend

The client shall communicate with a FastAPI backend through defined application interfaces.

### NFR-PLAT-03 — Persistent Database

The backend shall use Supabase-managed PostgreSQL persistent relational storage, with controlled Supabase client access and reviewed RLS policies.

---

# 9. UI Scope

The MVP shall contain the following primary screens or equivalent views.

## UI-01 — Login

Allows existing users to authenticate.

## UI-02 — Registration

Allows new users to create an account.

## UI-03 — Activity Map

Primary discovery screen containing:

- interactive map;
- activity markers;
- map navigation;
- access to search/filter controls.

## UI-04 — Activity Preview

Displays summary information after selecting a marker.

## UI-05 — Activity Details

Displays:

- title;
- description;
- category;
- location;
- start and end time;
- organizer;
- participant information;
- capacity where applicable;
- activity status;
- Join or Leave action where applicable;
- Chat access for eligible participants.

## UI-06 — Activity Chat

Available to eligible participants and containing:

- activity identification;
- message list;
- sender information;
- timestamps;
- message input while active;
- send action while active;
- visible closed state when the chat no longer accepts messages.

## UI-07 — Create Activity

Allows an authenticated user to create an activity and choose its map location.

## UI-08 — Edit Activity

Allows an organizer to update their own eligible activity.

## UI-09 — My Activities

Contains at least:

- Joined Activities;
- Created Activities.

## UI-10 — Profile

Displays and manages supported account information.

## UI-11 — Moderation

Provides protected moderation functionality to administrators.

---

# 10. Database Storage Scope

The final schema will be defined during system design. The requirements baseline requires storage for at least the following logical entities.

## 10.1 User

Suggested attributes:

- `user_id`;
- `display_name`;
- `email`;
- `password_hash`;
- `role`;
- `created_at`.

## 10.2 Activity

Suggested attributes:

- `activity_id`;
- `organizer_id`;
- `title`;
- `description`;
- `category`;
- `latitude`;
- `longitude`;
- `location_name`;
- `start_datetime`;
- `end_datetime`;
- `capacity`;
- `status`;
- `created_at`;
- `updated_at`.

## 10.3 Participation

Represents the relationship between a user and an activity the user joined.

Suggested attributes:

- `participation_id`;
- `user_id`;
- `activity_id`;
- `joined_at`.

The data model shall prevent duplicate active participation for the same user and activity.

## 10.4 Chat

Each activity shall have one associated chat.

Suggested attributes:

- `chat_id`;
- `activity_id`;
- `status`;
- `created_at`;
- `scheduled_close_at`;
- `closed_at`.

Required relationship:

**Activity 1 — 1 Chat**

## 10.5 Message

Stores chat messages.

Suggested attributes:

- `message_id`;
- `chat_id`;
- `sender_id`;
- `content`;
- `sent_at`.

Required relationships:

**Chat 1 — N Messages**  
**User 1 — N Messages**

## 10.6 Report

Suggested attributes:

- `report_id`;
- `reporter_id`;
- `activity_id`;
- `reason`;
- `status`;
- `created_at`.

---

# 11. Core Relationships

The central domain relationships are:

```text
User
  |
  | joins
  v
Participation
  |
  v
Activity -------- 1:1 -------- Chat
  |                              |
  | located at                   | contains
  v                              v
Map Location                  Messages
```

The main participation rule is:

```text
User joins Activity
        ↓
Participation is created
        ↓
User receives Activity Chat access
        ↓
Activity ends
        ↓
Chat remains active for 24 hours
        ↓
Chat closes

If the activity is cancelled, the chat closes immediately.
```

---

# 12. Acceptance Criteria

## AC-01 — Registration and Login

Given a new user provides valid registration data, when registration succeeds, then the user account shall be stored and the user shall be able to authenticate.

## AC-02 — Map Discovery

Given discoverable active activities exist, when a user opens the activity map, then the activities shall be represented at their corresponding locations.

## AC-03 — Activity Details

Given a user selects an activity marker, when the user opens the activity, then the system shall display sufficient details to understand what, where, and when the activity is.

## AC-04 — Join Activity

Given an authenticated user selects an active activity with available capacity, when the user joins, then participation shall be stored and the user shall gain access to the activity chat.

## AC-05 — Duplicate Join

Given a user already participates in an activity, when the user attempts to join the same activity again, then the system shall reject the duplicate participation.

## AC-06 — Full Activity

Given an activity has reached its maximum capacity, when another user attempts to join, then the system shall reject the join request.

## AC-07 — Participant Chat Access

Given a user successfully joined an activity, when the user opens that activity's chat, then the user shall be able to view the chat and send messages while it is active.

## AC-08 — Non-Participant Chat Protection

Given a user has not joined an activity, when that user attempts to send a message to the activity chat, then the backend shall reject the operation.

## AC-09 — Leave Activity

Given a user is currently participating in an activity, when the user leaves it, then the participation state shall be updated and the user shall lose permission to participate in the activity chat.

## AC-10 — Activity End and 24-Hour Chat Window

Given the activity end time is reached, when the lifecycle transition is processed, then the activity shall immediately become non-joinable while its participant chat remains active for the next 24 hours. When the 24-hour period expires, the chat shall automatically close.

## AC-11 — Closed Chat

Given an activity chat is closed, when any user attempts to send a new message, then the system shall reject the message.

## AC-12 — Organizer Ownership

Given an ordinary user did not create an activity, when that user attempts to edit or cancel it, then the system shall reject the protected operation.

## AC-13 — Persistent Data

Given users, activities, participation, chats, and messages have been stored, when the application or backend restarts, then the persisted records shall remain available according to their permissions and lifecycle states.

---

# 13. MVP Scope

The first ActivityMap MVP shall include:

1. User registration and login.
2. User profile basics.
3. Interactive map-based activity discovery.
4. Activity markers and activity details.
5. Search and basic filtering.
6. Join and Leave functionality.
7. Duplicate and capacity checks.
8. Activity-specific participant group chat.
9. Automatic chat access after Join.
10. Automatic chat closure 24 hours after an activity ends, and immediate closure when an activity is cancelled.
11. Activity creation and organizer management.
12. My Activities for joined and created activities.
13. Persistent relational data storage.
14. Authentication, authorization, and validation.
15. Basic reporting and moderation.
16. Error handling for important negative paths.

---

# 14. Out of Scope for the Initial MVP

The following features are not required for the initial MVP:

- machine-learning recommendations;
- advanced personalized recommendations;
- payment processing;
- commercial advertising;
- complex social-network features;
- voice or video calls;
- large-scale public chat rooms unrelated to activities;
- advanced analytics;
- enterprise-scale moderation tooling.

These features may be considered in future versions but shall not block completion of the core ActivityMap system.

---

# 15. Requirements Baseline Summary

ActivityMap is fundamentally built around three connected concepts:

**Location → Activity → Participant Chat**

The defining product rule is:

> **A user discovers an activity on the map, joins it, gains access to that activity's participant chat, and after the activity ends the chat remains open for 24 hours before closing automatically.**

This behavior is part of the core MVP and shall guide subsequent architecture, database, UI, API, security, and testing decisions.
