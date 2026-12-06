# Guide hardware ActivityMap : station de check-in ESP32 + RC522

Guide pas à pas pour monter, programmer, connecter et valider la station de check-in RFID.
Il suit le périmètre du pilote défini dans [README.md](../README.md), [REQUIREMENTS.md](../../docs/REQUIREMENTS.md) et [ARCHITECTURE.md](../../docs/ARCHITECTURE.md) :
**ESP32 + RC522 + 3 cartes de test**, retour par le moniteur série **et** par un écran OLED SSD1306 (intégré au firmware, désactivable avec `USE_OLED 0`).
QR, BLE, file d'attente hors ligne et score de fiabilité (présents dans la proposition V2) sont **hors pilote**. Ne les implémente pas sans accord de l'équipe.

---

## 0. Vue d'ensemble

![Architecture](../schemas/03_architecture.png)

Ce que fait la station :

1. **Avant tout HTTPS**, elle synchronise son horloge par NTP (8 s maximum). Le certificat du serveur n'est vérifiable qu'avec une heure correcte. Si la synchro échoue, elle affiche `Time sync failed / Check-in disabled` et **n'envoie rien** : aucun check-in n'est possible.
2. Toutes les 5 s, elle demande son **événement assigné** : `GET /api/v1/hardware/assignment`.
3. L'organisateur vérifie le titre affiché (moniteur série et OLED : `Event: <titre>` / `Organizer: type y`) et tape `y` pour confirmer.
4. Un participant pose sa carte. La station rafraîchit l'assignation puis envoie `POST /api/v1/hardware/check-in` avec `{activity_id, card_uid}`.
5. `Arrival confirmed` ne s'affiche **que si le serveur confirme**. Une erreur réseau n'est jamais un succès.

La station ne stocke **que** son propre secret (`DEVICE_KEY`). Jamais de clé Supabase ni de token utilisateur.

### Fichiers concernés

| Fichier | Rôle |
|---|---|
| `hardware/schemas/*.svg` / `*.png` | Schémas (câblage, architecture, séquence, firmware) ; `gen_schemas.py` les régénère |
| `hardware/esp32/rc522_test/rc522_test.ino` | Étape 4 : test du lecteur seul |
| `hardware/esp32/connection_test/connection_test.ino` | Étape 7.1 : test Wi-Fi + heure + HTTPS + clé de la station |
| `hardware/esp32/activitymap_checkin/activitymap_checkin.ino` | Firmware final (enrôlement + check-in + OLED) |
| `hardware/esp32/activitymap_checkin/config.example.h` | Modèle de configuration à copier en `config.h` (contient `USE_OLED`) |

---

## 1. Matériel

| Composant | Qté | Remarque |
|---|---|---|
| Carte ESP32 DevKit (ESP32-WROOM-32, 30 ou 38 broches) | 1 | Vérifie la sérigraphie des broches de **ta** carte |
| Module RC522 (MFRC522, 13.56 MHz) | 1 | Alimentation **3.3 V uniquement** |
| Cartes / badges MIFARE compatibles | 3 | Fournis avec le kit en général |
| Breadboard | 1 | |
| Fils Dupont mâle-femelle / mâle-mâle | ~10 | |
| Câble USB **data** (micro-USB ou USB-C selon la carte) | 1 | Certains câbles ne font que la charge |
| Laptop | 1 | Alimentation + moniteur série (c'est là qu'on tape `y`) |
| OLED SSD1306 128×64 I²C | 0–1 | Facultatif : sans écran, mets `USE_OLED 0`. Voir étape 12 |
| Hotspot téléphone 2,4 GHz WPA2 | 1 | Pas de réseau eduroam / entreprise |

Le RC522 est souvent livré avec des broches non soudées. Il faut souder le connecteur 8 broches (fer à souder, quelques secondes par point, sans court-circuit entre broches voisines). Un module non soudé, simplement enfoncé, donne des lectures aléatoires.

---

## 2. Installer l'environnement (Arduino IDE 2)

1. Installer [Arduino IDE 2](https://www.arduino.cc/en/software).
2. **Pilote USB** : brancher l'ESP32 et regarder dans le Gestionnaire de périphériques Windows → *Ports (COM et LPT)*.
   - Si rien n'apparaît : regarder la puce USB près du connecteur. `CP2102` → pilote Silicon Labs CP210x. `CH340` → pilote WCH CH340. Installer puis rebrancher.
   - Si toujours rien : changer de câble (câble charge seule).
3. **Support ESP32** : *File → Preferences → Additional boards manager URLs* :
   ```
   https://espressif.github.io/arduino-esp32/package_esp32_index.json
   ```
   Puis *Tools → Board → Boards Manager* → chercher **esp32 by Espressif Systems** → Install.
4. **Bibliothèques** : *Tools → Manage Libraries* :
   - **MFRC522** (by GithubCommunity / miguelbalboa)
   - **ArduinoJson** (by Benoit Blanchon), **version 7.x**
   - **Adafruit SSD1306** et **Adafruit GFX Library** (accepter les dépendances) : nécessaires seulement si `USE_OLED 1` (valeur par défaut)
5. **Carte** : *Tools → Board → esp32 → ESP32 Dev Module*. *Tools → Port* → le port COM de l'ESP32.
6. Le sketch de l'étape 4 sert aussi de premier test d'upload.

**Si l'upload bloque sur `Connecting....___`** : maintenir le bouton **BOOT** de l'ESP32 pendant que « Connecting » s'affiche, relâcher dès que le pourcentage d'écriture démarre.

---

## 3. Câblage RC522 → ESP32

**Débrancher l'USB pendant le câblage.**

![Câblage ESP32 + RC522](../schemas/01_cablage_rc522.png)

| RC522 | ESP32 | Couleur conseillée |
|---|---|---|
| 3.3V | **3V3** (jamais 5V/VIN) | rouge |
| GND | GND | noir |
| SDA (SS) | GPIO 5 | jaune |
| SCK | GPIO 18 | vert |
| MOSI | GPIO 23 | bleu |
| MISO | GPIO 19 | violet |
| RST | GPIO 22 | blanc |
| IRQ | non connecté | — |


Contrôles avant de brancher :
- Les numéros GPIO sont ceux sérigraphiés `D5`, `D18`… ou `G5`, `G18`… selon la carte, **pas** la position physique de la broche.
- Aucun fil sur `5V` / `VIN` côté RC522.
- Sur une breadboard standard, l'ESP32 DevKit est large : place-le à cheval sur la rainure centrale, ou utilise deux breadboards côte à côte, sinon les deux rangées de broches sont court-circuitées.

---

## 4. Test du lecteur seul (sans réseau)

Ouvrir `hardware/esp32/rc522_test/rc522_test.ino` :

```cpp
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
```

1. Upload (flèche →).
2. *Tools → Serial Monitor*, **115200 baud**. Appuyer sur **EN/RST** de l'ESP32 pour revoir le début.
3. Résultat attendu :
   - `VersionReg = 0x91` ou `0x92` (puce NXP). `0x12`, `0x88`, `0xB2` = clone, fonctionne en général.
   - `0x00` ou `0xFF` = **pas de communication SPI** → revoir SDA/SCK/MOSI/MISO, 3.3V, soudures.
4. Passer chaque carte à 1–3 cm : `UID (4 octets) : A1B2C3D4`.
5. **Vérifier que les 3 cartes ont un UID de 4, 7 ou 10 octets** (8, 14 ou 20 caractères hex). C'est ce que le backend accepte.

✅ Critère de sortie : les 3 cartes sont lues de façon fiable (10 passages sans échec chacune).
📝 Note dans `docs/STATUS.md` : modèle de carte ESP32, VersionReg, résultat des 3 cartes. **Ne publie pas les UID** (donnée privée).

Carte étudiante Sejong : test séparé, optionnel. Beaucoup de cartes étudiantes sont des MIFARE DESFire (UID 7 octets, lisible) ou utilisent un UID aléatoire (change à chaque lecture, **inutilisable**). Teste plusieurs lectures pour voir si l'UID est stable.

---

## 5. Rendre le backend accessible en HTTPS

L'ESP32 ne peut pas joindre `localhost` du laptop et le firmware refuse le HTTP simple. Il faut une URL `https://` publique.

### 5.1 Prérequis côté équipe (Anna + Zhansaya)

- Projet Supabase de test avec `database/schema.sql` appliqué (voir [database/README.md](../../database/README.md)).
- `backend/.env` (copie de `backend/.env.example`) rempli avec `SUPABASE_URL` et `SUPABASE_ANON_KEY` (la clé **anon**, jamais la clé service-role). Détails dans [backend/README.md](../../backend/README.md).

### 5.2 Option A, la plus rapide pour les tests : tunnel Cloudflare

Sur le laptop qui fait tourner le backend (depuis la racine du dépôt cloné, ici le dossier `Software engineer project`) :

```bash
cd "Software engineer project/backend"
python -m uvicorn app.main:app --env-file .env --reload --host 127.0.0.1 --port 8000
```

(Même commande que dans `backend/README.md`, mais en `127.0.0.1:8000` : seul le tunnel doit y accéder.)

Dans un second terminal ([installer cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)) :

```bash
cloudflared tunnel --url http://127.0.0.1:8000
```

Il affiche une URL du type `https://xxxx-yyyy.trycloudflare.com`. Vérifie dans un navigateur : `https://xxxx-yyyy.trycloudflare.com/health` → `{"status":"ok"}`, puis `/ready` → `{"status":"ready"}`.

⚠️ L'URL change à chaque redémarrage du tunnel → mettre à jour `config.h` et re-flasher, **et** la ligne de l'app mobile (ci-dessous).

**App mobile sur le même backend.** L'app lit son URL dans `EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL` (`mobile/api.ts`). Sans cette variable elle utilise `http://10.0.2.2:8000` (émulateur Android) ; `mobile/.env.example` et `mobile/eas.json` pointent vers le staging Render (`https://activitymap.onrender.com`). Pour le test, copie `mobile/.env.example` en `mobile/.env` et mets la **même URL HTTPS que `API_BASE_URL` de `config.h`** :

```
EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=https://xxxx-yyyy.trycloudflare.com
```

Puis relance l'app (Expo lit les variables au démarrage) : `scripts/start_mobile_demo_windows.ps1` (lanceur Windows cité dans `mobile/README.md`) ou, à la main, `cd mobile && npx expo start --clear`. Si le téléphone reste sur un autre backend, l'app et la station n'ont pas les mêmes événements ni les mêmes comptes.

### 5.3 Option B, pour la démo finale : déploiement (Render, Railway, Fly.io…)

URL stable, pas de laptop requis pour le backend. Commande de démarrage :
`uvicorn app.main:app --host 0.0.0.0 --port $PORT`, avec `SUPABASE_URL` et `SUPABASE_ANON_KEY` en variables d'environnement. À décider avec Zhansaya.

### 5.4 Récupérer le certificat CA racine

Le firmware vérifie le certificat du serveur (`setCACert`). **Ne jamais utiliser `setInsecure()`.**

Méthode navigateur (la plus simple) :
1. Ouvrir `https://TON_BACKEND/health` dans Chrome/Edge.
2. Cadenas → *La connexion est sécurisée* → *Le certificat est valide* → onglet **Détails**.
3. Dans la *hiérarchie*, sélectionner **le certificat tout en haut** (la racine, ex. `ISRG Root X1`, `GTS Root R4`, `Baltimore…`).
4. *Exporter* → format **Base64 (PEM)** → ouvrir le fichier dans un éditeur texte.

Méthode OpenSSL (Git Bash) pour voir la chaîne :

```bash
openssl s_client -connect xxxx-yyyy.trycloudflare.com:443 -servername xxxx-yyyy.trycloudflare.com -showcerts </dev/null 2>/dev/null | grep -E "s:|i:"
```

La dernière ligne `i:` donne le nom de la racine. Télécharge cette racine depuis le site de l'autorité (Let's Encrypt, Google Trust Services…), au format PEM.

Une racine reste valide des années. Un certificat intermédiaire change plus souvent. Prends donc la racine. Si le tunnel Cloudflare change de racine entre deux sessions, le symptôme est un `HTTP -1` sans rien avoir modifié : ré-exporte la racine.

---

## 6. Provisionner la station dans la base

### 6.1 Générer le secret de la station (≥ 32 caractères)

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Exemple de sortie (43 caractères) : `q3V...`. Garde-le hors du dépôt (gestionnaire de mots de passe).

### 6.2 Enregistrer son hash dans Supabase

Dans le **SQL Editor** de Supabase (accès propriétaire de la base, en général Anna) :

```sql
insert into public.stations(label, device_secret_hash)
values ('Station 01', encode(extensions.digest('COLLER_LE_SECRET_ICI', 'sha256'), 'hex'));

-- Admin de l'équipe (nécessaire pour l'enrôlement des cartes) :
insert into private.admins(user_id) values ('UUID_DU_COMPTE_ADMIN');
```

L'UUID d'un compte se trouve dans *Authentication → Users*.
Seul le **hash** va en base. Le secret en clair va **uniquement** dans `config.h`.

Révocation : `update public.stations set enabled = false where label = 'Station 01';`

---

## 7. Configurer le firmware (`config.h`)

1. Copier `hardware/esp32/activitymap_checkin/config.example.h` en **`config.h`** dans le même dossier. Il est déjà ignoré par Git (`hardware/**/config.h`).
2. Remplir (les valeurs ci-dessous sont des exemples, jamais de vraie valeur dans le dépôt) :

```cpp
#pragma once
// Copy to config.h (ignored by Git). Never commit real values.
#define USE_OLED 1  // 0: no SSD1306 screen, no Adafruit libraries needed.
const char* WIFI_SSID = "MonHotspot";
const char* WIFI_PASSWORD = "motdepasse";
const char* API_BASE_URL = "https://xxxx-yyyy.trycloudflare.com";  // Sans / final.
const char* DEVICE_KEY = "LE_SECRET_GENERE_A_L_ETAPE_6";
const char* ROOT_CA = R"PEM(
-----BEGIN CERTIFICATE-----
...contenu du PEM racine exporté à l'étape 5.4...
-----END CERTIFICATE-----
)PEM";
```

`USE_OLED` : `1` si l'écran est câblé (étape 12), `0` sinon. Un ancien `config.h` sans cette ligne désactive l'écran **sans erreur de compilation** : recopie la ligne depuis `config.example.h`.

**Wi-Fi** : l'ESP32 ne fonctionne qu'en **2.4 GHz** et ne gère pas le WPA2-Enterprise (login + mot de passe, type eduroam / Wi-Fi campus). Utilise un **partage de connexion de téléphone** en 2.4 GHz (sur iPhone : activer *Maximiser la compatibilité*). Le réseau doit aussi laisser passer le NTP (UDP 123) : sinon `Time sync unavailable` (voir §13).

### 7.1 Test de connexion

Copier ce même `config.h` dans `hardware/esp32/connection_test/` puis flasher [`connection_test.ino`](../esp32/connection_test/connection_test.ino) (bibliothèque ArduinoJson 7 requise ; pas besoin des bibliothèques Adafruit). Le test enchaîne : Wi-Fi, synchro de l'heure (NTP, 8 s maximum), `GET /health`, puis `GET /api/v1/hardware/assignment` avec l'en-tête `X-Device-Key`.

Moniteur série (115200), sortie attendue quand tout est bon :

```
Connecting to Wi-Fi MonHotspot
Wi-Fi OK, IP 192.168.x.x
Time sync OK
GET /health status = 200 in ~500-1500 ms
OK: {"status":"ok"}
GET /api/v1/hardware/assignment status = 200 in ~500-1500 ms
Station key OK
No event assigned
```

Si un événement est déjà assigné à la station, la dernière ligne devient `Assigned event: <titre>`. Un `status = 200` sur l'assignation **prouve que la clé de la station est bonne**.

Si ça échoue :
- `FAIL Wi-Fi (2.4 GHz network? password?)` → réseau 5 GHz, mot de passe, ou réseau entreprise.
- `Time sync unavailable. TLS and check-in NOT attempted.` → le réseau bloque le NTP : bascule sur un hotspot téléphone.
- `GET /health status = -1` (+ `FAIL: status < 0 = TLS/DNS ...`) → mauvais CA, URL erronée ou tunnel arrêté.
- `FAIL: DEVICE_KEY missing or not 32-256 characters` (HTTP 401) → régénère le secret (étape 6).
- `FAIL: Key hash not in stations or station disabled` (HTTP 403) → le hash en base ne correspond pas au secret, ou la station est `enabled = false`.
- `FAIL: station not found` (HTTP 404) → la station n'existe pas dans `public.stations`.
- `FAIL: Backend has no database (.env)` (HTTP 503) → `backend/.env` absent ou Supabase injoignable (logs uvicorn).

✅ Critère de sortie : `Station key OK` depuis l'ESP32.

---

## 8. Firmware final

![Logique du firmware](../schemas/05_firmware_logique.png)

Le fichier de référence est [`activitymap_checkin.ino`](../esp32/activitymap_checkin/activitymap_checkin.ino) : ouvre-le dans l'IDE, ne le recopie pas ici (une copie dans ce guide finit toujours par dériver). Bibliothèques : MFRC522, ArduinoJson 7 et, si `USE_OLED 1`, Adafruit SSD1306 + Adafruit GFX. Compile-le avant de continuer (étape 1 de la checklist, §14).

Points clés du comportement :
- **NTP d'abord** (`secureClockReady()`) : avant toute requête HTTPS, la station attend une heure valide (après le 01/01/2024) pendant 8 s au plus. Sinon : `Time sync unavailable. TLS and check-in NOT attempted.` sur Serial, `Time sync failed / Check-in disabled` sur l'OLED, et aucune requête n'est envoyée.
- **CA vérifié** : `setCACert(ROOT_CA)`, jamais `setInsecure()`. HTTPS uniquement (`API_BASE_URL` doit commencer par `https://`), timeout 5 s.
- **En-tête `X-Device-Key`** avec `DEVICE_KEY` sur toutes les requêtes. Corps du check-in : exactement `{"activity_id", "card_uid"}` (un champ en plus donne un 422). UID en hex majuscule sans séparateur.
- **Re-confirmation `y`** : toutes les 5 s l'assignation est relue ; si l'événement change, la confirmation est **réinitialisée** et il faut retaper `y` dans le moniteur série. Avant chaque scan l'assignation est relue aussi, et le serveur rejette un `activity_id` périmé.
- **Échec** : tout statut non-2xx affiche `Request failed (HTTP <code>).` puis une ligne `Hint: ...` sur Serial selon le code (401, 403, 404, 409, 422, 503, négatif). L'écran affiche seulement `Refused / error` + `Arrival NOT confirmed`. Quand la requête d'assignation du scan échoue (réseau, TLS, refus), l'écran garde ce message d'erreur : `Check-in closed / See organizer` n'apparaît que si le serveur répond et que la station n'est pas confirmée ou la fenêtre fermée.
- **Polling silencieux** : les relectures de fond (toutes les 5 s) n'écrivent jamais d'erreur sur l'écran. Quand une relecture réussit après un échec, l'écran réaffiche l'invite de l'état courant (`Event: ...` / `Organizer: type y`, ou `Event confirmed` / `Scan your card`, ou `No event assigned`).
- **OLED** (`USE_OLED 1`) : toute fonction d'état passe par `show()`, qui écrit toujours sur Serial et, si l'écran est présent, sur l'OLED. Jamais d'UID ni de nom de participant à l'écran. Si l'écran est introuvable, un message Serial le dit et le firmware continue sans écran.

Messages de `show()` (anglais, identiques sur Serial et OLED ; sur Serial les deux lignes sont séparées par ` | `) :

| Situation | Ligne 1 | Ligne 2 |
|---|---|---|
| Démarrage | `ActivityMap` | `Starting...` |
| Mode enrôlement | `Enrollment mode` | `Scan your card` |
| Scan d'enrôlement envoyé / refusé | `Card captured` / `Scan refused` | `See admin app` |
| Nouvel événement assigné | `Event: <titre, 14 caractères max>` | `Organizer: type y` |
| Aucune assignation | `No event assigned` | |
| Après `y` | `Event confirmed` | `Scan your card` |
| Check-in accepté | `Arrival confirmed` | |
| Carte déjà enregistrée | `Already checked in` | |
| Station non confirmée ou fenêtre fermée (le serveur a répondu) | `Check-in closed` | `See organizer` |
| Wi-Fi absent | `Network unavailable` | `Arrival NOT confirmed` |
| Refus ou erreur serveur / réseau | `Refused / error` | `Arrival NOT confirmed` |
| Heure non synchronisée | `Time sync failed` | `Check-in disabled` |

---

## 9. Comptes et appels API (préparation de la démo)

Tous les appels peuvent se faire depuis **`https://TON_BACKEND/docs`** (Swagger : bouton *Authorize* → coller le token). Ci-dessous en `curl` (Git Bash) pour pouvoir les rejouer.

```bash
API=https://xxxx-yyyy.trycloudflare.com
```

### 9.1 Créer 3 comptes de test + 1 organisateur

```bash
curl -s -X POST $API/api/v1/auth/register -H "Content-Type: application/json" \
  -d '{"display_name":"Test 1","email":"test1@example.com","password":"ChangeMe123!"}'
```

Répéter pour `test2`, `test3`, `orga` et `admin` (ce dernier doit ensuite être inséré dans `private.admins`, §6.2). Confirmer l'email si Supabase le demande (ou désactiver *Confirm email* dans le projet de test).

### 9.2 Se connecter (récupérer un token)

```bash
TOKEN_ORGA=$(curl -s -X POST $API/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"email":"orga@example.com","password":"ChangeMe123!"}' | python -c "import sys,json;print(json.load(sys.stdin)['access_token'])")
```

Même chose pour l'admin (`TOKEN_ADMIN`) et chaque participant (`TOKEN_P1`…).

---

## 10. Enrôlement supervisé des 3 cartes

Le mode se change depuis l'app, sans re-flasher : le firmware est le même, il lit son mode auprès de l'API (relecture toutes les 5 s). Il n'y a plus de `ENROLLMENT_MODE` dans `config.h` (supprime la ligne si elle existe encore), et l'UID n'est plus jamais affiché sur le moniteur série ni sur l'OLED.

1. Connecte-toi dans l'app avec un compte présent dans `private.admins` : **Organisation → Stations**.
2. Sur la station, touche **Start enrollment**. (Un organisateur peut aussi lier une carte inconnue depuis l'onglet Participants, §11.8 ; l'enrôlement par l'onglet Stations reste réservé aux admins.) Si un événement est assigné, l'app demande confirmation : les check-in de la station sont en pause pendant 15 min au plus. Compte jusqu'à 5 s (plus le démarrage à froid du backend) avant que l'écran passe à `Enrollment mode / Scan your card`.
3. Le participant est **présent**. Il passe sa carte sur la station → l'OLED affiche `Card captured / See admin app` (jamais l'UID).
4. L'app affiche l'ID de la carte (visible 2 min). Saisis le **username** exact du participant (sans `@`, 3 à 30 caractères), puis touche **Link card**. Une fois que tu as commencé à saisir, l'ID reste figé ; si une autre carte est scannée entre-temps, l'app affiche « A new card was scanned » et bloque **Link card** jusqu'à ce que tu touches **Use new card**.
5. Attendu : `✓ Card linked to @username`. Une carte déjà liée est signalée (« Already linked to an account ») ; une erreur 409 veut dire carte ou compte déjà lié, 403 que le compte n'est pas admin.
6. Répéter pour les 3 cartes / 3 comptes.
7. **Mode manuel** (sans scanner sur la station) : dans l'app, ouvre **Link a card manually**, saisis l'ID de la carte tel que la station le lit (hex, 8, 14 ou 20 caractères) et le username, puis **Link card**. Un ID relevé avec une appli NFC de téléphone peut être inversé ou décimal : il sera accepté mais la carte restera `Unknown card` à la station.
8. **Retour en mode event** : automatique après 15 min, ou tout de suite avec le bouton **Back to event mode**. La confirmation `y` est conservée si l'événement assigné n'a pas changé.

Équivalent API (token admin) : `POST /api/v1/admin/cards` avec `{"username":"alice_1","card_uid":"A1B2C3D4"}` → `201`.

Ne garde pas les UID dans un fichier partagé ou un commit.

---

## 11. Check-in de bout en bout

![Séquence de check-in](../schemas/04_sequence_checkin.png)

### 11.1 Créer un événement avec fenêtre de check-in

Règles (imposées par l'API et par la table) :
- `end_at > start_at`, fuseau horaire obligatoire ; aucune limite sur le choix des dates (passées ou lointaines) ;
- si le check-in est activé, les deux bornes sont requises (sinon elles sont nulles) ;
- `check_in_opens_at < check_in_closes_at` : aucune autre limite, la fenêtre peut commencer n'importe quand et dépasser `end_at`.

(Un événement fermé, terminé, annulé ou masqué, n'est plus modifiable.)

Le badge est donc accepté **de `check_in_opens_at` jusqu'à `check_in_closes_at`**. Passé `check_in_closes_at`, la station affiche `Check-in closed / See organizer`, même si l'événement n'est pas fini. La station reste réservée à l'événement jusqu'au plus tard de `end_at` et `check_in_closes_at`. Sur une base existante, appliquer dans l'ordre `database/migrations/20261203_station_modes.sql`, `20261203_checkin_no_limits.sql`, `20261203_station_multi_events.sql`, puis `20261207_station_single_event_participants.sql` (voir [database/README.md](../../database/README.md)).

Une station porte **un seul** événement à la fois. Assigner un autre événement la déplace : elle quitte l'ancien, et le titre affiché est celui du nouvel événement. Un événement en mode « User check (test) » accepte toute carte tant qu'il est actif : à repasser en `COMPLETED` après les essais (ses scans ne vont jamais dans la file des participants, §11.8).

```bash
# Un seul instant de référence, pour que START, OPEN et CLOSE restent cohérents.
NOW=$(date -u +%s)
START=$(date -u -d "@$((NOW+600))" +%Y-%m-%dT%H:%M:%SZ)    # maintenant + 10 min
OPEN=$(date -u -d "@$NOW" +%Y-%m-%dT%H:%M:%SZ)             # maintenant (aucune limite avant START)
CLOSE=$(date -u -d "@$((NOW+2400))" +%Y-%m-%dT%H:%M:%SZ)   # = START + 30 min (valeur d'exemple, aucune limite imposée)
END=$(date -u -d "@$((NOW+7200))" +%Y-%m-%dT%H:%M:%SZ)     # maintenant + 2 h

curl -s -X POST $API/api/v1/activities -H "Authorization: Bearer $TOKEN_ORGA" \
  -H "Content-Type: application/json" -d "{
  \"title\":\"Demo 1\",\"category\":\"Study\",\"location_name\":\"Sejong Hall\",
  \"latitude\":37.5509,\"longitude\":127.0738,
  \"start_at\":\"$START\",\"end_at\":\"$END\",
  \"attendance_enabled\":true,\"check_in_opens_at\":\"$OPEN\",\"check_in_closes_at\":\"$CLOSE\"}"
```

(Ces commandes sont à lancer dans **Git Bash** (`date -d` GNU), pas dans PowerShell. Avec elles la station accepte des badges pendant environ 40 minutes. Un titre plus long que 14 caractères serait tronqué sur l'écran : d'où `Demo 1`.)

Noter l'`id` renvoyé → `ACT1`.

### 11.2 Assigner la station

Depuis l'écran organisateur de l'app (la station apparaît dans la liste), ou :

Seules les stations **dont tu es propriétaire** (`managed_by`, voir [database/README.md](../../database/README.md)) sont proposées, et seulement à un événement dont tu es l'organisateur. Si la station porte déjà un autre événement, l'app demande « Move station? » avant de la déplacer.

```bash
curl -s $API/api/v1/stations -H "Authorization: Bearer $TOKEN_ORGA"
# → [{"id":"STATION_ID","label":"Station 01","activity":null,...}]

curl -s -X PUT $API/api/v1/stations/STATION_ID/assignment -H "Authorization: Bearer $TOKEN_ORGA" \
  -H "Content-Type: application/json" -d '{"activity_id":"ACT1"}'
```

### 11.3 Les participants rejoignent

Dans l'app mobile, ou :

```bash
curl -s -X POST $API/api/v1/activities/ACT1/join -H "Authorization: Bearer $TOKEN_P1"
```

### 11.4 Côté station

Moniteur série (115200), en moins de 5 s :

```
Assigned event: Demo 1
Event ID: ACT1...
Event: Demo 1 | Organizer: type y
```

L'OLED affiche `Event: Demo 1` / `Organizer: type y`. Le titre est coupé à 14 caractères à l'écran et sur la ligne `Event:` ; la ligne `Assigned event:` donne le titre complet.

Taper `y` + Entrée dans le champ d'envoi du moniteur → `Event confirmed | Scan your card`.

Passer la carte du participant 1 → `Arrival confirmed` (OLED et Serial), puis l'app affiche « Arrival confirmed · RFID » (rafraîchissement 2 s, donc en moins de 5 s au total).
Repasser la même carte → `Already checked in`.

### 11.5 Cas négatifs à valider (exigences FR-08, BR-07, BR-08)

Le corps de l'erreur du backend est toujours le même message générique : seul le **code HTTP** renseigne, d'où les lignes `Hint:` du firmware.

| Scénario | Résultat attendu sur la station |
|---|---|
| Carte non enrôlée | Réponse HTTP 200 avec `reason: UNKNOWN_CARD` ; écran : `Unknown card` / `See organizer` |
| Carte enrôlée mais participant pas inscrit à l'événement | Réponse HTTP 200 avec `reason: NOT_REGISTERED` ; écran : `Not registered` / `for this event` |
| Pas tapé `y` | `Check-in closed` / `See organizer` (le serveur a répondu) |
| Wi-Fi coupé (couper le hotspot) | `Network unavailable` / `Arrival NOT confirmed` au scan (le polling de fond n'écrit rien) ; jamais `Check-in closed` |
| Heure non synchronisée (NTP bloqué) | `Time sync unavailable...` (Serial), `Time sync failed` / `Check-in disabled` (écran) au scan ; jamais `Check-in closed` |
| Tunnel/backend arrêté | `Request failed (HTTP -1).` + `Hint: TLS, DNS or URL problem ...` ; écran `Refused / error` / `Arrival NOT confirmed` (pas `Check-in closed`) |
| `DEVICE_KEY` de moins de 32 caractères | `HTTP 401` + `Hint: DEVICE_KEY missing or not 32-256 characters.` |
| `DEVICE_KEY` d'au moins 32 caractères mais inconnue | `HTTP 403` + `Hint: station key refused ...` |
| Fenêtre de check-in fermée (avant `check_in_opens_at` ou après `check_in_closes_at`) | `Check-in closed` / `See organizer` |

Aucun de ces cas ne doit afficher `Arrival confirmed`.

### 11.6 Deuxième événement (réutilisation de la station)

1. Créer `Demo 2` (11.1) et l'assigner à la même station (11.2) : la station quitte `Demo 1` sans qu'il soit terminé. Terminer `Demo 1` reste recommandé pour qu'il ne serve plus : `curl -s -X PATCH $API/api/v1/activities/ACT1/state -H "Authorization: Bearer $TOKEN_ORGA" -H "Content-Type: application/json" -d '{"status":"COMPLETED"}'`
2. La station affiche le nouvel événement et **redemande `y`**. Confirmer, refaire les check-ins. Après une réassignation, la station demande encore une confirmation « y » au moniteur série quand l'event change (firmware : `confirmed = false` à chaque changement d'`activity_id`).
3. À vérifier sur le boîtier : pendant la réassignation, une station allumée qui envoie encore l'ancien `activity_id` reçoit `409` (`stale assignment`). On ne sait pas encore si le firmware recharge seul son assignation après ce 409 : si la station reste bloquée, le noter dans `docs/STATUS.md`.

### 11.7 Mesure du délai (exigence : ≥ 9/10 essais en moins de 5 s)

Chronomètre de téléphone : départ au contact carte, arrêt quand l'app affiche l'arrivée. Une arrivée ne s'efface pas (quitter/rejoindre la conserve, BR-03 et BR-09). Chaque essai demande donc un couple (événement, carte) pas encore enregistré : 3 cartes × 4 événements suffisent pour 10 essais.

**Attention à la fenêtre** : la station n'accepte des badges que jusqu'à START + 30 min (environ 40 min avec la commande du 11.1). Tous les essais d'un événement doivent tenir dans ce créneau. Pour 10 essais, prévois **4 événements espacés** (3 + 3 + 3 + 1 essais) : crée chaque événement juste avant ses essais (11.1) (`Demo 1` à `Demo 4`), **clôture l'événement précédent** (§11.6 étape 1, état `COMPLETED`), puis assigne le nouveau (11.2) : la station ne porte alors que ce nouvel événement, fais-le rejoindre par les 3 comptes (11.3), tape `y` à nouveau. Ne les crée pas tous d'avance : le premier fermerait avant la fin des suivants.

| Essai | Carte | Délai (s) | < 5 s ? | Remarque |
|---|---|---|---|---|
| 1 | | | | |
| … | | | | |
| 10 | | | | |

Reporter le tableau réel dans `docs/STATUS.md`.

### 11.8 Scans à traiter (onglet Participants)

Un scan qui n'est pas une arrivée (carte liée à un compte non inscrit, carte inconnue) est mis dans l'onglet **Participants** de l'événement, dans l'app organisateur. Ces scans n'arrivent dans l'onglet Participants que pendant la fenêtre de check-in ouverte : avant, le boîtier n'envoie rien. Il n'y a pas de notification système : un bandeau « New scan at … » et le badge « Participants (N) » apparaissent quand l'écran Organisation est ouvert (rafraîchissement de la file toutes les 5 s).

Trois cas :

1. **Inscrit** : pas de file. L'arrivée est écrite à l'instant (`RFID`). L'onglet Participants montre la liste arrivé / pas arrivé.
2. **Carte liée à un compte non inscrit** : la station affiche `Not registered` / `for this event`. La ligne `@username` « Not registered » a le bouton **Add to event** : l'organisateur inscrit le participant (la capacité est respectée). L'arrivée n'est pas écrite à ce moment : le participant repasse sa carte, la station affiche `Arrival confirmed`, et l'app « Arrival confirmed · RFID ».
3. **Carte inconnue** : la station affiche `Unknown card` / `See organizer`. La ligne « Participant without account » montre l'UID. Un tap ouvre un champ username ; l'organisateur choisit **Link and register** (lie la carte et inscrit le compte) ou **Link only** (lie seulement ; au scan suivant, la station affiche le cas 2).

Règles :
- l'organisateur ne lie que les cartes captées par **une de ses stations**, pendant que l'événement est **en cours** ;
- le username doit être exact (pas de recherche approchante) et le compte ne doit avoir encore aucune carte ;
- **une carte liée le reste** : il n'y a pas de déliaison dans l'app (seul un admin peut intervenir, en SQL). Vérifie le username avant de toucher le bouton : une faute lie la carte au mauvais compte ;
- **Link and register** sur un événement complet n'enregistre rien et ne lie pas la carte : elle reste dans la file ;
- les événements en mode TEST n'alimentent pas la file, et la file d'un événement terminé ou annulé est vidée ;
- l'UID n'apparaît que dans l'app organisateur, jamais sur l'OLED, et il est effacé de la file dès que la carte est liée.

Le firmware ne change pas pour ce parcours.

---

## 12. Écran OLED SSD1306

L'écran est **intégré au firmware** : plus aucune modification du code. Il suffit de :

1. câbler l'écran (12.1) ;
2. installer les bibliothèques **Adafruit SSD1306** et **Adafruit GFX Library** (étape 2.4) ;
3. avoir `#define USE_OLED 1` dans `config.h`.

Sans écran : `#define USE_OLED 0` dans `config.h`. Les bibliothèques Adafruit ne sont alors pas nécessaires et tous les messages restent sur le moniteur série. Tu peux valider le parcours complet sans écran, puis ajouter l'OLED ensuite.

### 12.1 Câblage

![Câblage avec OLED](../schemas/02_cablage_rc522_oled.png)

GPIO 22 (SCL par défaut) est déjà pris par RST du RC522. On utilise donc SCL sur GPIO 4 (le firmware appelle `Wire.begin(21, 4)`).

| OLED | ESP32 |
|---|---|
| VCC | 3V3 |
| GND | GND |
| SDA | GPIO 21 |
| SCL | GPIO 4 |

Adresse I²C : `0x3C` (valeur du firmware). Si ton écran est en `0x3D`, change l'adresse dans l'appel `oled.begin(...)` de `setup()`.

Si l'écran n'est pas détecté, le moniteur série affiche `OLED not found (check wiring, or address 0x3D). Continuing without screen.` et le firmware continue avec Serial seul.

Un RC522 et un OLED sur le même 3V3 avec un port USB faible peuvent provoquer un brownout (voir §13).

### 12.2 Ce que l'écran affiche

Voir le tableau des messages du §8. L'écran n'affiche **jamais** l'UID d'une carte ni le nom d'un participant (donnée privée). En mode enrôlement, l'UID reste uniquement sur le moniteur série.

---

## 13. Dépannage

| Symptôme | Cause probable | Action |
|---|---|---|
| Pas de port COM | Pilote / câble | CP210x ou CH340, câble data |
| `Connecting....___` puis échec | Mode boot | Maintenir **BOOT** pendant l'upload |
| Caractères illisibles dans le moniteur | Baudrate | 115200 |
| `VersionReg = 0x00/0xFF` | SPI / alimentation | Revoir SDA=5, SCK=18, MOSI=23, MISO=19, 3V3, soudures |
| Carte lue une fois sur deux | Distance / soudures | 1–3 cm, carte à plat, ressouder |
| `FAIL Wi-Fi` / `Network unavailable` | 5 GHz / Enterprise / mot de passe | Hotspot 2.4 GHz WPA2 |
| `Time sync unavailable. TLS and check-in NOT attempted.` (écran : `Time sync failed / Check-in disabled`) | Le réseau bloque le NTP (campus, hotspot filtré) | Passer sur un hotspot téléphone ; le firmware ne tente aucun HTTPS sans heure valide |
| HTTPS `-1` (`Hint: TLS, DNS or URL problem ...`) | CA, URL, tunnel arrêté | Ré-exporter la racine (elle peut changer entre deux sessions de tunnel), URL sans `/` final, tunnel actif |
| `HTTP 401` | `DEVICE_KEY` < 32 caractères | Régénérer (étape 6) |
| `HTTP 403` | Hash en base ≠ secret, ou station désactivée | Recalculer le hash, station `enabled` |
| `HTTP 404` | Station inconnue | Vérifier la ligne dans `public.stations` (indice Serial : `Hint: station not found.`) |
| `Unknown card` / `Not registered` (HTTP 200 avec `reason`) | Carte non enrôlée, ou participant pas inscrit à l'événement | Enrôler la carte (§10) ; faire rejoindre le participant |
| `HTTP 409` au check-in | Assignation périmée, fenêtre fermée | Vérifier assignation et fenêtre (§11.1) |
| `HTTP 422` | UID invalide | UID hex de 8, 14 ou 20 caractères ; revoir la carte |
| `HTTP 503` | Backend sans `.env` / Supabase injoignable | Logs uvicorn, `SUPABASE_URL` et `SUPABASE_ANON_KEY` |
| `Assigned event: None` / `No event assigned` | Station non assignée | Étape 11.2 |
| `Check-in closed / See organizer` | Pas de `y`, ou fenêtre fermée (avant `check_in_opens_at`, après `check_in_closes_at`) | Taper `y` ; recréer un événement (11.1) |
| `OLED not found ...` | Câblage SDA/SCL, adresse 0x3D, `USE_OLED 1` sans écran | Revoir l'étape 12, ou mettre `USE_OLED 0` |
| Erreur de compilation `Adafruit_SSD1306.h: No such file` | Bibliothèques Adafruit absentes avec `USE_OLED 1` | Les installer (étape 2.4) ou mettre `USE_OLED 0` |
| Reset en boucle (`Brownout detector`) | Alimentation USB faible (RC522 + OLED) | Autre port USB / câble court |
| `config.h: No such file` | Fichier non copié | Copier `config.example.h` → `config.h` dans **le dossier du sketch** |

---

## 14. Checklist de bout en bout (à cocher et reporter dans `docs/STATUS.md`)

1. **Environnement et lecteur** : Arduino IDE 2, core esp32, MFRC522, ArduinoJson 7, Adafruit SSD1306 + GFX. `rc522_test` : `VersionReg` différent de `0x00`/`0xFF`, les 3 cartes lues 10 fois chacune sans échec. `activitymap_checkin` **compile** (avec `USE_OLED 1`, et avec `0` si tu veux tester l'option).
2. **Backend en HTTPS** (tunnel ou déploiement) : `/health` → `{"status":"ok"}`, `/ready` → `{"status":"ready"}`.
3. **Supabase de test** : `database/schema.sql` appliqué, *Confirm email* désactivé ; `backend/.env` rempli.
4. **App mobile** : `mobile/.env` avec `EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=<même URL HTTPS que dans config.h>`, app relancée (§5.2) ; le téléphone et la station doivent passer par le même backend, donc le même projet Supabase.
5. **Comptes** test1, test2, test3, orga et admin créés (§9.1) ; l'app organisateur est connectée avec `orga`, propriétaire de l'événement et de la station (`managed_by`, voir database/README.md) : `assign_station` l'exige.
6. **Station provisionnée** : hash SHA-256 en base, secret uniquement dans `config.h` ; compte admin dans `private.admins`.
7. **`connection_test`** : `Wi-Fi OK`, `Time sync OK`, `GET /health status = 200`, `Station key OK`.
8. **Enrôlement des 3 cartes** depuis l'app (Organisation → Stations → Start enrollment, puis Link card) ; retour en mode event automatique ou via le bouton, sans re-flash.
9. **Événement 1** créé avec la fenêtre du §11.1 (ouverture maintenant, fermeture START + 30 min), station assignée depuis l'app organisateur ; l'écran affiche le titre (`Event: ...` / `Organizer: type y`) ; `y` tapé → `Event confirmed`.
10. **3 participants** rejoignent dans l'app ; chaque badge → `Arrival confirmed` (OLED et Serial) ; l'app participant affiche « Arrival confirmed · RFID » en moins de 5 s ; second passage → `Already checked in`.
11. **Cas négatifs** du §11.5 (carte inconnue, non inscrit, pas de `y`, Wi-Fi coupé, NTP bloqué, backend arrêté, mauvaise clé, fenêtre fermée) : jamais `Arrival confirmed`.
12. **Événement 2** : réassignation de la station (clôturer le premier est recommandé), nouveau `y`, check-ins OK.
13. **10 essais chronométrés**, au moins 9 sous 5 s, avec les événements espacés du §11.7 ; tableau réel dans `docs/STATUS.md`.

Références : [NXP MFRC522 datasheet](https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf), [Arduino-ESP32](https://docs.espressif.com/projects/arduino-esp32/en/latest/).
