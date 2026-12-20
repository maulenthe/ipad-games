# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 06:15):** v0.6.5: 43 Module (`config.modules`, Seltenheit 0–3; neue Wirkungen `curve`, `stack`, `twin`, `echo`, `range`, `wallSlow`, `pulseR`, `edgeLight`, `insure`, `revive`; Tests `modules.test.js`), `SAVE_VERSION` 5. 10 Gegner-Typen + 2 Bosse (`config.enemies`, Regeln in `sim/enemies.js`: `moveThief`, `moveAnticore`; Löscher und Springer in `units.js` `burn()`; Störer über `rt.jams`/`rt.jammed`). Gegen-Kern: `rt.inset` rückt den Rahmen ein (`advance()`, `lineReach(u, inset)`); Trabanten hängen über `e.par` am Boss.
Alle Zahlen-Änderungen laufen über `state.rt.m` (`sim/mods.js` `recalc`: Module + Karten + Sets + Baum). Neue Wirkung = Schlüssel in `fx` + eine Stelle in der Sim (Test `economy.test.js` prüft die Schlüssel).
Balance (32 Seeds, `tests/balance.test.js`): passiv fällt W4–5; Zufalls-Bot gewinnt nie; guter Bot gewinnt etwa 8/32, Median unter 40. Die Läufe streuen stark (ein Angebot entscheidet). Hebel: `hpGrowth2`, `speedGrowth` (sehr stark, 0,5 % je Welle), `waveTable`, Heilung (`perks.heal`, `perks.hull`, `modules.repair`).
Nächster Schritt v0.7: 6 Kerne, Archiv, Gefahr 0–5, Endlos. Danach v0.9: geführte erste Partie, eigene Modul-Icons, FPS-Messung, Balance.
`npm test` für alle Spiele dauert 9 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"`; den vollen Lauf in einem `git worktree` im Hintergrund.

- RG-004c v0.7 Kerne, Archiv, Gefahrstufen, Endlos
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
- RG-004a Springer, Löscher, Störer, Dieb, Elite, Endboss Gegen-Kern (v0.6.0)
- RG-004b 16 neue Module (43), legendäre Module, Kurve mit Vorschau (v0.6.5)
