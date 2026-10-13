/*
  ActivityMap ESP32 + MFRC522 source-level prototype.
  Requires board testing before demo.

  Libraries:
  - MFRC522
  - ArduinoJson
  - ESP32 WiFi / HTTPClient

  Security:
  - use HTTPS for deployed demos;
  - DEVICE_KEY is a revocable station secret only;
  - never put Supabase service-role/database credentials on the ESP32.
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ArduinoJson.h>

#define SS_PIN 5
#define RST_PIN 22

MFRC522 reader(SS_PIN, RST_PIN);

const char* WIFI_SSID = "REPLACE_ME";
const char* WIFI_PASSWORD = "REPLACE_ME";
const char* API_URL = "http://YOUR_BACKEND/api/v1/hardware/check-in";
const char* DEVICE_KEY = "REPLACE_WITH_RANDOM_DEVICE_SECRET";
const char* ACTIVITY_ID = "REPLACE_WITH_ACTIVITY_UUID";

String uidToHex(const MFRC522::Uid& uid) {
  String value = "";
  for (byte i = 0; i < uid.size; i++) {
    if (uid.uidByte[i] < 0x10) value += "0";
    value += String(uid.uidByte[i], HEX);
  }
  value.toUpperCase();
  return value;
}

void connectWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }
}

void sendCheckIn(const String& credential) {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  HTTPClient http;
  http.begin(API_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);

  JsonDocument doc;
  doc["activity_id"] = ACTIVITY_ID;
  doc["credential_value"] = credential;
  doc["method"] = "NFC";

  String body;
  serializeJson(doc, body);

  int status = http.POST(body);
  String response = http.getString();

  // Replace Serial output with OLED / LED / buzzer feedback for the demo.
  Serial.print("HTTP ");
  Serial.println(status);
  Serial.println(response);

  http.end();
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  reader.PCD_Init();
  connectWiFi();
}

void loop() {
  if (!reader.PICC_IsNewCardPresent() || !reader.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  String credential = uidToHex(reader.uid);
  sendCheckIn(credential);

  reader.PICC_HaltA();
  reader.PCD_StopCrypto1();
  delay(1200);
}
