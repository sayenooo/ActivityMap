# ActivityMap — ESP32 Venue Check-In Integration

**Status:** Instructor-requested design extension  
**Architecture baseline:** React Native/Expo → FastAPI → Supabase/PostgreSQL

## 1. Recommended Prototype

### Minimum
- ESP32 Wi-Fi development board
- MFRC522 13.56 MHz RFID/NFC reader
- compatible test MIFARE/NTAG card or tag
- breadboard + jumper wires

### Recommended Demo Additions
- SSD1306 OLED display: show `Welcome`, `Checked in`, `Not joined`, `Network error`
- green/red LED or small RGB LED
- buzzer for immediate success/failure feedback

### Better NFC Option
PN532 may replace MFRC522 when broader NFC protocol support is needed.

### QR Option
If the team wants phone QR check-in, use ESP32-CAM or another camera/barcode scanner. RC522/MFRC522 is an RFID/NFC reader and does not scan QR images.

## 2. Why This Fits ActivityMap

The mobile Join action represents intent to attend. Hardware check-in represents physical arrival.

```text
JOINED = registered participant
CHECKED_IN = joined participant who arrived at venue
```

This gives organizers useful attendance data without changing the core map/discovery/chat product.

## 3. Security Boundary

```text
NFC/QR
  ↓
ESP32 Station
  ↓ HTTPS + X-Device-Key
FastAPI /api/v1/hardware/check-in
  ↓
Supabase RPC hardware_check_in(...)
  ↓
PostgreSQL participation update
```

The ESP32 must never contain:
- Supabase service-role key;
- database password;
- organizer/user JWT;
- any privileged backend secret.

It contains only its own revocable station secret.

## 4. Proposed Data Additions

### participations
- `attendance_status`: `JOINED | CHECKED_IN`
- `checked_in_at`
- `check_in_method`: `NFC | QR`
- `check_in_device_id`

### check_in_devices
- station ID
- activity ID
- label
- hashed device secret
- enabled flag
- created timestamp

### check_in_credentials
Maps an application user to a demo credential:
- user ID
- credential type
- hashed credential value

### check_in_events
Audit trail for successful station check-ins.

## 5. API Contract

`POST /api/v1/hardware/check-in`

Header:
```text
X-Device-Key: <station-secret>
```

Body:
```json
{
  "activity_id": "uuid",
  "credential_value": "scanned-tag-or-qr-token",
  "method": "NFC"
}
```

Success:
```json
{
  "checked_in": true,
  "attendance_status": "CHECKED_IN",
  "activity_id": "...",
  "user_id": "...",
  "checked_in_at": "..."
}
```

## 6. Station Logic

1. Connect to configured Wi-Fi.
2. Wait for NFC/QR credential.
3. Read credential value.
4. POST to FastAPI.
5. Display response:
   - success → green LED/beep + OLED welcome
   - not joined/invalid → red LED/error
   - network error → retry indicator
6. Do not locally decide whether a user is allowed; backend is authoritative.

## 7. Credential Strategy

For the course prototype, prefer:
- random NFC test tags; or
- generated high-entropy QR check-in tokens.

Do not claim that arbitrary campus student cards will work with MFRC522. Card technology differs by institution. Integration with real university identity cards should only happen after compatibility and privacy approval.

## 8. New Hardware Idea

A useful low-cost enhancement is **live room status**:

- OLED shows `12 / 30 checked in`;
- RGB LED indicates capacity state;
- organizer dashboard receives attendance count from the same Supabase data.

This demonstrates IoT + backend + mobile integration without adding another major subsystem.

## 9. Delivery Plan

- Week 7: freeze API/schema/security design.
- Week 9: participation attendance fields + FastAPI/Supabase RPC.
- Week 10: device-auth and negative security tests.
- Week 11: connect physical ESP32 and demonstrate live check-in.
- If hardware is unavailable, keep the endpoint testable with a simulated POST so core MVP delivery is not blocked.
