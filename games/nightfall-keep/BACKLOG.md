# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

> **Stand 20.12. (v0.150.0):** Powersprint. Vier SOFORT-Aufträge vom 20.12. in `FEEDBACK.md` „Offen“, in dieser Reihenfolge: Mauern ziehen (erledigt v0.150.0), Bewegung flüssig, Nebel statt Kartenende, Schwerer. Erledigte Items bis v0.149.3: `BACKLOG_ARCHIV.md`.

### Übergabenotiz (2026-12-20, v0.150.0)

- **Mauer ziehen:** Entwurf unter dem Finger in `src/wall-draft.js` (`beginDraft`/`moveDraft`/`holdDraft`/`draftPoints`, nur Ansicht). Einrasten in `src/sim/wall-snap.js` (`snapWallPoint`), Bau als Ganzes über `applyAction({ type: 'buildWallPath', points })`, Vorschau `planWallPath` (baut auf einer Kopie). Werte: `CONFIG.placement.wallLine`.
- **Eingabe:** `input.js` meldet `onDragHold` (Finger ruht 350 ms), `onPress`/`onPressEnd` (Ring vor dem langen Druck, 600 ms). Während des Ziehens rechnet nur `planWallLine(…, quick)` (ohne Umwege); die Umwege kommen beim Loslassen.
- **Leiste:** Mauer-Werkzeug und Mauer-Vorschau sind `.sheet.tool` (unten); ✓/✕ `ui.setWallConfirm` am Mauerende.
- **Gelände-Ränder:** `forestReach`/`hillReach`/`rockReach`/`poolReach`/`oreReach(c, a)`; nie `r` direkt. Bild einmal in `paintLandscape`.
- **Leistung:** Was still steht, als Bild mit `drawStamp`. Headless = Software-Raster; auf dem iPad prüfen.
- **Werkzeug:** `window.__game.start(map, seed)`, Bot aus `tests/helpers.js`; NK-Tests allein mit `--test-concurrency=8` (der Tempo-Test in `rules.test.js` kann unter Last rot sein: allein wiederholen).
- **Nächstes:** Auftrag 2 „Bewegung flüssig“ (erst messen), dann Nebel, dann Schwerer.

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
