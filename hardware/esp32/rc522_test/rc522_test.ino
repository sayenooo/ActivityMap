/* Étape 1 : test de câblage RC522 seul (pas de Wi-Fi, pas de config.h).
   Même brochage que activitymap_checkin.ino. Ouvrir le moniteur série à 115200. */
#include <SPI.h>
#include <MFRC522.h>

constexpr int SS_PIN = 5;
constexpr int RST_PIN = 22;
MFRC522 reader(SS_PIN, RST_PIN);

void setup() {
  Serial.begin(115200);
  delay(500);
  SPI.begin();  // ESP32 VSPI par défaut : SCK 18, MISO 19, MOSI 23
  reader.PCD_Init();
  byte version = reader.PCD_ReadRegister(MFRC522::VersionReg);
  Serial.print("RC522 VersionReg = 0x"); Serial.println(version, HEX);
  if (version == 0x00 || version == 0xFF) Serial.println("ERREUR : lecteur non détecté, vérifier câblage/alimentation 3.3V.");
  else Serial.println("Lecteur détecté. Approchez une carte.");
}

void loop() {
  if (!reader.PICC_IsNewCardPresent() || !reader.PICC_ReadCardSerial()) { delay(50); return; }
  Serial.print("UID ("); Serial.print(reader.uid.size); Serial.print(" octets) : ");
  for (byte i = 0; i < reader.uid.size; i++) {
    if (reader.uid.uidByte[i] < 0x10) Serial.print("0");
    Serial.print(reader.uid.uidByte[i], HEX);
  }
  Serial.println();
  reader.PICC_HaltA();
  delay(800);
}