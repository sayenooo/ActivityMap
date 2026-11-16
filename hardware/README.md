# Reusable ESP32 check-in station

One working station is part of the project deliverable. Attendance is optional for each event. The pilot uses **ESP32 + RC522 + three compatible test cards**. OLED is optional; QR scanning and offline synchronization are deferred.

## Wiring and tools

The sketch is [activitymap_checkin.ino](esp32/activitymap_checkin/activitymap_checkin.ino). Select your actual ESP32 board in the Arduino IDE and install MFRC522 and ArduinoJson 7. The mapping below assumes a classic ESP32 DevKit using the default SPI pins; verify the selected board's pinout before wiring.

| RC522 pin | ESP32 pin |
|---|---|
| 3.3V | 3V3 |
| GND | GND |
| SDA / SS | GPIO 5 |
| SCK | GPIO 18 |
| MOSI | GPIO 23 |
| MISO | GPIO 19 |
| RST | GPIO 22 |
| IRQ | Not connected |

Power the RC522 at 3.3V. Use USB power for the ESP32, a breadboard and jumper wires. Compatibility with actual Sejong student cards is a separate test; start with the supplied compatible tags.

## Configure

Copy [config.example.h](esp32/activitymap_checkin/config.example.h) to `config.h` beside the sketch. Enter the demo Wi-Fi, HTTPS API base URL, station secret and the backend TLS CA certificate. `config.h` is ignored by Git. The device never needs a Supabase key or a user token. Do not disable certificate verification to work around a connection problem.

**Clock and TLS:** On a cold boot the station synchronizes UTC using SNTP before sending any HTTPS request. Wi-Fi association alone is insufficient for certificate verification. If NTP is blocked by campus Wi-Fi, Serial Monitor reports `Time sync unavailable` and the device refuses check-in; use an approved network with NTP access. The synchronization attempt is bounded to 8 seconds and is retried on later requests. Never bypass certificate checks to make a demo work.

Provision the matching station record as described in [database setup](../database/README.md). Use a preconfigured demo Wi-Fi network; general Wi-Fi provisioning/fleet management is outside the pilot.

## Supervised enrollment

1. With the participant present, the team administrator identifies their Auth account UUID.
2. Set `ENROLLMENT_MODE = true`, compile/upload and tap the test card. This mode prints its hexadecimal UID to Serial Monitor and does not submit attendance.
3. In the API's `/docs`, use `POST /api/v1/admin/cards` with the admin session, participant UUID and UID. Confirm the pairing; duplicate UID links are rejected.
4. Return to `ENROLLMENT_MODE = false` and upload the check-in firmware. Keep enrollment output private. An integrated enrollment UI remains planned.

## Event check-in

1. Organizer creates an attendance-enabled event with a check-in window, then lists `/api/v1/stations` and assigns the available station using `PUT /api/v1/stations/{id}/assignment`.
2. Station retrieves the assignment over HTTPS. Organizer verifies its title/ID in Serial Monitor and types `y` to confirm.
3. Participant has already joined in the app, then taps their linked card during the window.
4. Firmware refreshes the assignment and sends `activity_id` and `card_uid` to `/api/v1/hardware/check-in`, with `X-Device-Key`.
5. Success is printed only after the server confirms it. The app polls the selected event's own participation. Measure the complete tap-to-screen delay.
6. After the first event ends/completes/cancels, assign the same station to the second and confirm the new event again.

A lost connection or rejected scan is not a success. No scans are queued offline. After connectivity is restored, the organizer can confirm a registered participant manually through the API while the window is open. A card tap records arrival, not identity or time spent at the event.

Firmware compilation on the selected toolchain, TLS connectivity, card reads and physical timing remain to be verified. Serial feedback is the first integration interface; OLED can be added after it works.

Reader reference: [NXP MFRC522 data sheet](https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf).
