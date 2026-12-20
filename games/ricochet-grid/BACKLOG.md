# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 04:40):** v0.2.0: 7 Einheiten (`config.units`, Bahn-Arten `bounce`, `orbit`, `line`), Verschmelzen in `shop.js` (`buy`, `mergeResult`), Lichtwände als Ring-Puffer `rt.walls`, Stufen-Werte in `config.tier`.
Balance-Werkzeug: `tests/bots.js` (`playRun`, drei Bots). Erkenntnis: Ein Abpraller trifft nur, was auf seiner Bahn liegt – darum sind Gegner langsam (16–30 px/s) und Läufer schnell. Der Orbiter ist das Tor am Kern, der Pendler hält seine Achse (±30°).
Früh schlägt eine zweite Bahn die höhere Stufe (Gegner fallen mit einem Treffer); ab Welle 6 braucht es Stufen.
Offen: Am Ende bleiben ≈ 120 Licht übrig (zu viel), Stufe IV hat noch keine Spezialwirkung, noch 10 statt 20 Wellen.
`npm test` für alle Spiele dauert 9 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"`.

- RG-002 v0.3 Rest: 20 Wellen, Boss 10 (Rammbock), Lanze und Weber, Spezialwirkung Stufe IV, Level-up-Karten
- RG-003 v0.5 Baum, Wirtschaft, Aufstellung, Banden
- RG-004 v0.7 Inhalte voll, Kerne, Archiv, Gefahrstufen
- RG-005 v0.9 Politur, geführte erste Partie, Balance, 60 FPS

## Ideen

- Licht fliegt nach dem Einsammeln als Zahl zum Zähler (ART.md „Licht-Splitter“).

## Erledigt

- RG-001 v0.1 Kern-Schleife (v0.1.0)
- RG-002a Verschmelzen I–IV, Pendler, Spurleger, Splitter, Pulsar (v0.2.0)
