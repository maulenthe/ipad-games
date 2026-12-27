# Auftragseingang

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

> **Mauritz (26.12., v0.1 gespielt):** „Finde ich gut, die generelle Idee schon super. Aber kann man den Wirtschaftsaspekt sowie wo die Türme setzen noch spielerisch einbauen? Noch ist es mir zu nah an Mini Metro.“

(nichts offen)

## Übernommen

- [x] [SOFORT] (CEO, 2026-12-27) **v0.99.0 – Befunde der Gegenprobe 2:** Halt fällt nie still weg, Unmögliches beim Ziehen rot, eine Regel am Finger, Talwahl mit „Nehmen“, Spannung messen, leichte Punkte. → erledigt in v0.99.0 (`RELEASE.md`, Abschnitt „v0.99“)
- [x] [SOFORT] (CEO, 2026-12-27) **v0.4.0 – Korrektur-Runde nach Gegenprobe 1.** 15 Befunde des Testers rh-t1 (falsche Gold-Vorschau bei geteilter Mine, zwei teure Fehltipps, Sprung in Angriff 18 ohne Warnung, 14 Stellen geraten) an der Ursache beheben. → erledigt in v0.4.0 (`RELEASE.md`, Abschnitt „Gegenprobe 1“)
- [x] [SOFORT] (Gesellschafter über CEO, 2026-12-27) **v0.3.0 „Testreif“ – EIN Paket.** Das Spiel geht über TestFlight an Leute, die es nicht kennen. Jeder versteht es ohne Hilfe, spielt eine ganze Partie ohne Fehler, und jede Zahl stimmt. Maßstab `docs/RELEASE_CHECK.md`: Titel und Menü, Einführung nach den Tutorial-Regeln, „So spielst du“ mit Nachschlagen, Zahlen mit Quelle und Test, Spielstand von v0.2 als Testdatei, Härteprüfung, Icon. Schwächen „Zweites Depot“ und „Türme am Weg“ mit 64 Startwerten belegen. Keine neuen Systeme. → erledigt in v0.3.0 (Befunde und Belege in `RELEASE.md`; offen: Gegenprobe)
- [x] [SOFORT] (Gesellschafter über CEO, 2026-12-26) **v0.2.0 „Dein Tal“ – EIN Paket.** Railhold bekommt eine eigene Seele: Du baust Türme selbst, und dieselben Züge, die Munition bringen, holen auch das Geld. `VISION.md` anpassen (diese Vorgabe schlägt Regel 5 und 7).
  1. **Du setzt die Türme.** Turm aus der Leiste auf die Karte ziehen, frei platziert, Reichweite und getroffenes Wegstück live sichtbar. Zufällige Turm-Plätze entfallen. **Das Gelände zählt:** Hügel = mehr Reichweite, nah am Weg = mehr Treffer, aber der Feind greift an; Wald und Wasser sind gesperrt. Die gemalte Karte zeigt das ohne Text.
  2. **Züge verdienen Geld.** Auf der Karte liegen Ertragsorte (Sägewerk, Mühle, Mine). Eine Linie, die sie anbindet, bringt Gold zum Tor. **Der Kern der Entscheidung:** Ein Zug trägt entweder Munition oder Ertrag. Jeder Halt mehr macht die Linie reicher und die Türme hungriger. Zeige beim Ziehen beides: Zeit zwischen Lieferungen und Gold je Minute, vorher → nachher.
  3. **Gold kauft alles:** Turm, Zug, Wagen, Linie, Turm-Ausbau in zwei Stufen. Eine kleine Leiste unten mit höchstens 5 Dingen und Preis. Die Pause alle 2 Minuten entfällt; stattdessen gibt es nach jedem fünften Angriff eine besondere Wahl 1 aus 2, die das Tal verändert (z. B. Brücke, zweites Depot, Mine freilegen).
  4. **Ertragsorte liegen unbequem:** die reichsten nah am Weg des Feindes. Der Feind kann sie plündern; dann ruht der Ertrag, bis ein Zug vorbeikommt.
  5. **Eigenes Bild statt U-Bahn-Plan.** Linien als Gleise in der Landschaft (Schwellen, Damm, kleine Brücken), Züge als kleine Loks mit sichtbarer Ladung (Kisten hin, Säcke mit Gold zurück). Farbe und Form der Ware bleiben an Türmen und Depots klar lesbar.
  Dauer weiter etwa 20 Minuten; die lange Fassung mit Akten kommt danach. Höchstens 4 neue Bilder.
  **Balance:** nur Türme ohne Wirtschaft fällt in der zweiten Hälfte; nur Wirtschaft fällt im ersten Drittel; der gute Bot mischt und gewinnt 12–20 von 32. Mindestens zwei verschiedene Turm-Standorte und zwei Ertragsorte müssen sich in Bot-Messungen lohnen. → erledigt in v0.2.0
- [x] [SOFORT] (Gesellschafter über CEO, 2026-12-25) **v0.1.0 „Die erste Linie“ – EIN Paket.** Der Kern aus `VISION.md` spielbar, nach `ART.md`: eine Karte, eine Ware (dazu die zweite nach 8 Minuten, wenn die Zeit reicht), Linien ziehen mit Einrasten, Züge, Türme mit sichtbarem Vorrat, neue Turm-Plätze, Angriffe aus wechselnden Richtungen, alle 2 Minuten 1 aus 2, Sieg nach etwa 15 Minuten, Niederlage, Autosave, geführter Anfang durch Tun. Bilder 1–4 aus `ART.md` in `assets/requests.json` bestellen. `scenes.mjs`, `window.__smoke`, Tests, Bot-Schranken anlegen. **Das Ziehen der Linie muss sich großartig anfühlen** – wenn die Zeit knapp wird, dort bleiben. → erledigt in v0.1.0
- [x] [NORMAL] (Game-Lead, 2026-12-25) Bilder prüfen, sobald die Pipeline sie liefert: Türme und Depots bei 60 px lesbar, Tal ruhig genug für die Linien? → erledigt in v0.1.1
