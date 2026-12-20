# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 05:00):** v0.4.0: Module, Sets, Level-up-Karten, Wette, Kredit, Aktie. Alle Zahlen-Änderungen laufen über eine Tabelle `state.rt.m` (`sim/mods.js` `recalc`: Module + Karten + Sets → `equip(u, m)`). Neue Wirkung = neuer Schlüssel in `fx` + eine Stelle in `units.js`/`enemies.js`/`step.js` (Test `economy.test.js` prüft die Schlüssel-Liste).
Phasen: `shop` → `wave` → (`level`) → `shop`; die Sim würfelt den Shop selbst (`toShop`). UI: Reiter Shop · Aufstellung im Dock (`ui.shop(state, view, fresh)`).
Balance (16 Seeds): passiv fällt W4–5, Zufalls-Bot spätestens W15, guter Bot gewinnt 7/16, Median 24 Integrität. Die Läufe sind zweigipflig: Abprall-Bauten mit vielen Modulen gewinnen klar (74–83), andere fallen am Rammbock.
Offen: Am Ende bleiben 60–130 Licht übrig (Ziel < 30) – der Baum (v0.5) ist die Senke. Modul-Icons zeigen nur das Schlagwort (eigene Zeichen je Modul = Politur v0.9).
`npm test` für alle Spiele dauert 9 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"`; den vollen Lauf in einem `git worktree` im Hintergrund.

- RG-003 v0.5 Rest: Fähigkeitsbaum (3 Äste), Aufstellung per Ziehen (Leitstand), Banden
- RG-004 v0.7 Inhalte voll, Kerne, Archiv, Gefahrstufen
- RG-005 v0.9 Politur, geführte erste Partie, Balance, 60 FPS

## Ideen

- Licht fliegt nach dem Einsammeln als Zahl zum Zähler (ART.md „Licht-Splitter“).

## Erledigt

- RG-001 v0.1 Kern-Schleife (v0.1.0)
- RG-002a Verschmelzen I–IV, Pendler, Spurleger, Splitter, Pulsar (v0.2.0)
- RG-002b 20 Wellen, Rammbock, 12 Einheiten, Stufe-IV-Wirkungen, Teiler, Schildträger (v0.3.0)
- RG-003a 27 Module, Sets, Level-up-Karten, Wette, Kredit, Aktie (v0.4.0)
