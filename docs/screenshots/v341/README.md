# ActivityMap Night Edition v341 — interface showcase

[Project overview](../../../README.md) · [Defense walkthrough](../../DEFENSE_DEMO_V341.md) · [Verified results](../../RELEASE_CANDIDATE_V341.md)

Ten original iPhone captures were supplied on 29 November 2026. This index describes what is visible in them. Image assets have been prepared, but are not yet committed to this repository; this page does not link to nonexistent images.

## Screen-by-screen walkthrough

| Screen | Observed interface | What to show during the defense |
| --- | --- | --- |
| Explore map | Apple Maps, two visible pins, upcoming activity card | Select an activity and explain map-based discovery |
| My Events | November 2026 calendar, date selection and event indicators | Explain scheduling and the distinction between plans, joined events and saved events |
| Messages | Group inbox with two conversations, search and filter chips | Explain authenticated conversation discovery |
| Group chat | Running conversation, event information, expiry banner, composer and two outgoing messages | Explain lifecycle and demonstrate a test conversation if available |
| Organizer | Three event cards, active/past filters and management actions | Explain the organizer role and event lifecycle |
| Profile | Account header, membership counters, friends and requests section | Explain profile and approval-based friendships |
| Create — Basics | Title, category dropdown and description | Show the compact category selector |
| Create — When & where | Venue input, map pin and local date/time picker | Explain the 14-day scheduling rule |
| Create — Review | Preview card and schedule verification warning | Explain the distinction between preview and server-confirmed publication |
| Activity details | Category, registration state, venue, time, capacity and organizer actions | Explain event metadata and the organizer/participant distinction |

## Demonstration flow

```mermaid
flowchart LR
    A[Explore] --> B[Activity details]
    B --> C[Join eligible event]
    C --> D[My Events]
    C --> E[Authorized group chat]
    F[Organize] --> G[Basics]
    G --> H[When and where]
    H --> I[Review]
    I --> J[Server-confirmed publish]
    K[Profile] --> L[Friends and requests]
```

The flow describes the intended application navigation; it is not proof that each live interaction was completed.

## Asset organization

| Folder | Contents | Interpretation |
| --- | --- | --- |
| actual/ | Ten original device captures, resized for documentation | Evidence of visible interface only |
| illustrative/ | Ten AI-edited concept previews with fictional content | Illustration, not real usage or test evidence |

Expected filenames in each folder: `explore-map.jpg`, `calendar.jpg`, `chat-inbox.jpg`, `group-chat.jpg`, `organizer.jpg`, `profile.jpg`, `create-basics.jpg`, `create-location.jpg`, `create-preview.jpg`, `activity-details.jpg`.

The illustrative images contain fictional people, messages, event counts, avatars, and some visual details that may not exist in the implemented UI. Do not cite them as evidence of adoption, attendance, E2E acceptance or implemented functionality. Original images should be reviewed for private information before publication.
