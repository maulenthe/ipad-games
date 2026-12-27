# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

- **Gegenprobe 4 (Release-Check):** ein neuer fremder Tester auf v0.99, nur Bilder und Finger. Befunde stehen danach in `RELEASE.md`.
- **Aus den Gegenproben offen:** „Turm versetzen“ als Vorschlag der Karte. · Ein Randpfeil kann kurz einen Preis auf dem Feld verdecken.
- **Am Gerät offen** (`RELEASE.md`, Abschnitt „Am Gerät offen“): Bildrate in Nacht 12, sichere Ränder, Anruf und Sperre, Gefühl beim Mauer-Ziehen, Urteil von Mauritz zu Mauern und Burg.
- **Nach dem Test:** NK-195 (b) Wer die Angriffsseite ignoriert, fällt auf vier Karten erst nach Nacht 5. · Kronrat: Eine Reihe allein ist für den Bot klar schwächer als mischen (B20).

### Übergabenotiz (2026-12-27, v0.99.0 „Bereit für Tester“)

- **Was heute Nacht wohl fällt:** `sim/night-forecast.js` lässt die Nacht auf einer Kopie laufen; `main.js countForecast` rechnet in Scheiben, `ui.js verdictText` zeigt den Satz. Der „Rat“ und die Bots urteilen weiter nur nach `holds`.
- **Gegenproben:** jeder Befund mit Ursache, Änderung und Beleg in `RELEASE.md` („Gegenprobe 3“, „2“, „1“); Tests `tests/gegenprobe3.test.js`, `gegenprobe2`, `gegenprobe`.
- **Karte des Morgens:** `sim/morning-choice.js` – jede Seite trägt ihren Schritt samt `action`; `after` ist auf einer Kopie gerechnet (`protectionAfter`). `holds` ist die eine Schwelle, `advise` die Reihenfolge. `houseSite` und `weak-point.js secureTowerSite` wählen die Plätze. Anzeige: `ui.js setChoice` (höchstens etwa 175 px hoch, Smoke prüft die Höhe; Szene `cardSize` misst sie).
- **Wo Gegner vorbeikommen:** `sim/exposure.js` (`exposedTo`, `besideRoad`) – Warnung beim Bauen, kein Vorschlag dort, keine grünen Punkte dort.
- **Tipps in der Nacht:** `sim/night-tap.js` – Trefferflächen (Schild der Mauer aus `renderer.squadSigns`, Mauer, Gegner, Burg über `keep.js keepAt`).
- **Wirkung eines Kaufs:** `ui.js guardLine` (Fenster je Ausbau, Leiste beim Bauen).
- **Eine Quelle je Zahl:** Reichweite `towerRange` / am Platz `siteRange`, Haus `houseIncome` / am Platz `siteIncome`, Morgen-Gold `morningIncome` (steht neben dem Gold).
- **Stolperstein:** `#ui > *` gibt jedem Kind Tipps; ein Streifen über der Karte braucht `#ui > .x { pointer-events: none }` (so nahm `.hud-bar` Tipps auf Türme weg).

## Frühere Prüfpunkte

1. **Freigabe.** Mauritz prüft Kronland, Steinkrone, Endlos und Bedienung auf dem iPad. (am Gerät offen)

## Später

- Zurückgestellt bis nach der ersten v1.0: NK-006 Heiliger Hain und weitere automatische Verteidigung

- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Hof am Waldrand: Bienenstöcke oder Obstbäume als kleiner Nahrungsbonus – nur, wenn „offene Wiese“ dafür nicht verliert (NK-086).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.
- Eigene Bilder für Langbogen- und Ballista-Turm je Material und für ein Tor von der Seite (heute Canvas auf dem Turmbild).
- Das Gebäude-Bild in der Bauvorschau auch für Mauern mit Tor (heute nur für Häuser und Türme).
- Ein Sieg-Bild je Karte mit dem eigenen Dorf statt der Burg allein.

## Erledigt

- v0.156.0: NK-196 (b) Langbogen und Ballista, NK-195 (c) Kronrat, NK-195 (d) alte Bilder, Prüfpunkt 2 (Rat nach der Niederlage), Prüfpunkt 3 (Nachbarschaftsboni). NK-196 (c) gestrichen (Wahl enger oder weiter Ring).

Bis v0.149.3: `BACKLOG_ARCHIV.md`.
