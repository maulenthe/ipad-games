# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 04:20):** v0.1.0 steht: Sim in `src/sim/` (`step.js` = ein Tick, `shop.js`, `waves.js`, Pools in `state.rt`), Effekte in `src/fx.js`, Bild in `src/render.js`, DOM in `src/ui.js`.
Balance-Werkzeug: `tests/bots.js` (`playRun`, drei Bots). Wichtigste Erkenntnis: Ein Abpraller trifft nur, was auf seiner Bahn liegt – darum sind Gegner langsam (16–30 px/s) und Läufer schnell (600 px/s). Der Orbiter ist das Tor am Kern.
Nach 6 Einheiten gibt es noch nichts zu kaufen (≈ 370 Licht bleiben übrig): Verschmelzen und Module sind der nächste Schritt.
`npm test` für alle Spiele dauert 9 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"`.

- RG-002 v0.3 Bahn-Arten (Pendler, Lanze, Spurleger, Splitter, Pulsar), Verschmelzen I–IV, 20 Wellen, Boss 10
- RG-003 v0.5 Baum, Wirtschaft, Aufstellung, Banden
- RG-004 v0.7 Inhalte voll, Kerne, Archiv, Gefahrstufen
- RG-005 v0.9 Politur, geführte erste Partie, Balance, 60 FPS

## Ideen

- Licht fliegt nach dem Einsammeln als Zahl zum Zähler (ART.md „Licht-Splitter“).

## Erledigt

- RG-001 v0.1 Kern-Schleife (v0.1.0)
