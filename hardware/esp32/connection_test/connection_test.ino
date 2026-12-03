/* Step 2: Wi-Fi + NTP + HTTPS (CA certificate) test, then station key test.
   1. GET /health                          -> backend reachable over verified TLS.
   2. GET /api/v1/hardware/assignment      -> DEVICE_KEY accepted (X-Device-Key).
   Libraries: ArduinoJson 7; ESP32 Arduino core.
   Copy the same config.h as activitymap_checkin next to this sketch (ignored by Git). */
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <time.h>
#include "config.h"

// Same logic as the main firmware: the CA check needs a correct clock.
bool secureClockReady() {
  constexpr time_t EARLIEST_VALID_TIME = 1704067200; // 2024-01-01 UTC.
  if (time(nullptr) >= EARLIEST_VALID_TIME) return true;
  // Phone hotspots can be slow for the first SNTP answer: 3 servers, 30 s budget.
  configTime(0, 0, "time.google.com", "time.cloudflare.com", "pool.ntp.org");
  const unsigned long started = millis();
  while (time(nullptr) < EARLIEST_VALID_TIME && millis() - started < 30000) delay(200);
  if (time(nullptr) < EARLIEST_VALID_TIME) {
    Serial.println("Time sync unavailable. TLS and check-in NOT attempted.");
    return false;
  }
  return true;
}

// One HTTPS GET with the CA certificate. Returns the HTTP status (< 0: TLS/DNS/URL error).
int httpsGet(const char* path, bool sendKey, String& payload, unsigned long& elapsedMs) {
  WiFiClientSecure secure;
  secure.setCACert(ROOT_CA);  // Never replace with setInsecure().
  HTTPClient http;
  // Render free tier sleeps after 15 min idle: the first answer can take ~50 s (cold start).
  http.setTimeout(60000);
  const unsigned long t0 = millis();
  if (!http.begin(secure, String(API_BASE_URL) + path)) {
    elapsedMs = millis() - t0;
    return -1;
  }
  if (sendKey) http.addHeader("X-Device-Key", DEVICE_KEY);
  const int status = http.GET();
  elapsedMs = millis() - t0;
  if (status > 0) payload = http.getString();
  http.end();
  return status;
}

void setup() {
  Serial.begin(115200);
  delay(500);

  if (!String(API_BASE_URL).startsWith("https://")) {
    Serial.println("FAIL: API_BASE_URL must start with https://");
    return;
  }

  Serial.print("Connecting to Wi-Fi "); Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  unsigned long started = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - started < 15000) delay(200);
  if (WiFi.status() != WL_CONNECTED) {
    // Diagnostic: status code (1 = SSID not found, 4 = connect failed / wrong password, 6 = disconnected)
    Serial.print("FAIL Wi-Fi (2.4 GHz network? password?) status=");
    Serial.println(WiFi.status());
    // List the 2.4 GHz networks the ESP32 can actually see, with exact names in quotes
    WiFi.disconnect();
    int n = WiFi.scanNetworks();
    Serial.print("Networks visible: "); Serial.println(n);
    for (int i = 0; i < n; i++) {
      Serial.print("  \""); Serial.print(WiFi.SSID(i)); Serial.print("\"  RSSI ");
      Serial.print(WiFi.RSSI(i)); Serial.print("  ch "); Serial.println(WiFi.channel(i));
    }
    return;
  }
  Serial.print("Wi-Fi OK, IP "); Serial.println(WiFi.localIP());

  if (!secureClockReady()) return;
  Serial.println("Time sync OK");

  // Step 1: backend reachable over TLS.
  String payload;
  unsigned long elapsed = 0;
  int status = httpsGet("/health", false, payload, elapsed);
  Serial.print("GET /health status = "); Serial.print(status);
  Serial.print(" in "); Serial.print(elapsed); Serial.println(" ms");
  if (status != 200) {
    if (status == -11) Serial.println("FAIL: read timeout (TLS OK, server too slow: Render cold start? retry).");
    else Serial.println("FAIL: status < 0 = TLS/DNS (wrong CA or URL), otherwise server error.");
    return;
  }
  Serial.println("OK: " + payload);

  // Step 2: station key accepted by the backend.
  payload = "";
  status = httpsGet("/api/v1/hardware/assignment", true, payload, elapsed);
  Serial.print("GET /api/v1/hardware/assignment status = "); Serial.print(status);
  Serial.print(" in "); Serial.print(elapsed); Serial.println(" ms");
  if (status == 200) {
    JsonDocument doc;
    if (deserializeJson(doc, payload)) {
      Serial.println("Station key OK (assignment response not readable)");
    } else if (doc["activity_id"].isNull()) {
      Serial.println("Station key OK");
      Serial.println("No event assigned");
    } else {
      Serial.println("Station key OK");
      Serial.print("Assigned event: "); Serial.println(doc["title"] | "(untitled)");
    }
  } else if (status == 401) {
    Serial.println("FAIL: DEVICE_KEY missing or not 32-256 characters");
  } else if (status == 403) {
    Serial.println("FAIL: Key hash not in stations or station disabled");
  } else if (status == 404) {
    Serial.println("FAIL: station not found");
  } else if (status == 503) {
    Serial.println("FAIL: Backend has no database (.env)");
  } else if (status < 0) {
    Serial.println("FAIL: TLS/DNS error on the assignment request.");
  } else {
    Serial.println("FAIL: unexpected HTTP status.");
  }
}

void loop() {}
