# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

- **Gegenprobe 3 (Release-Check):** ein neuer fremder Tester auf v0.158, nur Bilder und Finger. Befunde stehen danach in `RELEASE.md`.
- **Aus Gegenprobe 2 offen:** „Turm versetzen“ als Vorschlag der Karte (7 Gold senkten beim Tester den Bedarf von 445 auf 303). Braucht einen eigenen Planer: Welcher Turm, wohin, mit welcher Wirkung.
- **Am Gerät offen** (`RELEASE.md`, Abschnitt „Am Gerät offen“): Bildrate in Nacht 12, sichere Ränder, Anruf und Sperre, Gefühl beim Mauer-Ziehen, Urteil von Mauritz zu Mauern und Burg.
- **Nach dem Test:** NK-195 (b) Wer die Angriffsseite ignoriert, fällt auf vier Karten erst nach Nacht 5. · Kronrat: Eine Reihe allein ist für den Bot klar schwächer als mischen (B20).

### Übergabenotiz (2026-12-27, v0.158.0 „Jede Zahl stimmt, jede Regel vorher“)

- **Gegenproben:** jeder Befund mit Ursache, Änderung und Beleg in `RELEASE.md` („Gegenprobe 2“, „Gegenprobe 1“); Tests `tests/gegenprobe2.test.js`, `tests/gegenprobe.test.js`.
- **Karte des Morgens:** `sim/morning-choice.js` – `sideEntry` (nächster Schritt, Preis `next`, Wirkung `after`), `houseStep` (Haus oder Markt), `bossSide` (Seite des Endgegners, vier Morgen vorher), `advise` (Reihenfolge des Rats). Kein Satz über das Gold mehr. Anzeige: `ui.js setChoice`.
- **Eine Quelle je Zahl:** Reichweite `synergies.js towerRange`, Gold eines Hauses `day.js houseIncome`, Teile eines Bonus `bonusParts`. Fenster, Karte und Sim lesen dieselbe Funktion.
- **Endgegner:** kommt über `waves.js bossRoad` (Straße der ersten Nacht). Schutz gegen ihn geeicht (`threat.bossStay`).
- **Schilder:** `ui.js coverRects` (Schild rückt darunter), `hideRects` (unter Fenster nicht gezeichnet, neben Eck-Knöpfen nach links). Beim Bauen keine Bonus-Schilder auf dem Feld: Zahlen stehen in der Leiste (`openPlacement`).
- **Nacht:** Verluste `sim/night-events.js newLosses`, gebrochene Mauer `troops.js wallBroken`, Burg als Posten `KEEP_POST`.
- **Kamera:** Jede Bewegung durch das Spiel gleitet (`main.js glideCamera`); der Finger bewegt sofort.
- **Bot der Gegenproben:** `tests/helpers.js cardBot` folgt nur dem Rat der Karte; Szenen `card-4` … `card-12-end`.
- **Stolperstein:** `#ui > *` gibt jedem Kind Tipps; Unsichtbares über der Karte braucht `pointer-events: none`.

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
