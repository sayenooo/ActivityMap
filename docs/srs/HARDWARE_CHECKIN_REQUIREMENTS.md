# ActivityMap — Hardware Check-In Requirements Extension

**Status:** Instructor-requested enhancement  
**Priority:** Valuable extension, non-blocking for the core mobile MVP  
**Target:** Design in Week 7, implementation/integration in Weeks 9–11

## Goal

Add verifiable physical attendance to ActivityMap without changing the existing Join flow.

```text
User joins activity in mobile app
        ↓
User arrives at venue
        ↓
NFC tag / QR credential scanned at station
        ↓
ESP32 sends HTTPS POST to FastAPI
        ↓
FastAPI validates station + credential through Supabase
        ↓
Existing Participation: JOINED → CHECKED_IN
        ↓
checked_in_at / method / device recorded
        ↓
Mobile/organizer view can show Checked-In
```

## Actors

- Attendee
- Organizer
- ESP32 Check-In Station
- FastAPI Backend
- Supabase/PostgreSQL

## Core Requirements

1. A station is assigned to one activity.
2. A station never creates a new membership; the attendee must already have joined.
3. The station authenticates using a device-specific secret.
4. FastAPI remains the public application boundary.
5. Supabase performs the atomic attendance update.
6. Duplicate scans are safe and idempotent.
7. A successful scan records `checked_in_at`, `check_in_method`, and device ID.
8. The station gives immediate visual/audible feedback.
9. Attendance status is visible in the application/organizer participant list.
10. Real university ID card identifiers are not assumed compatible or authorized; demo tags/generated QR credentials are the default prototype method.

## Acceptance Criteria

- An unregistered station cannot check a participant in.
- A user who has not joined the activity cannot be checked in.
- A valid joined user can transition to `CHECKED_IN`.
- Repeating the same scan does not create a duplicate participation.
- A device assigned to Activity A cannot check a user into Activity B.
- No privileged Supabase key is stored on the hardware.
- A scan result can be shown on an OLED/LED/buzzer and reflected in the application.
