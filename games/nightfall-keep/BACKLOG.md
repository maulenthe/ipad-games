# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

> **Stand 20.12. (v0.153.0):** Die vier SOFORT-Aufträge vom 20.12. sind gebaut: Mauern ziehen (v0.150.0), Bewegung flüssig (v0.151.0), Nebel (v0.152.0), Schwerer (v0.153.0). Erledigte Items bis v0.149.3: `BACKLOG_ARCHIV.md`.

- **NK-191 Schwerer, zweite Runde (aus Messung 20.12., `BALANCE.md`):** (a) Steinkrone, Dornwald, Kronland: Ein Dorf ohne Mauern gewinnt dort ohne Schaden an der Burg. Mache die Mauer dort nötig (z. B. Gegner, die Türme meiden oder Gebäude angreifen). (b) Frostmark, Rabenhöhe, Klippenwacht: gutes Dorf hält die Burg ≥ 91 %. Druck in kleinen Schritten heben, je Schritt messen (Karten kippen steil). Akzeptanz: `noWallBot` verliert auf jeder Karte mindestens 1 von 3 Seeds; `siegeBot` gewinnt 3 von 3 mit tiefster Burg < 85 % in 2 von 3.

### Übergabenotiz (2026-12-20, v0.153.0)

- **Bewegung:** `src/motion.js` hält je Gegner eine Ansicht (`Object.create(e)` mit eigenem `x`, `y`, `walk`); `rememberPositions(state)` vor jedem Sim-Schritt (main.js), `shownEnemies(state, alpha, dt)` im Renderer. Schritt-Pose `stepPose`, Werte `THEME.motion`. Der Renderer liest Gegner nur noch über diese Ansichten.
- **Uhr:** `step` macht genau einen Sim-Schritt. Zeitraffer = `timeLapse(state)` (Ziel) + `easeLapse` (weich), angewandt in `getSpeed` der Schleife. Die Sim-Ergebnisse sind gleich geblieben.
- **Bilder:** `drawSprite` zeichnet aus kleinen Kopien (256 px, `smallCopy`), nah herangezoomt aus der Datei; tiefe Nacht nur die Mondkopie; `warmSprite` baut Mondkopien am Tag vor.
- **Messen:** Playwright, `requestAnimationFrame` umhüllen (JS-Zeit je Bild), zwei Nächte nacheinander (kalt/warm). Headless = Software-Raster; unter Last mit `nice -n -15` messen. Rest-Spitze in der Dämmerung: zwei volle Geländebilder + Kronen doppelt.
- **Mauer ziehen:** `src/wall-draft.js` (Entwurf), `src/sim/wall-snap.js` (Einrasten), `applyAction({ type: 'buildWallPath', points })`, `planWallPath`. Eingabe: `onDragHold`, `onPress`/`onPressEnd` in `input.js`. Leiste `.sheet.tool`, ✓/✕ `ui.setWallConfirm`.
- **Nebel:** `src/fog.js` (`fogStart(paths)`, `fogAt`, `fogBounds` = Kameragrenze, `drawFog` nach den Figuren, vor den Schildern). Werte `CONFIG.map.fog`, `THEME.fog`. Kamera: `dragBy` (Gummiband), `settleCamera`, `onPanStart`/`onPanEnd` in `input.js`.
- **Werkzeug:** `window.__game.start(map, seed)`, Bot aus `tests/helpers.js`; NK-Tests allein mit `--test-concurrency=8` (der Tempo-Test in `rules.test.js` kann unter Last rot sein: allein wiederholen).
- **Balance:** Hebel `economy.castleIncome`, `nights.keepDamage`, `campaigns.<karte>.pressure` (waves.js), `difficulty`. Mehr Gegner verschiebt den Zufall: Tests mit festen Seeds neu messen. Bot `noWallBot` = Mauerfehler.
- **Nächstes:** NK-191, danach Befunde von Mauritz (iPad: Mauern ziehen, Ruckeln, Nebel).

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
