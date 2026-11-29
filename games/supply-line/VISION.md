# Supply Line – Spezifikation

> **Status:** Fokus-Spiel des Studios. Ziel: in ~2 Tagen (≈16 Sessions) ein fast serienreifer Release-Kandidat (v0.9).
> Festgelegt mit dem Gesellschafter am 2026-11-29.

## 1. Pitch

**Steampunk-Tower-Defense mit Nachschub.** Deine Dampfgeschütze feuern nur, solange deine Fabriken sie beliefern.
Sägewerk → Bolzenwerkstatt → Repetier-Armbrust. Erz + Kohle → Schmelze → Gießerei → Dampfmörser.
Bricht die Versorgung, verstummt die Front.

**Vorbilder:** Bloons TD 6 (Upgrade-Pfade, Wellenrhythmus, „Welle früher rufen“), Kingdom Rush (Lesbarkeit),
Factorio light (Ketten), Mini Metro / Thronefall (flacher Minimalismus).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | **45–90 Minuten** pro Karte, jederzeit pausierbar, Autosave |
| Setting | **Industrie / Steampunk** – Messing, Kupfer, Dampf, Zahnräder |
| Logistik | **Depot-Radius** – alles im Netz wird automatisch versorgt |
| Gegnerpfad | **Fester Pfad** (Gegner laufen einen vorgegebenen Weg) |
| Tempo | **Bauphase + Welle**, „Welle früher rufen“ bringt Bonusgold |
| Progression | **Upgrade-Bäume im Spiel** (Turm-Pfade + Technologiebaum innerhalb der Partie) |
| Grafik | **Minimalistisch-flach**, alles per Canvas gezeichnet |

## 3. Kern-Loop

1. **Bauphase** (Zeit läuft nicht): Rohstoffgebäude auf Rohstofffelder, Verarbeiter, Depots, Türme am Pfad, Upgrades, Forschung.
2. **Welle** (Zeit läuft, 1×/2×/3×, Pause jederzeit): Gegner laufen den Pfad. Produktion und Transport laufen weiter,
   Türme verbrauchen Munition. Der Spieler kann auch während der Welle bauen und upgraden.
3. **Welle vorbei** → Bauphase. Der Spieler kann die nächste Welle auch **früher rufen**: Bonusgold proportional zur verbleibenden Bauzeit-Ersparnis
   (Basis: 10 % des Wellenwerts + 1 Gold je verbleibender Sekunde des laufenden Wellentimers – genaue Werte in `config.js`).
4. **40 Wellen** pro Karte (+ Boss in Welle 20 und 40). Sieg nach Welle 40, Niederlage bei 0 Leben.
5. Nach dem Sieg optional **Endlos-Modus** auf derselben Karte (Highscore = erreichte Welle).

## 4. Logistik: Depot-Netz

- **Hauptquartier (HQ)** steht fest auf der Karte: Startdepot, Lager, Radius 4 Felder.
- **Depot** (baubar): Radius 3 Felder, muss **innerhalb des Radius** eines bestehenden Netz-Depots stehen → das Netz wächst wie ein Pilzgeflecht.
- **Netzregel:** Gebäude gehören zum Netz, wenn sie im Radius irgendeines verbundenen Depots stehen. Bauen außerhalb des Netzes ist nicht möglich.
- **Transport:** Güter wandern von Erzeugern über das Netz zu Verbrauchern. Sichtbar als **kleine farbige Punkte** (Lieferdrohnen/Karren),
  die von Gebäude zu Depot zu Gebäude fliegen. Jedes Depot hat einen **Durchsatz** (Güter pro Sekunde); ist er ausgelastet, stauen sich Güter → Engpass.
- **Verteilung:** Verbraucher fordern an, wenn ihr Eingangslager unter 50 % fällt; Priorität: Türme > Verarbeiter > Labor.
  Der Spieler kann pro Turm die **Priorität** auf „hoch“ stellen (z. B. an der Hauptfront).
- **Lager:** Das HQ puffert Güter (Kapazität 200 je Gut). Depot-Upgrade „Lagerhaus“ erhöht die Kapazität.
- **Depot-Stufen:** I (Radius 3, 4 Güter/s) → II (Radius 4, 8/s) → III (Radius 5, 14/s).

## 5. Rohstoffe und Ketten

Rohstofffelder sind auf der Karte fest platziert (Wald, Erzader, Kohleflöz, Ölquelle, Kupferader).

| Kette | Rohstoff → Zwischenprodukt → Munition | Turm |
|---|---|---|
| **A: Bolzen** (Start) | Holz (Sägewerk) → **Bolzen** (Bolzenwerkstatt, 1 Holz → 3 Bolzen) | Repetier-Armbrust |
| **B: Granaten** | Erz (Mine) + Kohle (Zeche) → **Eisen** (Schmelze, 1+1 → 1) → **Granaten** (Gießerei, 1 Eisen → 2 Granaten) | Dampfmörser |
| **C: Brandöl** | Öl (Pumpe) → **Brandöl** (Raffinerie, 1 → 4) | Flammenwerfer |
| **D: Spulen** | Kupfer (Mine) + Kohle → **Spulen** (Wickelei, 1+1 → 1) | Tesla-Spule (verbraucht 1 Spule pro 6 Entladungen) |

Freischaltung der Ketten B–D über den **Technologiebaum** (Abschnitt 8). Kohle wird von B und D gebraucht → gewollte Konkurrenz um Kohle.

## 6. Türme

Jeder Turm hat **2 Upgrade-Pfade à 3 Stufen** (Bloons-Regel: nur **ein** Pfad darf über Stufe 2 hinaus, der andere maximal Stufe 2).
Höhere Stufen kosten Gold **und** erhöhen den Munitionsverbrauch oder brauchen ein besseres Gut.

| Turm | Rolle | Pfad 1 | Pfad 2 |
|---|---|---|---|
| **Repetier-Armbrust** | schnell, Einzelziel, billig | *Präzision:* Reichweite → durchschlagende Bolzen → Scharfschütze (riesige Reichweite, hoher Schaden) | *Kadenz:* Doppelmagazin → Dreifachlauf → Bolzenhagel (Mehrfachziele) |
| **Dampfmörser** | Flächenschaden, langsam, kann nicht nah | *Sprengkraft:* größerer Radius → Splittergranaten → Großkaliber (Schaden ×3, Bosskiller) | *Taktik:* Rauchgranaten (verlangsamen) → Haftminen auf dem Pfad → Sperrfeuer |
| **Flammenwerfer** | kurze Reichweite, Schaden über Zeit, gegen Schwärme | *Glut:* längeres Brennen → brennende Pfütze auf dem Pfad → Inferno | *Druck:* Reichweite → Panzerbrechend (ignoriert Rüstung) → Feuerwalze |
| **Tesla-Spule** | Kettenblitz, zerstört Schilde | *Kette:* +2 Sprünge → +4 Sprünge → Gewitterturm | *Überladung:* Betäubung → Schildbrecher (doppelter Schaden an Schilden) → Überlast-Puls (Flächen-EMP) |

Zusatzgebäude: **Signalturm** (Support, Reichweite +15 % für Türme im Umkreis) und **Wartungshalle** (siehe unten).

### Wartungshalle (SL-014, ersetzt die geplante „Reparaturwerkstatt“)

**Entscheidung:** Gegner beschädigen keine Türme. Ein Reparatursystem wäre Pflege ohne Entscheidung (Klickorgie)
und würde das Balancing aller 40 Wellen verschieben. Die Halle wirkt stattdessen auf den Nachschub: Sie tauscht Eisen gegen Feuerkraft oder gegen Munition.

| Regel | Wert (in `config.js`) |
|---|---|
| Freischaltung | Forschung **„Wartung“** (Logistik, 110 FP, braucht „Kette B“) |
| Kosten | 90 Gold, Reiter „Türme“ |
| Umkreis | 3 Felder. Ein Turm bekommt nur die Wartung der **nächsten** Halle im Netz. Mehrere Hallen addieren sich nicht. |
| Gut | **Eisen** (Eingang 4). 1 Eisen reicht für 30 s Wellenzeit. Die Halle verbraucht nur Eisen, wenn eine Welle läuft und ein Turm im Umkreis steht. |
| Modus **Schnellfeuer** | +25 % Feuerrate. Jeder Schuss braucht 20 % weniger Munition, die Munition pro Minute bleibt gleich. |
| Modus **Sparbetrieb** | −30 % Munition pro Schuss. Die Feuerrate bleibt gleich. |
| Nachschub-Rang | wie Fabriken: nach Türmen, vor Laboren |

**Gegenspieler:** Die Gießerei und das Labor brauchen dasselbe Eisen. Jedes Eisen für die Halle fehlt dem Dampfmörser.
**Die Entscheidung:** Fehlen der Front Bolzen, wähle Sparbetrieb. Hat die Front genug Munition, aber zu wenig Feuerkraft, wähle Schnellfeuer.
Ohne Eisen wirkt die Halle nicht (Anzeige „Wartet auf Eisen“).

Jeder Turm zeigt: **Munitionsbalken** (rot blinkend bei leer), Reichweitenkreis bei Auswahl, Zielmodus (Erster / Letzter / Stärkster / Nächster).

## 7. Gegner (Steampunk-Automaten und Kreaturen)

| Gegner | Eigenschaft | Konter |
|---|---|---|
| **Läufer** | Standard | alles |
| **Schwarm** | viele kleine, schnell | Flammenwerfer, Bolzenhagel |
| **Panzerkäfer** | Rüstung (−X Schaden pro Treffer) | Mörser, Panzerbrechend |
| **Schildträger** | Energieschild absorbiert die ersten Y Schaden | Tesla |
| **Flieger** | fliegt (Mörser treffen nicht) | Armbrust, Tesla |
| **Heiler** | heilt Gegner im Umkreis | Fokus-Feuer, Scharfschütze |
| **Boss: Dampfkoloss** (Welle 20) / **Eiserner Leviathan** (Welle 40) | riesig, gepanzert, gibt beim Tod Schwarm frei | Kombination |

Die Wellen sind in `config.js` als Daten definiert (Typ, Anzahl, Abstand, Skalierung). Am Anfang jeder Bauphase zeigt eine **Wellenvorschau**
die Gegnertypen der nächsten Welle als Icons.

## 8. Technologiebaum (innerhalb der Partie)

- **Labor** (Gebäude) wandelt Güter in **Forschungspunkte (FP)** um (verbraucht z. B. Bolzen, Eisen, Brandöl, Spulen – höhere Güter = mehr FP).
- Drei Äste mit je 5–6 Knoten, Knoten kosten FP und setzen Vorgänger voraus:
  - **Industrie:** Kette B → Kette C → Kette D, schnellere Produktion, Doppelschicht (+25 % Output).
  - **Logistik:** Depot II, Depot III, Lagerhaus, Wartung (Wartungshalle, braucht Kette B), Express-Drohnen (+Durchsatz), Prioritätsrouten.
  - **Feuerkraft:** Stufe-3-Upgrades freischalten, Signalturm, Munitionseffizienz (−20 % Verbrauch), Notreserve (Türme speichern mehr Munition).
- Die Wahl des Asts ist eine echte Entscheidung: Wer früh Ketten freischaltet, hat schwächere Logistik und umgekehrt.

## 9. Wirtschaft

- **Gold:** Startkapital, Gold pro Kill, Wellenbonus am Ende jeder Welle, Bonus für früheres Rufen.
- **Kosten:** Gebäude und Upgrades kosten Gold. Abriss gibt 70 % zurück.
- **Kein Zins, kein Passiveinkommen** außer Wellenbonus – Gold kommt aus dem Kampf, Güter aus der Industrie.
- Ziel: Der Spieler soll ständig zwischen „mehr Industrie“ und „mehr Türme“ abwägen.

## 10. Karten

- **Karte 1 „Kohlental“** (v0.1–v0.9): langer S-Pfad, viel Wald nahe HQ, Erz/Kohle in der Mitte, Öl und Kupfer am Rand (Netz muss wachsen).
- **Karte 2 „Messingküste“** (Release-Kandidat): zwei Pfade, die sich vereinen; knappe Kohle.
- Karte 3 + Schwierigkeitsgrade (Leicht / Normal / Eisern) für v1.0.
- Kartengröße ca. 40×26 Felder à 48 px; Kamera mit Pan und Zoom, Startansicht zeigt HQ und Pfadanfang.

## 11. Bedienung (iPad)

- **Bauleiste unten** (große Icons, Kategorie-Tabs: Rohstoffe, Verarbeitung, Türme, Logistik). Gebäude antippen → antippen auf Karte = platzieren.
  Gültige Felder werden hervorgehoben, Netzradius wird beim Platzieren angezeigt.
- Gebäude antippen → **Infopanel** rechts: Status („Wartet auf Kohle“), Ein-/Ausgang pro Minute, Upgrades, Priorität, Abriss.
- **Oben:** Gold, Leben, Welle x/40, FP, Geschwindigkeit, Menü. **Unten rechts:** großer Button „Welle starten / früher rufen (+N Gold)“.
- **Overlay-Schalter:** Netz-Ansicht (Radien, Durchsatz-Auslastung pro Depot als Farbe: grün/gelb/rot).
- Long-Press auf Gebäude = Schnell-Info.

## 12. Look & Feel

Flach und minimalistisch: dunkles Grünbraun als Boden, **Messing (#d4a24c)**, **Kupfer (#c8743c)**, **Dampfweiß**, Rohstofffelder als klare Muster.
Gebäude als einfache geometrische Silhouetten mit Zahnrad-/Schornstein-Akzenten, kleine Dampfwolken bei Produktion.
Güterpunkte in Warenfarben (Holz braun, Bolzen hellbraun, Eisen grau, Granaten dunkelgrau, Öl schwarz, Brandöl orange, Spulen kupfer).
Sound: gestrichen (Gesellschafter, 2026-11-29). Das Spiel bleibt stumm.

## 13. Definition „fast serienreif“ (v0.9, Ziel nach ~2 Tagen)

- Karte 1 komplett spielbar über 40 Wellen inkl. 2 Bossen, Dauer 45–90 Minuten.
- Alle 4 Ketten, 4 Türme mit vollständigen Pfaden, Signalturm, Labor + Technologiebaum.
- Alle 7 Gegnertypen, Wellenvorschau, Welle früher rufen.
- Netz-Overlay, Infopanels, Munitions- und Engpass-Warnungen.
- Kurzes Tutorial (erste 3 Wellen mit Hinweisen), Statistik-Endscreen.
- Balancing per Bot-Simulation abgesichert: Ein passiver Bot verliert früh, ein solider Bot gewinnt knapp auf „Normal“.
- Keine Fehler im Smoke-Test, 60 FPS bei voller Karte, Spielstand übersteht Neustart.

## 14. Nicht-Ziele

Förderbänder, freies Straßenbauen, Multiplayer, In-App-Käufe, Meta-Progression zwischen Partien (ggf. nach v1.0).
