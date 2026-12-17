# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

> **Stand 17.12. (v0.149.3):** Kein offenes Item. NK 3.0 ist in allen 8 Punkten gebaut, der Auftrag ist geschlossen. Nächstes Item kommt aus einem Befund von QA, CEO oder Mauritz (Spaß-Tor: 10 Min. Graupass auf dem iPad). Erledigte Items bis v0.149.3: `BACKLOG_ARCHIV.md`.

### Übergabenotiz (2026-12-17, v0.149.3)

- **Gelände-Ränder:** `forestReach`/`hillReach`/`rockReach`/`poolReach`/`oreReach(c, a)`, Pfade `…Outline`; nie `r` direkt (nur Berge sind Kreise). Hügel brauchen das Original-Array (Sporn über `WeakMap`). Bild einmal in `paintLandscape`; Looks in `coast.js`, `moor.js`, `frost.js`, `autumn.js`, `ford.js`.
- **Bergfried/Festung:** Stufe `castleProjectLevel`, Werte `CONFIG.castle`, Fenster `openKeep`; `fortress(state).closed`, `ringChoices` nur auf Knopfdruck.
- **Schilder** über `drawBadge` (`render-signs.js`). **Gebäude-Details:** Boden-Props `village-props.js`, hohe Dinge `village-trades.js`, Schütze `tower-crew.js`.
- **Mauern:** je ein Bild je Mauer (`wallPic`); Holz im Gebäude-Durchgang (`depthKey`), Stein in Streifen (`stoneStrips`).
- **Leistung (60 FPS):** Was still steht, als Bild mit `drawStamp` (Props, Sockel, Wachen, Tore, Pforten, Schafe). Graupass Nacht 9 je Bild ≈ 360 Flächen, 310 Ellipsen, 530 Bilder. Messskript: Playwright, Canvas-Aufrufe je Aufrufer zählen. Headless = Software-Raster; auf dem iPad prüfen.
- **Werkzeug:** `window.__game.start(map, seed)`, Bot aus `tests/helpers.js` per `import()`; NK-Tests allein mit `--test-concurrency=8`.
- **Messung 17.12.** (Graupass Nacht 9, je Bild): rund 560 Flächen + Linien; größte Rest-Posten Dorfboden (Kiesel, Trittsteine, Laternen ≈ 105 + 38 Wege), Fackel-Props (19 × 5), Mauerfackeln. JS je Bild headless 9–14 ms, Abschalten des Wald-Winds ohne messbaren Unterschied – weiteres Sparen nur nach einer Messung auf dem iPad.
- **Nächstes (17.12.):** NK 3.0 geschlossen (`FEEDBACK.md` „Übernommen“, Stand je Punkt). Keine neue Probe und keine Optik-Scheibe vor dem Urteil von Mauritz (CSO 16.12.). Ein Lauf ohne neuen Befund in `FEEDBACK.md` „Offen“ endet ohne Änderung (nur Sperre). Alte Einträge: `*_ARCHIV.md`.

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
