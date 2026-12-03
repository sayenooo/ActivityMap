"""Génère les schémas SVG de la station ActivityMap. Usage: python gen_schemas.py <dossier_sortie>"""
import sys
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
FONT = "font-family='Segoe UI, Helvetica, Arial, sans-serif'"


def svg(w, h, body):
    return (f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}' {FONT}>"
            "<defs><marker id='a' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='8' markerHeight='8' orient='auto-start-reverse'>"
            "<path d='M0,0 L10,5 L0,10 z' fill='#333'/></marker></defs>"
            f"<rect width='{w}' height='{h}' fill='#ffffff'/>{body}</svg>")


def text(x, y, s, size=14, anchor="start", weight="normal", fill="#222", italic=False):
    st = " font-style='italic'" if italic else ""
    return f"<text x='{x}' y='{y}' font-size='{size}' text-anchor='{anchor}' font-weight='{weight}' fill='{fill}'{st}>{escape(s)}</text>"


def box(x, y, w, h, lines, fill="#eef4fb", stroke="#3b6ea5", size=14, rx=8, dash=False):
    d = " stroke-dasharray='6 4'" if dash else ""
    out = f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{rx}' fill='{fill}' stroke='{stroke}' stroke-width='2'{d}/>"
    top = y + h / 2 - (len(lines) - 1) * (size + 4) / 2 + size / 3
    for i, ln in enumerate(lines):
        out += text(x + w / 2, top + i * (size + 4), ln, size, "middle", "bold" if i == 0 else "normal")
    return out


def arrow(pts, label=None, lx=None, ly=None, color="#333", dash=False, size=12, both=False):
    d = " stroke-dasharray='6 4'" if dash else ""
    start = " marker-start='url(#a)'" if both else ""
    p = " ".join(f"{a},{b}" for a, b in pts)
    out = f"<polyline points='{p}' fill='none' stroke='{color}' stroke-width='2'{d} marker-end='url(#a)'{start}/>"
    if label:
        out += text(lx, ly, label, size, "middle", fill="#333")
    return out


# ---------------------------------------------------------------- câblage
ESP_R = ["D23", "D22", "TX0", "RX0", "D21", "D19", "D18", "D5", "TX2", "RX2", "D4", "D2", "D15", "GND", "3V3"]
ESP_L = ["EN", "VP", "VN", "D34", "D35", "D32", "D33", "D25", "D26", "D27", "D14", "D12", "D13", "GND", "VIN"]
ey = {n: 150 + i * 28 for i, n in enumerate(ESP_R)}
RC = ["SDA", "SCK", "MOSI", "MISO", "IRQ", "GND", "RST", "3.3V"]
ry = {n: 170 + i * 36 for i, n in enumerate(RC)}
OL = ["GND", "VCC", "SCL", "SDA"]
oy = {n: 580 + i * 30 for i, n in enumerate(OL)}

# (nom, couleur, broche ESP32, broche module, canal x, module)
RC_WIRES = [("MOSI", "#1e6fd9", "D23", "MOSI", 400), ("RST", "#e67e22", "D22", "RST", 440),
            ("MISO", "#8e44ad", "D19", "MISO", 480), ("SCK", "#2e9e44", "D18", "SCK", 520),
            ("SDA / SS", "#d4a600", "D5", "SDA", 560), ("GND", "#222222", "GND", "GND", 620),
            ("3.3 V", "#d62728", "3V3", "3.3V", 660)]
OLED_WIRES = [("OLED SDA", "#0aa5a5", "D21", "SDA", 700), ("OLED SCL", "#c2185b", "D4", "SCL", 730)]


def wire(y1, y2, cx, color, dash=False, x2=769):
    pts = f"296,{y1} {cx},{y1} {cx},{y2} {x2},{y2}"
    d = " stroke-dasharray='8 5'" if dash else ""
    return (f"<polyline points='{pts}' fill='none' stroke='#fff' stroke-width='8' stroke-linejoin='round'/>"
            f"<polyline points='{pts}' fill='none' stroke='{color}' stroke-width='4' stroke-linejoin='round'{d}/>")


def esp32(used):
    o = "<rect x='80' y='60' width='230' height='540' rx='10' fill='#1b1b1b' stroke='#000' stroke-width='2'/>"
    o += "<rect x='120' y='70' width='150' height='60' rx='4' fill='#c9c9c9' stroke='#888'/>"
    o += "<path d='M135 80 h20 v40 h20 v-40 h20 v40 h20 v-40 h20 v40' fill='none' stroke='#777' stroke-width='3'/>"
    o += "<rect x='150' y='190' width='92' height='150' rx='4' fill='#bdbdbd' stroke='#888'/>"
    o += text(196, 245, "ESP32", 13, "middle", "bold", "#333") + text(196, 262, "WROOM-32", 11, "middle", fill="#333")
    o += text(196, 290, "DevKit V1", 10, "middle", fill="#333") + text(196, 304, "30 broches", 10, "middle", fill="#333")
    o += "<rect x='160' y='590' width='70' height='30' rx='4' fill='#9e9e9e' stroke='#666'/>" + text(195, 640, "USB → laptop", 12, "middle", "bold")
    o += text(195, 365, "BOOT", 10, "middle", fill="#ccc") + "<rect x='180' y='370' width='30' height='16' rx='3' fill='#555'/>"
    o += text(195, 405, "EN", 10, "middle", fill="#ccc") + "<rect x='180' y='410' width='30' height='16' rx='3' fill='#555'/>"
    for i, n in enumerate(ESP_L):
        y = 150 + i * 28
        o += f"<circle cx='100' cy='{y}' r='6' fill='#d4af37' stroke='#7a5c00'/>" + text(112, y + 4, n, 11, fill="#aaa")
    for n, y in ey.items():
        on = n in used
        o += f"<circle cx='290' cy='{y}' r='{7 if on else 6}' fill='{'#ffd54f' if on else '#d4af37'}' stroke='#7a5c00'/>"
        o += text(278, y + 4, n, 12 if on else 11, "end", "bold" if on else "normal", "#fff" if on else "#aaa")
    return o


def rc522():
    o = "<rect x='760' y='120' width='280' height='380' rx='10' fill='#1f5fa8' stroke='#0d3b70' stroke-width='2'/>"
    for k in range(4):
        m = k * 14
        o += f"<rect x='{860 + m}' y='{150 + m}' width='{160 - 2 * m}' height='{320 - 2 * m}' rx='12' fill='none' stroke='#d9b65c' stroke-width='3'/>"
    o += text(940, 315, "RC522", 18, "middle", "bold", "#fff") + text(940, 335, "13,56 MHz", 12, "middle", fill="#e0ecff")
    for n, y in ry.items():
        o += f"<circle cx='775' cy='{y}' r='7' fill='#d4af37' stroke='#7a5c00'/>" + text(790, y + 5, n, 13, weight="bold", fill="#fff")
    o += text(790, ry["IRQ"] + 20, "(non connecté)", 10, fill="#cfe0ff", italic=True)
    return o


def oled():
    o = "<rect x='760' y='550' width='230' height='140' rx='8' fill='#0f2a4a' stroke='#000' stroke-width='2' stroke-dasharray='6 4'/>"
    o += "<rect x='830' y='565' width='145' height='85' fill='#000' stroke='#555'/>"
    o += text(902, 600, "SSD1306", 14, "middle", "bold", "#6ec6ff") + text(902, 620, "128×64 I²C", 12, "middle", fill="#6ec6ff")
    o += text(875, 680, "USE_OLED 1", 12, "middle", "bold", "#ffcc80")
    for n, y in oy.items():
        o += f"<circle cx='775' cy='{y}' r='7' fill='#d4af37' stroke='#7a5c00'/>" + text(788, y + 5, n, 12, weight="bold", fill="#fff")
    return o


def legend(x, y, rows):
    o = text(x, y, "Fil", 13, weight="bold") + text(x + 150, y, "ESP32", 13, weight="bold") + text(x + 250, y, "Module", 13, weight="bold")
    for i, (name, color, e, m, mod) in enumerate(rows):
        yy = y + 22 + i * 22
        o += f"<line x1='{x}' y1='{yy - 4}' x2='{x + 30}' y2='{yy - 4}' stroke='{color}' stroke-width='5'/>"
        o += text(x + 40, yy, name, 12) + text(x + 150, yy, "GPIO " + e[1:] if e.startswith("D") else e, 12) + text(x + 250, yy, f"{mod} {m}", 12)
    return o


def wiring(with_oled):
    h = 680 + 22 * (11 if with_oled else 7) + 70
    used = {w[2] for w in RC_WIRES} | ({w[2] for w in OLED_WIRES} if with_oled else set())
    b = text(40, 34, "Câblage station ActivityMap : ESP32 + RC522" + (" + OLED (USE_OLED 1)" if with_oled else ""), 22, weight="bold")
    b += text(40, 54, "Débrancher l'USB avant de câbler.  RC522 = 3,3 V uniquement (jamais 5V / VIN).  Numéros = GPIO sérigraphiés (D5 = GPIO 5).", 13, fill="#b00020")
    b += esp32(used) + rc522()
    for name, color, e, m, cx in RC_WIRES:
        b += wire(ey[e], ry[m], cx, color)
    rows = [(n, c, e, m, "RC522") for n, c, e, m, _ in RC_WIRES]
    if with_oled:
        b += oled()
        for name, color, e, m, cx in OLED_WIRES:
            b += wire(ey[e], oy[m], cx, color, dash=True)
        # dérivations alimentation depuis les fils GND / 3V3 du RC522
        for y0, cx, y1, color in [(ey["GND"], 620, oy["GND"], "#222222"), (ey["3V3"], 660, oy["VCC"], "#d62728")]:
            pts = f"{cx},{y0} {cx},{y1} 769,{y1}"
            b += f"<polyline points='{pts}' fill='none' stroke='#fff' stroke-width='8'/>"
            b += f"<polyline points='{pts}' fill='none' stroke='{color}' stroke-width='4' stroke-dasharray='8 5'/>"
            b += f"<circle cx='{cx}' cy='{y0}' r='6' fill='{color}'/>"
        rows += [("OLED SDA", "#0aa5a5", "D21", "SDA", "OLED"), ("OLED SCL", "#c2185b", "D4", "SCL", "OLED"),
                 ("OLED GND", "#222222", "GND", "GND", "OLED"), ("OLED VCC", "#d62728", "3V3", "VCC", "OLED")]
        b += text(40, h - 20, "GPIO 22 (SCL par défaut) est pris par RST du RC522 : le bus I²C de l'OLED utilise SDA = GPIO 21, SCL = GPIO 4 (Wire.begin(21, 4)).", 12, fill="#555", italic=True)
    else:
        b += text(40, h - 20, "SPI matériel (VSPI) par défaut de l'ESP32 : SCK 18, MISO 19, MOSI 23, SS 5. Brochage 38 broches différent : suivre les numéros GPIO.", 12, fill="#555", italic=True)
    b += legend(80, 680, rows)
    return svg(1100, h, b)


(OUT / "01_cablage_rc522.svg").write_text(wiring(False), encoding="utf-8")
(OUT / "02_cablage_rc522_oled.svg").write_text(wiring(True), encoding="utf-8")

# ---------------------------------------------------------------- architecture
b = text(40, 36, "Architecture du check-in RFID", 22, weight="bold")
b += box(30, 110, 130, 80, ["Carte RFID", "MIFARE (UID)"], "#fff8e1", "#c79100")
b += box(210, 110, 130, 80, ["RC522", "lecteur 13,56 MHz"], "#e3f2fd", "#1f5fa8")
b += box(390, 95, 170, 110, ["Station ESP32", "firmware", "activitymap_checkin"], "#e8f5e9", "#2e7d32")
b += box(610, 110, 150, 80, ["Hotspot Wi-Fi", "2,4 GHz WPA2"], "#f3e5f5", "#7b1fa2")
b += box(810, 95, 150, 110, ["API FastAPI", "HTTPS public", "(tunnel ou cloud)"], "#e8eaf6", "#303f9f")
b += box(1010, 110, 150, 80, ["Supabase", "PostgreSQL + RPC"], "#e0f2f1", "#00695c")
b += arrow([(160, 150), (208, 150)], "radio", 184, 140)
b += arrow([(340, 150), (388, 150)], "SPI", 364, 140)
b += arrow([(560, 150), (608, 150)], "Wi-Fi", 584, 140)
b += arrow([(760, 150), (808, 150)], "HTTPS", 784, 140)
b += arrow([(960, 150), (1008, 150)], "RPC", 984, 140)
b += box(390, 320, 170, 90, ["Laptop organisateur", "USB : alimentation +", "moniteur série (tape y)"], "#fafafa", "#616161")
b += arrow([(475, 318), (475, 207)], both=True)
b += text(485, 270, "USB série 115200", 12)
b += box(810, 320, 150, 90, ["App mobile", "participant (Expo)"], "#fff3e0", "#e65100")
b += arrow([(885, 318), (885, 207)], both=True)
b += text(895, 260, "HTTPS + session", 12) + text(895, 276, "polling 2 s", 12)
b += box(30, 470, 1130, 120, [""], "#fafafa", "#bdbdbd")
for i, s in enumerate([
        "Station → API :  GET /api/v1/hardware/assignment  (toutes les 5 s)   •   POST /api/v1/hardware/check-in  {activity_id, card_uid}",
        "Authentification station : en-tête X-Device-Key (secret ≥ 32 car.). En base : seulement son empreinte SHA-256 (table stations).",
        "Le certificat du serveur est vérifié (ROOT_CA). Aucune clé Supabase ni token utilisateur dans la station.",
        "Succès affiché seulement après confirmation du serveur. Pas de file hors ligne : réseau coupé = arrivée NON confirmée."]):
    b += text(50, 500 + i * 24, s, 13)
(OUT / "03_architecture.svg").write_text(svg(1190, 620, b), encoding="utf-8")

# ---------------------------------------------------------------- séquence
actors = [("Organisateur", 110), ("Participant", 280), ("Station ESP32", 470), ("API FastAPI", 680), ("Supabase", 870), ("App mobile", 1050)]
X = dict(actors)
H = 1010
b = text(40, 36, "Séquence d'un check-in (assignation → confirmation → badge → app)", 22, weight="bold")
for n, x in actors:
    b += box(x - 75, 60, 150, 44, [n], "#e8eaf6", "#303f9f")
    b += f"<line x1='{x}' y1='104' x2='{x}' y2='{H - 20}' stroke='#9e9e9e' stroke-dasharray='5 5'/>"
msgs = [
    ("Organisateur", "API FastAPI", "PUT /stations/{id}/assignment  {activity_id}"),
    ("API FastAPI", "Supabase", "assign_station (vérifie propriétaire)"),
    ("Station ESP32", "API FastAPI", "GET /hardware/assignment  (X-Device-Key, /5 s)"),
    ("API FastAPI", "Supabase", "hardware_assignment"),
    ("API FastAPI", "Station ESP32", "activity_id, title, check_in_open"),
    ("Station ESP32", "Organisateur", "série : « Assigned event: … »"),
    ("Organisateur", "Station ESP32", "tape « y » (confirmation)"),
    ("Participant", "Station ESP32", "pose la carte (UID lu)"),
    ("Station ESP32", "API FastAPI", "GET /hardware/assignment (rafraîchit)"),
    ("Station ESP32", "API FastAPI", "POST /hardware/check-in {activity_id, card_uid}"),
    ("API FastAPI", "Supabase", "hardware_check_in (verrou + règles)"),
    ("Supabase", "API FastAPI", "checked_in, duplicate"),
    ("API FastAPI", "Station ESP32", "200 OK"),
    ("Station ESP32", "Participant", "« Arrival confirmed »"),
    ("App mobile", "API FastAPI", "GET /activities/{id}/participation (2 s)"),
    ("API FastAPI", "App mobile", "attendance_status = CHECKED_IN"),
]
y = 150
for i, (a, c, label) in enumerate(msgs):
    x1, x2 = X[a], X[c]
    back = i in (4, 5, 11, 12, 13, 15)  # réponses en pointillés
    b += arrow([(x1, y), (x2 + (-8 if x2 > x1 else 8), y)], dash=back)
    b += text((x1 + x2) / 2, y - 7, f"{i + 1}. {label}", 12, "middle")
    y += 52
    if i == 6:
        b += f"<rect x='40' y='{y - 30}' width='1090' height='22' fill='#fff8e1'/>" + text(585, y - 14, "Station prête : événement confirmé et fenêtre de check-in ouverte", 12, "middle", "bold", "#8a6d00")
        y += 10
b += text(40, H - 4, "Erreurs (carte inconnue, non-membre, fenêtre fermée, assignation périmée, réseau) : la station affiche « Arrival NOT confirmed ».", 12, fill="#b00020")
(OUT / "04_sequence_checkin.svg").write_text(svg(1160, H + 10, b), encoding="utf-8")

# ---------------------------------------------------------------- firmware
def diamond(cx, cy, w, h, lines, size=13):
    o = f"<polygon points='{cx},{cy - h / 2} {cx + w / 2},{cy} {cx},{cy + h / 2} {cx - w / 2},{cy}' fill='#fff8e1' stroke='#c79100' stroke-width='2'/>"
    top = cy - (len(lines) - 1) * (size + 3) / 2 + size / 3
    for i, ln in enumerate(lines):
        o += text(cx, top + i * (size + 3), ln, size, "middle")
    return o


b = text(40, 36, "Logique du firmware (activitymap_checkin.ino)", 22, weight="bold")
C = 420
b += box(C - 140, 60, 280, 56, ["setup()", "Serial 115200, SPI, RC522 init"], "#e8f5e9", "#2e7d32")
b += arrow([(C, 116), (C, 146)])
b += diamond(C, 190, 240, 86, ["ENROLLMENT_MODE ?"])
b += arrow([(C + 120, 190), (700, 190), (700, 228)], "oui", 610, 182)
b += box(600, 230, 200, 50, ["Mode enrôlement", "pas de Wi-Fi"], "#fce4ec", "#ad1457", 13)
b += arrow([(C, 233), (C, 268)], "non", C + 22, 255)
b += box(C - 120, 270, 240, 46, ["connectWiFi()", "Wi-Fi STA, 10 s max"], size=13)
b += arrow([(C, 316), (C, 340)])
# Synchro NTP : revérifiée avant tout HTTPS (secureClockReady() dans request())
b += diamond(C, 380, 300, 80, ["secureClockReady() :", "synchro NTP ≤ 8 s ?"])
b += arrow([(C - 150, 380), (222, 380)], "non", 246, 372)
b += box(40, 356, 180, 48, ["« Time sync failed »", "Check-in disabled"], "#ffebee", "#c62828", 13)
b += text(130, 424, "pas de HTTPS ; nouvel essai", 11, "middle", fill="#555", italic=True)
b += text(130, 438, "à la requête suivante", 11, "middle", fill="#555", italic=True)
b += text(582, 374, "revérifiée aussi", 11, fill="#555", italic=True) + text(582, 388, "avant chaque HTTPS", 11, fill="#555", italic=True)
b += arrow([(C, 420), (C, 446)], "oui", C + 22, 438)
# show() : sortie unique des messages d'état
b += box(640, 60, 320, 70, ["show(ligne 1, ligne 2)", "→ Serial (toujours) + OLED (si USE_OLED 1)", "jamais d'UID ni de nom"], "#e0f7fa", "#00838f", 13)
b += arrow([(C + 140, 88), (638, 88)], dash=True)
# Suite du flux : décalée de DY pour faire place à l'étape NTP
DY = 100
b += arrow([(700, 280), (700, 433 + DY), (C + 6, 433 + DY)])
g = box(C - 200, 348, 400, 70, ["loop()  (mode check-in)", "toutes les 5 s : refreshAssignment()", "série « y » → confirmed = true"], "#e8eaf6", "#303f9f", 13)
g += arrow([(C, 418), (C, 448)])
g += diamond(C, 490, 240, 80, ["Carte présente ?"])
g += arrow([(C - 120, 490), (130, 490), (130, 383), (C - 202, 383)], "non : attendre 50 ms", 175, 480)
g += arrow([(C, 530), (C, 560)], "oui", C + 22, 550)
g += box(C - 120, 562, 240, 44, ["readUid() → hex majuscules"], size=13)
g += arrow([(C, 606), (C, 636)])
g += diamond(C, 676, 240, 80, ["ENROLLMENT_MODE ?"])
g += arrow([(C + 120, 676), (690, 676)], "oui", 600, 668)
g += box(692, 652, 200, 48, ["Serial.println(UID)", "(privé)"], "#fce4ec", "#ad1457", 13)
g += arrow([(C, 716), (C, 746)], "non", C + 22, 736)
g += diamond(C, 796, 300, 100, ["refreshAssignment() :", "confirmé ET fenêtre", "ouverte ?"])
# Branche « non » : requestFailed distingue requête échouée et fenêtre fermée.
# Colonne droite x 630-850 (centre 740), sans chevauchement :
#   boîte « échec » y 716-756 | losange y 771-821 | boîte « fermé » y 850-902
g += arrow([(C + 150, 796), (640, 796)], "non", 605, 788)
g += diamond(740, 796, 200, 50, ["requête échouée ?"], 12)
g += arrow([(740, 771), (740, 757)], "oui", 762, 768)
g += box(630, 716, 220, 40, ["« Arrival NOT confirmed »", "(requête échouée)"], "#ffebee", "#c62828", 12)
g += arrow([(740, 821), (740, 849)], "non", 762, 840)
g += box(630, 850, 220, 52, ["« Check-in closed »", "« See organizer »"], "#ffebee", "#c62828", 12)
g += arrow([(C, 846), (C, 876)], "oui", C + 22, 866)
g += box(C - 170, 878, 340, 46, ["POST /hardware/check-in {activity_id, card_uid}"], size=13)
g += arrow([(C, 924), (C, 954)])
g += diamond(C, 1000, 300, 90, ["HTTP 2xx ET", "checked_in = true ?"])
g += arrow([(C + 150, 1000), (690, 1000)], "non", 610, 992)
g += box(692, 974, 220, 52, ["« Arrival NOT confirmed »", "(réseau ou refus)"], "#ffebee", "#c62828", 13)
g += arrow([(C - 150, 1000), (90, 1000), (90, 1090), (C - 140, 1090)], "oui", 200, 992)
g += box(C - 140, 1066, 280, 48, ["« Arrival confirmed »  ou", "« Already checked in »"], "#e8f5e9", "#2e7d32", 13)
g += box(C - 140, 1150, 280, 44, ["PICC_HaltA(), pause 800 ms"], "#fafafa", "#616161", 13)
g += arrow([(C, 1114), (C, 1148)])
for x0, yy in ((892, 676), (850, 736), (850, 876), (912, 1000)):
    g += f"<line x1='{x0}' y1='{yy}' x2='960' y2='{yy}' stroke='#333' stroke-width='2'/>"
g += arrow([(960, 676), (960, 1172), (C + 142, 1172)])
g += arrow([(C - 140, 1172), (40, 1172), (40, 383), (C - 202, 383)], "retour loop()", 90, 1164)
b += f"<g transform='translate(0,{DY})'>{g}</g>"
(OUT / "05_firmware_logique.svg").write_text(svg(1000, 1215 + DY, b), encoding="utf-8")
print("ok", sorted(p.name for p in OUT.glob("*.svg")))
