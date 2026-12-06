/* ESP32 + RC522 campus-pilot firmware. Board test still required.
   Libraries: MFRC522, ArduinoJson 7; ESP32 Arduino core.
   Confirm the assigned event in Serial Monitor with 'y' before scans.
   The station mode (EVENT or ENROLLMENT) is read from the API every 5 s; an admin
   switches it in the app (Organisation > Stations). No compile-time mode.
   OLED (SSD1306, I2C SDA 21 / SCL 4, 0x3C) is enabled by USE_OLED in config.h;
   with USE_OLED 0 no Adafruit library is needed. Serial always gets every message.
   Never show a card UID or a participant name on the OLED. */
#include <WiFi.h>
#include <WiFiMulti.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ArduinoJson.h>
#include <time.h>
#include "config.h"
#ifndef USE_OLED
#warning "USE_OLED missing in config.h: OLED disabled"
#define USE_OLED 0
#endif
#if USE_OLED
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#endif

constexpr int SS_PIN = 5;
constexpr int RST_PIN = 22;
MFRC522 reader(SS_PIN, RST_PIN);
String assignedActivity;
String assignedTitle;
bool confirmed = false;
bool enrollmentMode = false;  // Station mode from the API ("ENROLLMENT"); absent or other = event mode.
bool requestFailed = false;  // Last request() did not succeed (so "closed" would be a wrong message).
bool pollFailed = false;     // A background poll failed: re-show the idle prompt when it recovers.
unsigned long lastPoll = 0;
#if USE_OLED
Adafruit_SSD1306 oled(128, 32, &Wire, -1);
bool oledReady = false;
#endif

// Explicit prototypes: default arguments live here only, so the Arduino
// builder does not generate conflicting ones.
void show(const String& line1, const String& line2 = "");
bool request(const char* path, const String* body, JsonDocument& result, bool screen = true);
bool refreshAssignment(bool screen = true);
bool connectWiFi(bool screen = true);
bool secureClockReady(bool screen = true);

// Status feedback: always Serial, plus the OLED when USE_OLED is 1.
// Only generic status text goes through here: no UID, no participant name.
void show(const String& line1, const String& line2) {
  Serial.println(line2.length() ? line1 + " | " + line2 : line1);
#if USE_OLED
  if (!oledReady) return;
  oled.clearDisplay();
  oled.setTextSize(1);
  oled.setTextColor(SSD1306_WHITE);
  oled.setCursor(0, 0);
  oled.println(line1);
  oled.println(line2);
  oled.display();
#endif
}

// Idle prompt matching the current state (title cut to 14 chars: 21 chars per OLED line).
void showIdlePrompt() {
  if (enrollmentMode) show("Enrollment mode", "Scan your card");
  else if (!assignedActivity.length()) show("No event assigned");
  else if (confirmed) show("Event confirmed", "Scan your card");
  else show("Event: " + assignedTitle.substring(0, 14), "Organizer: type y");
}

// The backend body is always generic; the HTTP code is the only usable signal.
// Serial only (the OLED just says "Refused / error").
void explainFailure(int status) {
  if (status < 0) Serial.println("Hint: TLS, DNS or URL problem (wrong ROOT_CA, API_BASE_URL or no route to the backend).");
  else if (status == 401) Serial.println("Hint: DEVICE_KEY missing or not 32-256 characters.");
  else if (status == 403) Serial.println("Hint: station key refused (key hash not in stations, or station disabled).");
  else if (status == 404) Serial.println("Hint: station not found.");
  else if (status == 409) Serial.println("Hint: check-in window closed, stale event assignment, or station in enrollment mode.");
  else if (status == 422) Serial.println("Hint: invalid card UID.");
  else if (status == 503) Serial.println("Hint: backend has no database (check its .env).");
}

// HTTPS requires the correct clock for CA certificate validation. Wi-Fi
// association alone does not guarantee that SNTP has synchronized after boot.
bool secureClockReady(bool screen) {
  constexpr time_t EARLIEST_VALID_TIME = 1704067200; // 2024-01-01 UTC.
  if (time(nullptr) >= EARLIEST_VALID_TIME) return true;
  // Phone hotspots can be slow for the first SNTP answer: 3 servers, 30 s budget.
  configTime(0, 0, "time.google.com", "time.cloudflare.com", "pool.ntp.org");
  const unsigned long started = millis();
  while (time(nullptr) < EARLIEST_VALID_TIME && millis() - started < 30000) delay(200);
  if (time(nullptr) < EARLIEST_VALID_TIME) {
    Serial.println("Time sync unavailable. TLS and check-in NOT attempted.");
    if (screen) show("Time sync failed", "Check-in disabled");
    return false;
  }
  return true;
}

// screen=false for background polling: no OLED message (Serial stays silent too).
bool connectWiFi(bool screen) {
  if (WiFi.status() != WL_CONNECTED) {
    WiFi.mode(WIFI_STA);
    // WiFiMulti scans once and joins whichever known network is in range (strongest first).
    static WiFiMulti wifiMulti;
    static bool apsAdded = false;
    if (!apsAdded) {
      wifiMulti.addAP(WIFI_SSID, WIFI_PASSWORD);
      if (String(WIFI_SSID_2).length()) wifiMulti.addAP(WIFI_SSID_2, WIFI_PASSWORD_2);
      apsAdded = true;
    }
    wifiMulti.run(10000);
    if (WiFi.status() != WL_CONNECTED) {
      if (screen) show("Network unavailable", "Arrival NOT confirmed");
      return false;
    }
  }
  return secureClockReady(screen);
}

// screen=false for background polling: a transient error must not overwrite the idle prompt.
bool request(const char* path, const String* body, JsonDocument& result, bool screen) {
  requestFailed = true;
  if (!String(API_BASE_URL).startsWith("https://")) {
    if (screen) show("Refused / error", "Arrival NOT confirmed");
    return false;
  }
  if (!connectWiFi(screen)) return false;  // connectWiFi() already shows its own message.
  WiFiClientSecure secure;
  secure.setCACert(ROOT_CA); // Do not replace with setInsecure().
  HTTPClient http;
  // Render free tier can need ~50 s to wake up after 15 min idle (cold start).
  http.setTimeout(60000);
  if (!http.begin(secure, String(API_BASE_URL) + path)) {
    if (screen) show("Refused / error", "Arrival NOT confirmed");
    return false;
  }
  http.addHeader("X-Device-Key", DEVICE_KEY);
  http.addHeader("Content-Type", "application/json");
  int status = body ? http.POST(*body) : http.GET();
  bool ok = status >= 200 && status < 300;
  if (ok) ok = !deserializeJson(result, http.getString());
  if (!ok) {
    Serial.print("Request failed (HTTP "); Serial.print(status);
    Serial.println(").");
    if (!(status >= 200 && status < 300)) explainFailure(status);
    if (screen) show("Refused / error", "Arrival NOT confirmed");
  }
  http.end();
  requestFailed = !ok;
  return ok;
}

bool refreshAssignment(bool screen) {
  JsonDocument result;
  if (!request("/api/v1/hardware/assignment", nullptr, result, screen)) {
    if (!screen) pollFailed = true;
    return false;
  }
  const bool recovered = pollFailed;
  pollFailed = false;
  const bool nextMode = String(result["mode"] | "EVENT") == "ENROLLMENT";
  const bool modeChanged = nextMode != enrollmentMode;
  enrollmentMode = nextMode;
  if (modeChanged) {
    // The confirmation is kept on a mode change: back to EVENT on the same event needs no new "y".
    // It is only reset below when the assigned event itself changes.
    Serial.println(enrollmentMode ? "Station mode: ENROLLMENT" : "Station mode: EVENT");
  }
  String next = result["activity_id"].as<String>();
  if (result["activity_id"].isNull()) next = "";
  if (next != assignedActivity) {
    assignedActivity = next;
    confirmed = false;
    assignedTitle = String(result["title"] | "None");
    Serial.print("Assigned event: "); Serial.println(assignedTitle);
    Serial.print("Event ID: "); Serial.println(assignedActivity);
    showIdlePrompt();
  } else if (modeChanged || recovered) {
    showIdlePrompt();  // A poll failed earlier: put the prompt of the current state back.
  }
  return confirmed && assignedActivity.length() && (result["check_in_open"] | false);
}

String readUid() {
  String value;
  for (byte i = 0; i < reader.uid.size; i++) {
    if (reader.uid.uidByte[i] < 0x10) value += "0";
    value += String(reader.uid.uidByte[i], HEX);
  }
  value.toUpperCase();
  return value;
}

// Enrollment mode: hand the scanned card to the server; the admin reads it in the app.
// Nothing about the card is printed or shown here.
void submitEnrollmentScan(const String& uid) {
  JsonDocument payload;
  payload["card_uid"] = uid;
  String body;
  serializeJson(payload, body);
  JsonDocument result;
  if (!request("/api/v1/hardware/enrollment-scan", &body, result)) return;  // request() showed its message.
  if (result["captured"] | false) show("Card captured", "See admin app");
  else show("Scan refused", "See admin app");  // Enrollment: no arrival wording, no card data.
}

void setup() {
  Serial.begin(115200);
#if USE_OLED
  Wire.begin(21, 4);  // SDA 21, SCL 4 (GPIO 22 is RST of the RC522).
  oledReady = oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  if (!oledReady) Serial.println("OLED not found (check wiring, or address 0x3D). Continuing without screen.");
#endif
  show("ActivityMap", "Starting...");
  SPI.begin();
  reader.PCD_Init();
  connectWiFi();
}

void loop() {
  if (millis() - lastPoll >= 5000) { lastPoll = millis(); refreshAssignment(false); }
  if (Serial.available()) {
    const int key = Serial.read();  // Always drained; 'y' only counts in event mode.
    if (key == 'y' && !enrollmentMode && assignedActivity.length()) {
      confirmed = true; show("Event confirmed", "Scan your card");
    }
  }
  if (!reader.PICC_IsNewCardPresent() || !reader.PICC_ReadCardSerial()) { delay(50); return; }
  String uid = readUid();
  const bool checkInOpen = refreshAssignment();
  if (enrollmentMode) {
    submitEnrollmentScan(uid);
  } else if (checkInOpen) {
    JsonDocument payload;
    payload["activity_id"] = assignedActivity; // Server rejects stale event assignments.
    payload["card_uid"] = uid;
    String body;
    serializeJson(payload, body);
    JsonDocument result;
    if (request("/api/v1/hardware/check-in", &body, result)) {  // A failed request showed its own message.
      if (result["checked_in"] | false) {
        show((result["duplicate"] | false) ? "Already checked in" : "Arrival confirmed");
      } else {
        const String reason = String(result["reason"] | "");
        if (reason == "UNKNOWN_CARD") show("Unknown card", "See organizer");
        else if (reason == "NOT_REGISTERED") show("Not registered", "for this event");
        else show("Refused / error", "Arrival NOT confirmed");
      }
    }
  } else if (!requestFailed) {
    show("Check-in closed", "See organizer");  // A failed request already showed its own message.
  }
  reader.PICC_HaltA();
  reader.PCD_StopCrypto1();
  delay(800);
}
