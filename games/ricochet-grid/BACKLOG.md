# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 04:50):** v0.3.0: 12 Einheiten (`sim/units.js`), 7 Gegner + Boss Rammbock (`sim/enemies.js`), 20 Wellen (`config.waveTable`), Teile-Verschmelzen (`shop.js`: `copies`, `tierOf`), Licht-Budget je Welle (`waves.js` `dropScale`).
Balance (12 Seeds, `tests/balance.test.js`): passiv fällt W4–5, Zufalls-Bot spätestens W15, guter Bot gewinnt 3/12 mit 7–28 % Integrität. Messwerkzeug: Leck je Welle für feste Aufstellungen (Skript-Idee: `createState` + `beginWave` + `step`, Kern-Leben hochsetzen).
Hebel: `hpGrowth`/`hpGrowth2`, `enemies.*.hit`, `economy.budget`, `waveTable`. Der Boss kostet eine II-Aufstellung 15–30 Integrität.
Offen für v0.5: Module, Baum, Level-up-Karten, Wette, Aufstellung/Banden. Jede neue Kraft-Quelle braucht danach eine neue Balance-Runde (Ziel: guter Bot gewinnt knapp).
`npm test` für alle Spiele dauert 9 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"`; den vollen Lauf in einem `git worktree` im Hintergrund.

- RG-003 v0.5 Module (25), Schlagwort-Sets, Baum, Level-up-Karten, Wette, Aufstellung, Banden
- RG-004 v0.7 Inhalte voll, Kerne, Archiv, Gefahrstufen
- RG-005 v0.9 Politur, geführte erste Partie, Balance, 60 FPS

## Ideen

- Licht fliegt nach dem Einsammeln als Zahl zum Zähler (ART.md „Licht-Splitter“).

## Erledigt

- RG-001 v0.1 Kern-Schleife (v0.1.0)
- RG-002a Verschmelzen I–IV, Pendler, Spurleger, Splitter, Pulsar (v0.2.0)
- RG-002b 20 Wellen, Rammbock, 12 Einheiten, Stufe-IV-Wirkungen, Teiler, Schildträger (v0.3.0)
