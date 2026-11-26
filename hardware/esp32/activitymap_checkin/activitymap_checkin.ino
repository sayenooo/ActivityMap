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
#include "device_feedback_v304.h"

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

// Request returns true only for a parsed JSON object in a successful HTTP
// response. No request/response body, device key or card UID is logged here.
bool request(const char* path, const String* body, JsonDocument& result) {
  if (!String(API_BASE_URL).startsWith("https://") || !connectWiFi()) return false;
  WiFiClientSecure secure;
  secure.setCACert(ROOT_CA);
  HTTPClient http;
  http.setTimeout(5000);
  http.setConnectTimeout(5000);
  if (!http.begin(secure, String(API_BASE_URL) + path)) {
    Serial.println("HTTPS unavailable. Arrival NOT confirmed.");
    return false;
  }
  http.addHeader("X-Device-Key", DEVICE_KEY);
  http.addHeader("Content-Type", "application/json");
  const unsigned long started = millis();
  const int status = body ? http.POST(*body) : http.GET();
  const unsigned long elapsed = millis() - started;
  bool ok = false;
  if (status > 0) {
    const bool parsed = !deserializeJson(result, http.getString()) && result.is<JsonObject>();
    ok = status >= 200 && status < 300 && parsed;
    if (!ok) {
      const char* code = parsed && result["detail"].is<const char*>()
          ? result["detail"].as<const char*>() : "";
      Serial.println(deviceFeedbackV304(status, code));
    }
  } else {
    // A timeout can happen after the database committed. Never claim rejection
    // or success; refresh in app or retap to retrieve the idempotent result.
    Serial.println("Network/TLS failure. Arrival NOT confirmed by station; check app or retry.");
  }
  http.end();
  if (body) {
    Serial.print("Check-in HTTP request duration (ms): "); Serial.println(elapsed);
  }
  return ok;
}

bool refreshAssignment() {
  JsonDocument result;
  if (!request("/api/v1/hardware/assignment", nullptr, result) ||
      !result["check_in_open"].is<bool>() ||
      !result.containsKey("activity_id") ||
      !(result["activity_id"].isNull() || result["activity_id"].is<const char*>())) {
    // No stale confirmation survives loss of connectivity or malformed data.
    assignedActivity = ""; confirmed = false;
    return false;
  }
  String next = result["activity_id"].isNull() ? "" : result["activity_id"].as<String>();
  if (next != assignedActivity) {
    assignedActivity = next;
    confirmed = false;
    Serial.print("Assigned event: "); Serial.println(result["title"] | "None");
    Serial.print("Event ID: "); Serial.println(assignedActivity);
    if (assignedActivity.length()) Serial.println("Organizer: verify this event, then type y.");
  }
  if (!assignedActivity.length()) return false;
  return confirmed && result["check_in_open"].as<bool>();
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
    if (request("/api/v1/hardware/check-in", &body, result)) {
      const bool verified = result["checked_in"].is<bool>() && result["checked_in"].as<bool>() &&
        result["duplicate"].is<bool>() &&
        result["activity_id"].is<const char*>() &&
        result["activity_id"].as<String>() == assignedActivity &&
        result["attendance_status"].is<const char*>() &&
        result["attendance_status"].as<String>() == "CHECKED_IN" &&
        result["checked_in_at"].is<const char*>() &&
        result["checked_in_at"].as<String>().length() > 0;
      if (verified) {
        Serial.println(result["duplicate"].as<bool>() ? "Already checked in." : "Checked in.");
      } else {
        Serial.println("Unexpected server response. Arrival NOT confirmed by station; check app.");
      }
    } else {
      // On any uncertain/failed POST, require a fresh assignment confirmation.
      assignedActivity = ""; confirmed = false;
    }
  } else {
    Serial.println("Check-in window closed, assignment unconfirmed or connection unavailable. Ask the organizer.");
  }
  reader.PICC_HaltA();
  reader.PCD_StopCrypto1();
  delay(800);
}
