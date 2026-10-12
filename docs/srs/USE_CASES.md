# ActivityMap - Use Case Specification

**Official-proposal alignment:** These use cases elaborate the proposed React Native → FastAPI → Supabase app. Detailed cancellation, error and lifecycle branches carried forward from previous SRS should be confirmed by the team; the proposal explicitly states a chat remains open for 24 hours after activity end.

**Related document:** `docs/srs/README.md`

---

## 1. Purpose

> **Discover an activity on the map → view details → join → enter the participant chat → communicate → activity ends → chat remains open for 24 hours → chat closes.**

---

## 2. Actors

| Actor | Description |
|---|---|
| Guest | Unauthenticated person who can browse public activity information and authenticate |
| Registered User | Authenticated user who can discover and join activities and use participant chats |
| Organizer | Authenticated user who created an activity and can manage it |
| Administrator | Authorized user responsible for moderation |
| System | Backend processes responsible for lifecycle transitions such as activity completion and chat closure |

---

# 3. Use Cases

## UC-01 — Register Account

**Primary actor:** Guest  
**Goal:** Create an ActivityMap account.

### Preconditions

- The user is not authenticated.
- The registration screen is available.

### Trigger

The Guest chooses to create an account.

### Main Flow

1. The system displays the registration form.
2. The Guest enters a display name, email, and password.
3. The Guest submits the form.
4. The system validates the input.
5. The system verifies that the account information does not violate uniqueness rules.
6. The system securely processes the password.
7. The system creates the user account.
8. The system confirms successful registration.

### Alternative / Error Flows

- If required data is missing or invalid, the system rejects the request and displays validation feedback.
- If the email is already registered, the system rejects the request and informs the user.

### Postconditions

- A persistent user account exists.
- The user can proceed to authentication.

### Related Requirements

- FR-AUTH-01
- NFR-SEC-01
- NFR-SEC-04
- AC-01

---

## UC-02 - Log In

**Primary actor:** Guest  
**Goal:** Authenticate and access protected ActivityMap functionality.

### Preconditions

- The user has an existing account.
- The user is not currently authenticated.

### Trigger

The Guest submits login credentials.

### Main Flow

1. The system displays the login form.
2. The Guest enters credentials.
3. The system validates the submitted data.
4. The system verifies the credentials.
5. The system establishes an authenticated session or equivalent authenticated state.
6. The user gains access to protected functionality.

### Alternative / Error Flows

- If credentials are invalid, authentication is rejected.
- If required fields are missing, validation feedback is displayed.

### Postconditions

- The user is authenticated after a successful login.

### Related Requirements

- FR-AUTH-02
- FR-AUTH-03
- FR-AUTH-05
- AC-01

---

## UC-03 - Discover Activities on the Map

**Primary actor:** Guest or Registered User  
**Goal:** Find available activities geographically.

### Preconditions

- The application can access activity data.
- Discoverable activities may exist in the selected map area.

### Trigger

The user opens the Activity Map.

### Main Flow

1. The system displays the interactive map.
2. The system loads discoverable active activities.
3. The system places activity markers at their geographic locations.
4. The user moves or zooms the map as needed.
5. The user may apply search or supported filters.
6. The system updates the visible activities accordingly.
7. The user selects an activity marker.
8. The system displays an activity preview.

### Alternative / Error Flows

- If no activities match the current area or filters, the system displays an empty-state message.
- If activity loading fails, the system provides understandable error feedback.

### Postconditions

- The user can identify activities available for further inspection.

### Related Requirements

- FR-MAP-01 through FR-MAP-07
- NFR-USE-01
- NFR-USE-02
- AC-02

---

## UC-04 - View Activity Details

**Primary actor:** Guest or Registered User  
**Goal:** Understand what an activity is, where it happens, and when it happens.

### Preconditions

- The user has selected an activity.

### Trigger

The user opens the selected activity.

### Main Flow

1. The system retrieves the selected activity.
2. The system displays the activity title and description.
3. The system displays category and location information.
4. The system displays start and end date/time.
5. The system displays organizer information.
6. The system displays activity status.
7. The system displays participant and capacity information where applicable.
8. If the authenticated user is eligible to join, the system presents a Join action.
9. If the user is already a participant, the system presents appropriate participant actions including Chat access.

### Alternative / Error Flows

- If the activity no longer exists or is unavailable, the system informs the user.

### Postconditions

- The user has enough information to decide whether to participate.

### Related Requirements

- FR-MAP-03
- FR-MAP-04
- AC-03

---

## UC-05 - Join Activity

**Primary actor:** Registered User  
**Goal:** Become a participant and receive access to the activity chat.

### Preconditions

- The user is authenticated.
- The activity is active and joinable.
- The user is not already a participant.
- Capacity has not been reached when capacity is limited.

### Trigger

The user selects **Join** on an activity.

### Main Flow

1. The user requests to join the activity.
2. The backend verifies authentication.
3. The system verifies that the activity is still active and joinable.
4. The system checks whether the user already participates.
5. The system checks activity capacity where applicable.
6. The system creates a participation record.
7. The system grants the user access to the activity's participant chat.
8. The UI updates the activity state for the user.
9. The system provides access to the Chat action.

### Alternative / Error Flows

- If the user is not authenticated, the system rejects the protected operation.
- If the user already joined, the system rejects duplicate participation.
- If the activity is full, the system rejects the join request.
- If the activity has ended or been cancelled, the system rejects the join request.

### Postconditions

- The user is a participant.
- One participation record exists for the user/activity pair.
- The user is authorized to access the activity chat.

### Related Requirements

- FR-PART-01 through FR-PART-05
- FR-CHAT-02
- BR-01 through BR-03
- BR-07 through BR-09
- AC-04
- AC-05
- AC-06

---

## UC-06 - Participate in Activity Chat

**Primary actor:** Registered User who joined the activity  
**Goal:** Communicate with other participants of the same activity.

### Preconditions

- The user is authenticated.
- The user is a current participant of the activity.
- The activity chat is active.

### Trigger

The participant opens the activity chat.

### Main Flow

1. The system verifies the user's authentication and participation.
2. The system opens the chat associated with the activity.
3. The system displays available chat history.
4. The participant enters a text message.
5. The participant sends the message.
6. The backend re-validates authorization to post to the chat.
7. The system stores the message.
8. The system displays the message with sender and time information.
9. Other eligible participants can view the message.

### Alternative / Error Flows

- If the user is not a current participant, chat messaging is rejected.
- If the user left the activity, chat messaging is rejected.
- If more than 24 hours have passed since the activity ended and the chat is closed, new messages are rejected.
- If message input is invalid, the system rejects it with feedback.

### Postconditions

- A valid message is stored and associated with the correct chat and sender.

### Related Requirements

- FR-CHAT-01 through FR-CHAT-09
- FR-CHAT-12
- FR-CHAT-13
- NFR-SEC-06
- BR-04 through BR-06
- BR-12
- AC-07
- AC-08
- AC-11

---

## UC-07 - Leave Activity

**Primary actor:** Registered User  
**Goal:** Stop participating in an activity.

### Preconditions

- The user is authenticated.
- The user currently participates in the activity.
- Leaving is permitted by the activity state.

### Trigger

The participant selects **Leave**.

### Main Flow

1. The user requests to leave the activity.
2. The system verifies the user's participation.
3. The system updates or removes the active participation relationship according to the final data model.
4. The system removes the user's permission to participate in the activity chat.
5. The UI updates the activity state for the user.

### Alternative / Error Flows

- If the user is not a participant, the system rejects the operation.
- If leaving is not allowed because of the activity state, the system rejects the operation and explains why.

### Postconditions

- The user is no longer an active participant.
- The user can no longer send messages in the activity chat.

### Related Requirements

- FR-PART-06
- FR-PART-07
- BR-06
- AC-09

---

## UC-08 - Create Activity

**Primary actor:** Registered User  
**Goal:** Publish a new activity at a selected map location.

### Preconditions

- The user is authenticated.

### Trigger

The user selects **Create Activity**.

### Main Flow

1. The system displays the activity creation form.
2. The user enters a title and description.
3. The user selects or enters a category.
4. The user chooses the geographic location.
5. The user provides start and end date/time.
6. The user optionally defines participant capacity.
7. The user submits the activity.
8. The system validates all required fields and business rules.
9. The system stores the activity with the user as organizer.
10. The system creates or associates exactly one participant chat with the activity.
11. The activity becomes available according to its lifecycle state and visibility rules.

### Alternative / Error Flows

- If required information is invalid or missing, the system rejects creation and shows validation feedback.
- If the end time is invalid relative to the start time, the system rejects creation.
- If geographic information is invalid, the activity is not created.

### Postconditions

- A persistent activity exists.
- The creator is recorded as organizer.
- Exactly one associated activity chat exists.

### Related Requirements

- FR-ORG-01
- FR-ORG-02
- FR-LIFE-02
- BR-04
- BR-14

---

## UC-09 - Manage Own Activity

**Primary actor:** Organizer  
**Goal:** Update or cancel an activity created by the organizer.

### Preconditions

- The user is authenticated.
- The user is the organizer of the selected activity.
- The activity state permits the requested management action.

### Trigger

The organizer opens management controls for their activity.

### Main Flow - Edit

1. The organizer opens the activity editor.
2. The system verifies activity ownership.
3. The organizer changes supported fields.
4. The organizer submits the changes.
5. The system validates the updated activity.
6. The system stores valid changes.

### Main Flow - Cancel

1. The organizer selects Cancel Activity.
2. The system verifies activity ownership.
3. The system changes the activity state to `CANCELLED`.
4. The system prevents future joins.
5. The system closes the associated participant chat.

### Alternative / Error Flows

- If the user is not the organizer and is not an authorized administrator, the operation is rejected.
- If the requested change is invalid for the current lifecycle state, the operation is rejected.

### Postconditions

- Valid edits are persisted; or
- The activity is cancelled and its chat no longer accepts messages.

### Related Requirements

- FR-ORG-03 through FR-ORG-06
- FR-LIFE-04
- BR-11
- BR-13
- AC-12

---

## UC-10 - View My Activities

**Primary actor:** Registered User  
**Goal:** Track activities the user joined or created.

### Preconditions

- The user is authenticated.

### Trigger

The user opens **My Activities**.

### Main Flow

1. The system identifies the authenticated user.
2. The system retrieves activities the user joined.
3. The system retrieves activities the user created.
4. The system displays Joined Activities and Created Activities.
5. The user selects an activity to open its details.
6. If the user is an eligible participant, the user may access its chat according to chat lifecycle rules.

### Alternative / Error Flows

- If no activities exist in a section, the system displays an appropriate empty state.

### Postconditions

- The user can navigate to their relevant activities.

### Related Requirements

- FR-PART-08
- FR-ORG-08
- NFR-USE-03

---

## UC-11 - Report Activity

**Primary actor:** Registered User  
**Goal:** Report inappropriate or misleading activity content.

### Preconditions

- The user is authenticated.
- The activity exists and is reportable.

### Trigger

The user selects the activity's Report action.

### Main Flow

1. The user initiates a report.
2. The system displays supported reporting input.
3. The user provides a reason.
4. The user submits the report.
5. The system validates the report.
6. The system stores the report for moderation.
7. The system confirms submission.

### Alternative / Error Flows

- Invalid or incomplete report data is rejected.

### Postconditions

- A report exists and is available for administrative review.

### Related Requirements

- FR-MOD-01

---

## UC-12 - Moderate Reported Activity

**Primary actor:** Administrator  
**Goal:** Review reports and take permitted moderation action.

### Preconditions

- The administrator is authenticated and authorized.
- At least one report exists for review.

### Trigger

The administrator opens moderation functionality.

### Main Flow

1. The system verifies administrator authorization.
2. The system displays submitted reports.
3. The administrator opens a report and its related activity.
4. The administrator reviews available information.
5. The administrator chooses an allowed moderation action.
6. If removal or disabling is selected, the system applies the action to the activity.
7. The system persists the moderation result.

### Alternative / Error Flows

- If a non-administrator attempts to access protected moderation functionality, the system rejects the request.

### Postconditions

- The moderation decision is reflected in the system state.

### Related Requirements

- FR-MOD-02 through FR-MOD-04
- NFR-SEC-03

---

## UC-13 - Complete Activity and Close Chat After 24 Hours

**Primary actor:** System  
**Supporting actor:** Organizer where manual completion is permitted  
**Goal:** End an activity lifecycle, keep the participant chat available for 24 hours, and then prevent further messages.

### Preconditions

- The activity exists.
- The activity is not already completed or cancelled.

### Trigger

The configured activity end time is reached, or a valid manual completion event occurs.

### Main Flow

1. The system identifies that the activity lifecycle has ended.
2. The system changes or treats the activity state as `COMPLETED`.
3. The system marks the activity as no longer joinable.
4. The system identifies the chat associated with the activity.
5. The system calculates a chat closure deadline 24 hours after the activity end/completion time.
6. The chat remains `ACTIVE` during this 24-hour post-activity period, and eligible participants may continue to read and send messages.
7. When the 24-hour deadline is reached, the system changes the chat state to `CLOSED`.
8. The system rejects all future attempts to send new messages to that chat.
9. Existing stored messages are retained according to persistence rules.

### Alternative / Error Flows

- If the activity is already cancelled, no new completion transition is required; the chat must already be closed immediately.
- If a lifecycle inconsistency is detected, the system must not allow the completed activity to retain an active writable chat beyond the 24-hour post-activity period.

### Postconditions

- The activity is not joinable after completion.
- The associated chat remains active for 24 hours after the activity ends.
- After the 24-hour period, the chat is closed and new messages cannot be sent.
- Existing data remains persistent.

### Related Requirements

- FR-CHAT-10 through FR-CHAT-13
- FR-LIFE-01 through FR-LIFE-04
- BR-10 through BR-12
- NFR-REL-04
- AC-10
- AC-11

---

# 4. Core Use Case Relationships

```text
Guest
 ├── UC-01 Register Account
 ├── UC-02 Log In
 ├── UC-03 Discover Activities on the Map
 └── UC-04 View Activity Details

Registered User
 ├── UC-03 Discover Activities on the Map
 ├── UC-04 View Activity Details
 ├── UC-05 Join Activity
 │      └── grants access to UC-06 Participate in Activity Chat
 ├── UC-06 Participate in Activity Chat
 ├── UC-07 Leave Activity
 ├── UC-08 Create Activity
 ├── UC-10 View My Activities
 └── UC-11 Report Activity

Organizer
 └── UC-09 Manage Own Activity

Administrator
 └── UC-12 Moderate Reported Activity

System
 └── UC-13 Complete Activity and Close Chat After 24 Hours
```

---

# 5. Core Scenario Trace

The defining ActivityMap scenario is:

```text
UC-03 Discover Activities on the Map
              ↓
UC-04 View Activity Details
              ↓
UC-05 Join Activity
              ↓
Participation created
              ↓
Chat access granted
              ↓
UC-06 Participate in Activity Chat
              ↓
UC-13 Complete Activity and Close Chat
```

After the activity ends, the participant chat remains active for 24 hours before it closes automatically. This flow is part of the ActivityMap MVP requirements baseline.
