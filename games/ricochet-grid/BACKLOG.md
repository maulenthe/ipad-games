# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 05:05):** v0.5.0 ist komplett (VISION „v0.5“): Baum (`sim/tree.js`, `config.tree`), Leitstand und Banden (`sim/place.js`, Aktionen `place`/`band`), Innenring und Zielsuche in `units.js` (`advance()` bewegt Abpraller – die Vorschau `previewPath` nutzt denselben Code).
Alle Zahlen-Änderungen laufen über `state.rt.m` (`sim/mods.js` `recalc`: Module + Karten + Sets + Baum). Neue Wirkung = Schlüssel in `fx` + eine Stelle in der Sim (Test `economy.test.js` prüft die Schlüssel).
UI: Dock mit Reitern Shop · Baum · Aufstellung (`ui.shop(state, view, fresh)`), Ziehen auf dem Feld in `main.js` (`grab`).
Balance (16 Seeds): passiv fällt W4–5; Zufalls-Bot gewinnt nie, 1 von 16 kommt bis W16; guter Bot gewinnt 6/16, Median 14 Integrität – aber zweigipflig (einzelne Bauten gewinnen mit 50–100). Hebel: `hpGrowth2`, `waveTable` ab W11, Kern-Polster (`coreHp`-Quellen).
Nächster Schritt v0.7: 5 Gegner (Springer, Löscher, Störer, Dieb, Elite), Endboss Gegen-Kern, 13+ Module (Ziel 40), 6 Kerne, Archiv, Gefahr 0–5, Endlos. Danach v0.9: geführte erste Partie, eigene Modul-Icons, FPS-Messung, Balance.
`npm test` für alle Spiele dauert 9 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"`; den vollen Lauf in einem `git worktree` im Hintergrund.

- RG-004 v0.7 Inhalte voll, Kerne, Archiv, Gefahrstufen
- RG-005 v0.9 Politur, geführte erste Partie, Balance, 60 FPS

## Ideen

- Am Ende einer Sieg-Partie bleiben 30–130 Licht übrig (Ziel VISION: unter 30). Der Bot spart; prüfen, ob ein Mensch alles ausgibt.
- Einheit auf der Acht (Weber) per Leitstand drehen.
- Banden werfen eine eigene kleine Welle auf dem Band, wenn eine Einheit abprallt (heute nur Funken).
- Licht fliegt nach dem Einsammeln als Zahl zum Zähler (ART.md „Licht-Splitter“).

## Erledigt

- RG-001 v0.1 Kern-Schleife (v0.1.0)
- RG-002a Verschmelzen I–IV, Pendler, Spurleger, Splitter, Pulsar (v0.2.0)
- RG-002b 20 Wellen, Rammbock, 12 Einheiten, Stufe-IV-Wirkungen, Teiler, Schildträger (v0.3.0)
- RG-003a 27 Module, Sets, Level-up-Karten, Wette, Kredit, Aktie (v0.4.0)
- RG-003b Fähigkeitsbaum, Leitstand, Banden, Innenring, Zielsuche (v0.5.0)
