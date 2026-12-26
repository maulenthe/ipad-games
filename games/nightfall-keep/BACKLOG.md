# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

- **NK-196 Rest aus v0.155 (nach dem Test von Mauritz):** (a) Bildzeit einer Nacht-12-Burg am iPad messen; die Mauern kosten ohne Grafikkarte rund 5 ms je Bild. (b) Langbogen und Ballista unterscheiden sich im Dorf nur noch an Wimpel und Zeichen. (c) Siedlerhöfe stehen teils außerhalb des Rings.
- **NK-195 Rest aus v0.154:** (b) Kronland, Steinkrone, Frostmark und Dornwald: Wer die Angriffsseite ignoriert, fällt dort oft erst nach Nacht 5. (c) Kronrat auf die neue Länge prüfen (12 Punkte, 12 Beschlüsse). (d) Ungenutzte Bilder löschen (`keep-castle*`, `keep-wood`, `gatehouse*`, `fire-trap*`, `palisade-spikes`), zusammen mit ihren Einträgen in `requests*.json`, sonst bestellt die Pipeline sie neu.

### Übergabenotiz (2026-12-26, v0.155.0)

- **Mauern:** `src/sim/wall-shape.js` legt jede gezogene Mauer zurecht (`wallRuns`: Ecken, Kreuzungen, Ufer, Türme, Häuser), `planWallLine` nutzt den besten Teil, `planWallPath` alle. Werte `CONFIG.placement.wallShape`.
- **Bauplätze:** `src/sim/placement.js`: `inCourt` (Hof), `rowSpots` (Gassen), `towerSpot` (Ecke), `stepAside` (Haus rückt).
- **Material:** `building.level` einer Mauer = Bergfried-Stufe + 1, Werte `CONFIG.castle.walls`; Aussehen über `wallLook`. Turmbild `tower-stage-1..5`.
- **Zeichnen:** `queueWalls` in `render.js` legt Mauerstreifen, Tore und Ecken als Stücke mit Tiefe ab; `shownLook` macht die Welle.
- **Balance:** Schranken in `tests/five-stages.test.js`. Die Karten kippen steil, der Endgegner entscheidet. Nach jeder Änderung an Bau-Regeln neu messen.
- **Szenen:** `graupass-12`, `ford-12` (Dorf des guten Bots, Tag und `-night`), `messy` (unordentlicher Spieler), `grow` (Welle), `danger`.
- **Migration:** v29 → v30 zieht alte Mauern neu.

## Frühere Prüfpunkte

1. **Freigabe.** Mauritz prüft Kronland, Steinkrone, Endlos und Bedienung auf dem iPad.
2. **Niederlage.** Zeige einen passenden Rat und einen direkten Neustart für die Karte (QA).
3. **Bauvorschau.** Kennzeichne aktive Nachbarschaftsboni (QA).

## Später

- Zurückgestellt bis nach der ersten v1.0: NK-006 Heiliger Hain und weitere automatische Verteidigung

- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Hof am Waldrand: Bienenstöcke oder Obstbäume als kleiner Nahrungsbonus – nur, wenn „offene Wiese“ dafür nicht verliert (NK-086).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.

## Erledigt

Bis v0.149.3: `BACKLOG_ARCHIV.md`.
