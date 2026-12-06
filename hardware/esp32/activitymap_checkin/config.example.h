#pragma once
// Copy to config.h (ignored by Git). Never commit real values.
#define USE_OLED 1  // 0: no SSD1306 screen, no Adafruit libraries needed.
const char* WIFI_SSID = "YOUR_DEMO_WIFI";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
// Optional second network (e.g. phone hotspot + a fixed Wi-Fi). Leave "" to disable.
const char* WIFI_SSID_2 = "";
const char* WIFI_PASSWORD_2 = "";
const char* API_BASE_URL = "https://YOUR_BACKEND";  // No trailing slash.
const char* DEVICE_KEY = "REPLACE_WITH_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS";
const char* ROOT_CA = R"PEM(
-----BEGIN CERTIFICATE-----
REPLACE_WITH_THE_CA_CERTIFICATE_FOR_YOUR_HTTPS_BACKEND
-----END CERTIFICATE-----
)PEM";
