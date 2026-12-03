# Reusable ESP32 check-in station

## Folder contents

```
hardware/
├── README.md                     ← this file (procedure summary)
├── docs/
│   └── GUIDE_HARDWARE.md         ← complete step-by-step guide (FR)
├── schemas/                      ← SVG + PNG diagrams; gen_schemas.py regenerates them
│   ├── 01_cablage_rc522          ← ESP32 + RC522 wiring
│   ├── 02_cablage_rc522_oled     ← wiring with the OLED (USE_OLED 1)
│   ├── 03_architecture           ← overview: station → API → Supabase → app
│   ├── 04_sequence_checkin       ← sequence: assignment → tap → app
│   └── 05_firmware_logique       ← firmware flowchart
└── esp32/
    ├── rc522_test/               ← reader-only test
    ├── connection_test/          ← Wi-Fi + NTP + HTTPS + station key test
    └── activitymap_checkin/      ← final firmware + config.example.h
```

![ESP32 + RC522 wiring](schemas/01_cablage_rc522.png)

Step-by-step guide (French): [docs/GUIDE_HARDWARE.md](docs/GUIDE_HARDWARE.md)

One working station is part of the project deliverable. Attendance is optional for each event. The pilot uses **ESP32 + RC522 + three compatible test cards**. The SSD1306 OLED is built into the firmware: `#define USE_OLED 1` in `config.h` (default in `config.example.h`) enables it; `0` builds without a screen and without the Adafruit libraries, and Serial Monitor stays the fallback interface. QR scanning and offline synchronization are deferred.

## Wiring and tools

The sketch is [activitymap_checkin.ino](esp32/activitymap_checkin/activitymap_checkin.ino). Select your actual ESP32 board in the Arduino IDE and install MFRC522 and ArduinoJson 7 (plus Adafruit SSD1306 and Adafruit GFX when `USE_OLED` is 1). The mapping below assumes a classic ESP32 DevKit using the default SPI pins; verify the selected board's pinout before wiring.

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

With the OLED (I²C, address 0x3C): SDA to GPIO 21, SCL to GPIO 4, see [schemas/02_cablage_rc522_oled.png](schemas/02_cablage_rc522_oled.png). Power the RC522 at 3.3V. Use USB power for the ESP32, a breadboard and jumper wires. Compatibility with actual Sejong student cards is a separate test; start with the supplied compatible tags.

## Configure

Copy [config.example.h](esp32/activitymap_checkin/config.example.h) to `config.h` beside the sketch. Enter the demo Wi-Fi, HTTPS API base URL, station secret and the backend TLS CA certificate. `config.h` is ignored by Git. The device never needs a Supabase key or a user token. Do not disable certificate verification to work around a connection problem.

**Clock and TLS:** On a cold boot the station synchronizes UTC using SNTP before sending any HTTPS request. Wi-Fi association alone is insufficient for certificate verification. If NTP is blocked by campus Wi-Fi, Serial Monitor reports `Time sync unavailable` and the device refuses check-in; use an approved network with NTP access. The synchronization attempt is bounded to 8 seconds and is retried on later requests. Never bypass certificate checks to make a demo work.

Provision the matching station record as described in [database setup](../database/README.md). Use a preconfigured demo Wi-Fi network; general Wi-Fi provisioning/fleet management is outside the pilot.

## Modes

One firmware, two modes. The station reads its mode from the API (`mode` in `/api/v1/hardware/assignment`, polled every 5 s). There is no compile-time mode: if your `config.h` still has an `ENROLLMENT_MODE` line, delete it.

- **EVENT** (default): check-in as described below.
- **ENROLLMENT**: an administrator switches the station in the app (Organisation → Stations → Start enrollment). It lasts 15 minutes, then the station returns to EVENT by itself (or sooner with "Back to event mode"). A card tap is sent to `POST /api/v1/hardware/enrollment-scan`; the administrator sees the card ID in the app for 2 minutes and links it to a username. Check-in is refused while the station is in this mode. The organizer's `y` confirmation is kept when the mode changes: going back to EVENT on the same event needs no new `y`. It is only reset when the assigned event itself changes.

Allow up to 5 s (plus the backend cold start) between the switch in the app and the screen change.

OLED / Serial texts (21 characters per line). Never a card UID or a name; the UID is no longer printed on Serial Monitor either.

| Situation | Line 1 | Line 2 |
|---|---|---|
| Enrollment mode, idle | `Enrollment mode` | `Scan your card` |
| Enrollment scan sent | `Card captured` | `See admin app` |
| Enrollment scan refused | `Scan refused` | `See admin app` |
| Unknown card (event mode) | `Unknown card` | `See organizer` |
| Known card, not registered | `Not registered` | `for this event` |
| Check-in done | `Arrival confirmed` | |
| Already checked in | `Already checked in` | |
| Window closed / not confirmed | `Check-in closed` | `See organizer` |

Manual enrollment (card ID typed in the app) accepts any valid hex ID, but a phone NFC app may show the UID reversed or in decimal: such an ID will not match what the RC522 reads and the card will stay "Unknown card". Prefer scanning on the station.

## Event check-in (EVENT mode)

1. Organizer creates an attendance-enabled event with a check-in window (any opening and closing times, opening first; no limit tied to the start or end, so it may outlast the event), then lists `/api/v1/stations` and assigns the available station using `PUT /api/v1/stations/{id}/assignment`.
2. Station retrieves the assignment over HTTPS. Organizer verifies its title/ID in Serial Monitor and types `y` to confirm.
3. Participant has already joined in the app, then taps their linked card during the window.
4. Firmware refreshes the assignment and sends `activity_id` and `card_uid` to `/api/v1/hardware/check-in`, with `X-Device-Key`.
5. Success is printed only after the server confirms it. The app polls the selected event's own participation. Measure the complete tap-to-screen delay.
6. A station can now carry several live events at once. Assigning a second event does not remove the first: the title then reads `N events` (e.g. `2 events`) and the station's `activity_id` stays the first assigned event, so the `y` confirmation is kept. Removing an event is done in the app (Organisation → Stations → Remove). Removing the first event changes that `activity_id`, so the `y` must be typed again.
7. One scan counts for every live event of the station: a participant registered to two open STANDARD events is recorded present for both at once. A TEST event accepts any card (see below). The station shows "Arrival confirmed" if at least one event accepts; otherwise the most precise refusal.

**Test mode ("User check (test)")**: only an administrator can set it on an event. Every card is accepted while the event is live, with no check-in window; presence is recorded only for the event's active participants. Forgetting a TEST event on a shared station is risky: the station then confirms arrivals even when the real event is closed. Set it back to COMPLETED (or unassign it) after the tests.

An unknown card or a card not registered for the event gets its own message (see Modes); neither counts as a success. A lost connection or rejected scan is not a success. No scans are queued offline. After connectivity is restored, the organizer can confirm a registered participant manually through the API while the window is open. A card tap records arrival, not identity or time spent at the event.

Firmware compilation on the selected toolchain, TLS connectivity, card reads and physical timing remain to be verified. Status lines go to Serial Monitor and, when `USE_OLED` is 1, to the OLED (never a card UID or a name).

Reader reference: [NXP MFRC522 data sheet](https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf).
