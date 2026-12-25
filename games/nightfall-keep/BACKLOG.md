# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

- **NK-195 Rest aus v0.154 (nach dem Test von Mauritz):** (a) Tore je Bergfried-Stufe mit eigenem Bild (heute: Fahne ab Stufe 2, Ecktürme an Steinmauern ab Burg). (b) Kronland, Steinkrone, Frostmark und Dornwald: Wer die Angriffsseite ignoriert, fällt dort oft erst nach Nacht 5. (c) Kronrat auf die neue Länge prüfen (12 Punkte, 12 Beschlüsse). (d) Ungenutzte Bilder löschen (`keep-castle*`, `keep-wood`, `gatehouse*`, `fire-trap*`), zusammen mit ihren Einträgen in `requests*.json`, sonst bestellt die Pipeline sie neu.

### Übergabenotiz (2026-12-26, v0.154.0)

- **Bergfried:** `state.castle.stage` (0–4), Werte `CONFIG.castle.stages`/`unlocks`, Logik `src/sim/keep.js`, Aktion `upgradeKeep`. Siedler: `settle()` in `actions.js`, `CONFIG.settlers`; Typen mit `settler: true` baut nur das Spiel.
- **Nächte:** ein Plan für alle Karten in `src/sim/waves.js` (`CONFIG.nights`), je Karte nur `pressure`, `foes`, `specials`, `boss`. Stärke in Plünderer-Werten (`enemies.*.weight`).
- **Morgenfrage:** `src/sim/morning-choice.js`; Schutz-Balken `sideDefence` in `weak-point.js` (geeicht an Bot-Nächten: unter 20 % fällt die Burg meist, ab 40 % fast nie; Endgegner-Nacht strenger).
- **Trupps:** `sendSquad` → `slot.post` an der Kaserne; `wallSections`, `freeSquads`, `onPost` in `troops.js`; Zeichnung `drawSquadSigns` in `render.js`.
- **Oberfläche:** `ui.setChoice`, `setBuildBar`; beim Setzen steht nur die Leiste `.sheet.tool`, ✓/✕ am Ort. Symbole in `src/icons.js`.
- **Balance:** Bots `goodBot`, `blindBot`, `defendBot` in `tests/helpers.js`, Schranken in `tests/five-stages.test.js`. Karten kippen steil: `pressure` in Schritten von 0,05 ändern und neu messen.
- **Bilder:** `node scripts/shots.mjs nightfall-keep --vp 1180x660`; Szene `taps` spielt die Anleitung mit echten Tipps.
- **Migration:** v28 → v29. Bewegung, Uhr, Nebel und Mauer-Ziehen sind unverändert.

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
