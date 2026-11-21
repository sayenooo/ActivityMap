/* ESP32 + RC522 campus-pilot firmware. Board test still required.
   Libraries: MFRC522, ArduinoJson 7; ESP32 Arduino core.
   Confirm the assigned event in Serial Monitor with 'y' before scans.
   OLED feedback is optional; Serial is the first integration interface. */
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ArduinoJson.h>
#include <time.h>
#include "config.h"

constexpr int SS_PIN = 5;
constexpr int RST_PIN = 22;
MFRC522 reader(SS_PIN, RST_PIN);
String assignedActivity;
bool confirmed = false;
unsigned long lastPoll = 0;

// HTTPS requires the correct clock for CA certificate validation. Wi-Fi
// association alone does not guarantee that SNTP has synchronized after boot.
bool secureClockReady() {
  constexpr time_t EARLIEST_VALID_TIME = 1704067200; // 2024-01-01 UTC.
  if (time(nullptr) >= EARLIEST_VALID_TIME) return true;
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
  const unsigned long started = millis();
  while (time(nullptr) < EARLIEST_VALID_TIME && millis() - started < 8000) delay(100);
  if (time(nullptr) < EARLIEST_VALID_TIME) {
    Serial.println("Time sync unavailable. TLS and check-in NOT attempted.");
    return false;
  }
  return true;
}

bool connectWiFi() {
  if (WiFi.status() != WL_CONNECTED) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    const unsigned long started = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - started < 10000) delay(100);
    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("Network unavailable. Arrival NOT confirmed.");
      return false;
    }
  }
  return secureClockReady();
}

bool request(const char* path, const String* body, JsonDocument& result) {
  if (!String(API_BASE_URL).startsWith("https://") || !connectWiFi()) return false;
  WiFiClientSecure secure;
  secure.setCACert(ROOT_CA); // Do not replace with setInsecure().
  HTTPClient http;
  http.setTimeout(5000);
  if (!http.begin(secure, String(API_BASE_URL) + path)) return false;
  http.addHeader("X-Device-Key", DEVICE_KEY);
  http.addHeader("Content-Type", "application/json");
  int status = body ? http.POST(*body) : http.GET();
  bool ok = status >= 200 && status < 300;
  if (ok) ok = !deserializeJson(result, http.getString());
  if (!ok) {
    Serial.print("Request failed (HTTP "); Serial.print(status);
    Serial.println("). Arrival NOT confirmed.");
  }
  http.end();
  return ok;
}

bool refreshAssignment() {
  JsonDocument result;
  if (!request("/api/v1/hardware/assignment", nullptr, result)) return false;
  String next = result["activity_id"].as<String>();
  if (result["activity_id"].isNull()) next = "";
  if (next != assignedActivity) {
    assignedActivity = next;
    confirmed = false;
    Serial.print("Assigned event: "); Serial.println(result["title"] | "None");
    Serial.print("Event ID: "); Serial.println(assignedActivity);
    if (assignedActivity.length()) Serial.println("Organizer: verify this event, then type y.");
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

void setup() {
  Serial.begin(115200);
  SPI.begin();
  reader.PCD_Init();
  if (ENROLLMENT_MODE) Serial.println("Supervised test-card enrollment mode. Keep UID output private.");
  else connectWiFi();
}

void loop() {
  if (!ENROLLMENT_MODE) {
    if (millis() - lastPoll >= 5000) { lastPoll = millis(); refreshAssignment(); }
    if (Serial.available() && Serial.read() == 'y' && assignedActivity.length()) {
      confirmed = true; Serial.println("Event confirmed by organizer.");
    }
  }
  if (!reader.PICC_IsNewCardPresent() || !reader.PICC_ReadCardSerial()) { delay(50); return; }
  String uid = readUid();
  if (ENROLLMENT_MODE) {
    Serial.println(uid); // Only used with participant present and authorized team admin.
  } else if (refreshAssignment()) {
    JsonDocument payload;
    payload["activity_id"] = assignedActivity; // Server rejects stale event assignments.
    payload["card_uid"] = uid;
    String body;
    serializeJson(payload, body);
    JsonDocument result;
    if (request("/api/v1/hardware/check-in", &body, result) && (result["checked_in"] | false)) {
      Serial.println((result["duplicate"] | false) ? "Already checked in." : "Checked in.");
    }
  } else {
    Serial.println("Check-in unavailable or event unconfirmed. Ask the organizer.");
  }
  reader.PICC_HaltA();
  reader.PCD_StopCrypto1();
  delay(800);
}
