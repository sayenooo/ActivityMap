# ActivityMap Hardware Check-In

Instructor-requested ESP32 venue check-in extension.

## Prototype path

```text
ESP32 + MFRC522 / PN532
        ↓ Wi-Fi + HTTPS
FastAPI /api/v1/hardware/check-in
        ↓
Supabase RPC
        ↓
participations.attendance_status = CHECKED_IN
```

## Recommended hardware

- ESP32 DevKit
- MFRC522 + compatible test tag for the cheapest demo
- or PN532 for broader NFC support
- optional SSD1306 OLED
- optional RGB LED + buzzer
- ESP32-CAM only if QR scanning is required

## Important

Do not assume the university's real student cards are compatible with MFRC522, and do not collect real student-card identifiers without approval. Use demo tags or generated QR credentials first.

The firmware folder contains a source-level prototype and must be tested on the actual board before claiming hardware completion.


## Transport note

The included Arduino sketch is a **source-level bench prototype**. A local classroom bench may use plain HTTP on a trusted LAN while wiring is being verified, but any deployed/campus-network demo should use HTTPS with certificate validation configured on the ESP32.
