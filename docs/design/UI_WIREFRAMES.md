# ActivityMap — UI Wireframes

**Target:** React Native (Expo)/TypeScript with Figma mockups. These diagrams describe proposed UI screens, not completed mobile implementation.

**Version:** 1.0  
**Status:** Final — Week 5

These low-fidelity wireframes define the required screen structure and primary navigation for the ActivityMap MVP. They are intentionally implementation-neutral and may be refined visually later without changing the approved user flows.

---

## 1. Navigation Structure

```text
Authentication
 ├─ Login
 └─ Registration

Main App
 ├─ Map
 │   └─ Activity Preview
 │       └─ Activity Details
 │           ├─ Join / Leave
 │           └─ Chat (participants only)
 ├─ My Activities
 │   ├─ Joined
 │   └─ Created
 ├─ Create Activity
 └─ Profile

Admin
 └─ Moderation
```

---

## 2. Login

```text
┌──────────────────────────────┐
│         ActivityMap          │
│                              │
│  Email                       │
│  [________________________]  │
│                              │
│  Password                    │
│  [________________________]  │
│                              │
│  [          LOGIN         ]  │
│                              │
│  Don't have an account?      │
│  [ Register ]                │
└──────────────────────────────┘
```

Primary actions:
- login;
- navigate to registration;
- display validation/authentication errors.

---

## 3. Registration

```text
┌──────────────────────────────┐
│        Create Account        │
│                              │
│  Display name                │
│  [________________________]  │
│                              │
│  Email                       │
│  [________________________]  │
│                              │
│  Password                    │
│  [________________________]  │
│                              │
│  [        REGISTER        ]  │
│                              │
│  Already registered? Login   │
└──────────────────────────────┘
```

---

## 4. Activity Map — Primary Screen

```text
┌──────────────────────────────┐
│ ActivityMap        [Profile] │
│ ┌──────────────────────────┐ │
│ │ Search activities...  🔍 │ │
│ └──────────────────────────┘ │
│ [Category ▼] [Filters]       │
│                              │
│ ┌──────────────────────────┐ │
│ │                          │ │
│ │        MAP AREA          │ │
│ │     ●       ●            │ │
│ │          ●               │ │
│ │   ●                      │ │
│ │                          │ │
│ └──────────────────────────┘ │
│                              │
│ [Map] [My Activities] [+]    │
└──────────────────────────────┘
```

Required behavior:
- active discoverable activities appear as markers;
- selecting a marker opens an activity preview;
- search/filter updates discoverable results;
- create action is accessible to authenticated users.

---

## 5. Activity Preview

```text
┌──────────────────────────────┐
│          MAP AREA            │
│                              │
│ ┌──────────────────────────┐ │
│ │ Basketball at Han River │ │
│ │ Sports                  │ │
│ │ Today · 19:00–21:00     │ │
│ │ 8 / 12 participants     │ │
│ │                         │ │
│ │ [ View Details ]        │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

---

## 6. Activity Details

```text
┌──────────────────────────────┐
│ ← Activity Details           │
│                              │
│ Basketball at Han River      │
│ [SPORTS]      ACTIVE         │
│                              │
│ 📍 Han River Park            │
│ 🗓 12 Sep                    │
│ 🕒 19:00–21:00               │
│ 👥 8 / 12                    │
│ Organizer: Alex              │
│                              │
│ Description                  │
│ Casual basketball game...    │
│                              │
│ [       JOIN ACTIVITY      ] │
└──────────────────────────────┘
```

After successful join:

```text
┌──────────────────────────────┐
│ [ LEAVE ]   [ OPEN CHAT 💬 ] │
└──────────────────────────────┘
```

Rules:
- Join is available only when allowed;
- Chat appears only for eligible participants;
- organizer management controls appear only to the owner;
- inactive/full activities show appropriate state instead of Join.

---

## 7. Activity Chat

```text
┌──────────────────────────────┐
│ ← Basketball · Chat          │
│ 8 participants     ACTIVE    │
│──────────────────────────────│
│ Alex                         │
│ Anyone bringing a ball?      │
│                        18:42 │
│                              │
│                 Mina         │
│              I can bring one │
│                        18:43 │
│                              │
│ You                          │
│ Great, see you there!        │
│                        18:44 │
│──────────────────────────────│
│ [ Message...          ] [➤]  │
└──────────────────────────────┘
```

Closed state:

```text
┌──────────────────────────────┐
│ ← Basketball · Chat          │
│          CLOSED              │
│──────────────────────────────│
│ Previous messages...         │
│                              │
│──────────────────────────────│
│ This activity has ended.     │
│ Chat is read-only.           │
└──────────────────────────────┘
```

---

## 8. Create Activity

```text
┌──────────────────────────────┐
│ ← Create Activity            │
│                              │
│ Title                        │
│ [________________________]   │
│                              │
│ Description                  │
│ [________________________]   │
│ [________________________]   │
│                              │
│ Category [ Select ▼ ]        │
│                              │
│ Start [ date ] [ time ]      │
│ End   [ date ] [ time ]      │
│                              │
│ Capacity [ optional ]        │
│                              │
│ Location                     │
│ [ Choose on map ]            │
│                              │
│ [      CREATE ACTIVITY     ] │
└──────────────────────────────┘
```

Validation includes:
- required fields;
- valid map location;
- end time later than start time;
- positive capacity if provided.

---

## 9. Choose Activity Location

```text
┌──────────────────────────────┐
│ ← Choose Location            │
│                              │
│ ┌──────────────────────────┐ │
│ │                          │ │
│ │        MAP AREA          │ │
│ │           📍             │ │
│ │       selected point     │ │
│ │                          │ │
│ └──────────────────────────┘ │
│                              │
│ Selected location:           │
│ Han River Park               │
│                              │
│ [      CONFIRM LOCATION    ] │
└──────────────────────────────┘
```

---

## 10. My Activities

```text
┌──────────────────────────────┐
│ My Activities                │
│                              │
│ [ Joined ]   [ Created ]     │
│──────────────────────────────│
│ Basketball at Han River      │
│ Today · 19:00                │
│ ACTIVE              [Chat]   │
│──────────────────────────────│
│ Study Group                  │
│ Tomorrow · 14:00             │
│ ACTIVE                       │
└──────────────────────────────┘
```

For Created activities, organizer actions may include:
- edit;
- cancel;
- view participants.

---

## 11. Profile

```text
┌──────────────────────────────┐
│ Profile                      │
│                              │
│ [ Avatar / Initial ]         │
│ Jane                         │
│ jane@example.com             │
│                              │
│ [ Edit Profile ]             │
│                              │
│ [ Logout ]                   │
└──────────────────────────────┘
```

---

## 12. Organizer Participant List

```text
┌──────────────────────────────┐
│ ← Participants               │
│ Basketball at Han River      │
│                              │
│ 1. Alex                      │
│ 2. Mina                      │
│ 3. Jane                      │
│ 4. ...                       │
└──────────────────────────────┘
```

---

## 13. Moderation

```text
┌──────────────────────────────┐
│ Moderation                   │
│                              │
│ Report #17                   │
│ Activity: Night Party        │
│ Reason: misleading content   │
│                              │
│ [ View Activity ]            │
│ [ Resolve ] [ Remove ]       │
└──────────────────────────────┘
```

---

## 14. UX Rules

1. Map is the primary discovery surface.
2. Activity Details is the decision point for Join/Leave.
3. Chat is never presented as a global public chat; it belongs to one activity.
4. Chat access follows participation status.
5. Closed activities/chats clearly show their status.
6. The most important negative states are visible and understandable: full activity, duplicate join, unauthorized action, closed chat, validation error, and network failure.
7. Primary flows should be reachable without console or developer interaction.
