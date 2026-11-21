# Interface scope

Keep the Android interface light: white background, readable labels and restrained blue-gray borders. Figma refinements follow the first complete integration.

| Screen / flow | Current source | Remaining work |
|---|---|---|
| Registration and sign-in | Supabase Auth via FastAPI; in-memory session | Profile editing, session refresh and usability testing |
| Discovery | Map markers, category filter, details | Device map validation and final visual design |
| My Activities | Joined events fetched from API | Organizer-created list/navigation in mobile UI |
| Join/Leave | API actions with state display | Full device lifecycle testing |
| Participant chat | Text messages, polling, read-only cancellation notice | Sender display names, pagination and usability polish |
| Own arrival status | JOINED/CHECKED_IN, timestamp, method; two-second polling | Measure real card-to-screen delay |
| Organizer | Publish/edit/state/attendance/station APIs; mobile create/edit/manage, attendance and station picker | Device integration, form usability and full live verification |
| Administrator | Card pairing and activity removal APIs | Mobile/admin interface; pilot can use FastAPI `/docs` |

A card is paired once in the supervised pilot procedure. Organizers enable attendance when publishing an event, choose the available station, verify the station's reported event, and admit scans. Participants without a usable card ask the organizer for manual confirmation.

Show connection errors explicitly. A stale screen may retain a previous confirmation but must not invent a new one. When an event is cancelled, explain why chat is read-only. Do not label missing check-in as absence.
