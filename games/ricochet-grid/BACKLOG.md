# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 06:50):** v0.9.0: die Versions-Leiter aus `VISION.md` ist durchgebaut (12 Einheiten, 43 Module, 10 Gegner + 2 Bosse, 6 Kerne, Gefahr 0–5, Archiv, Endlos, geführte erste Partie). Der SOFORT-Auftrag steht unter „Übernommen“.
Aufbau: Zahlen laufen über `state.rt.m` (`sim/mods.js` `recalc`: Kern + Archiv + Module + Karten + Sets + Baum). Wellen: `waveDef(wave, danger)` (`sim/waves.js`, auch Endlos und Wette `wagerKind`). Dauer-Fortschritt: `sim/meta.js`, gespeichert über `saver.loadMeta/saveMeta`. `SAVE_VERSION` 6.
Balance (32 Seeds, `tests/balance.test.js`, `tests/meta.test.js`): passiv fällt W4–5; Zufalls-Bot gewinnt nie; guter Bot gewinnt 9/32 mit Median 35 Integrität, verliert Gefahr 3. Je Kern (16 Seeds): Prisma 7, Magnet 3, Bankhaus 2, Spiegel 2, Pendel 2, Glutkern 8 Siege – der Bot spielt die Kerne nicht gezielt. Hebel: `hpGrowth2`, `speedGrowth` (sehr stark), `waveTable`, `coreGun`.
Dauer (Bot): Welle 1 31 s, Welle 20 85–97 s, alle Wellen 16,5 Minuten; vor Welle 20 bleiben 10–13 Licht.
Bildrate (Playwright, Chromium ohne Grafikkarte, 1180 × 820, 250 Gegner, 6 Einheiten): Sim 0,09 ms je Schritt; Bild 19 FPS bei doppelter Auflösung, 44 FPS nach dem automatischen Schritt auf einfache Auflösung (`config.render`). **Am iPad nicht gemessen** – dort zeichnet die Grafikkarte.
`npm test` für alle Spiele dauert 12 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"` (16 s); den vollen Lauf in einem `git worktree` im Hintergrund.

- RG-006 Bildrate am iPad messen (Welle 18–20, Endlos ab Welle 25); bei unter 60 FPS: Bloom-freie Sprites für Schwarm, Wände als ein Pfad je Einheit
- RG-007 Balance nach der ersten Rückmeldung von Mauritz (Gefahr 0 in 3–6 Versuchen?), Bot je Kern
- RG-008 Werkstatt: Wörter je Bild unter 60 halten (Stand: 53 in Welle 1, 57 in Welle 2)

## Ideen

- Am Ende einer Sieg-Partie bleiben 30–130 Licht übrig (Ziel VISION: unter 30). Der Bot spart; prüfen, ob ein Mensch alles ausgibt.
- Banden werfen eine eigene kleine Welle auf dem Band, wenn eine Einheit abprallt (heute nur Funken).

## Erledigt

- RG-001 v0.1 Kern-Schleife (v0.1.0)
- RG-002a Verschmelzen I–IV, Pendler, Spurleger, Splitter, Pulsar (v0.2.0)
- RG-002b 20 Wellen, Rammbock, 12 Einheiten, Stufe-IV-Wirkungen, Teiler, Schildträger (v0.3.0)
- RG-003a 27 Module, Sets, Level-up-Karten, Wette, Kredit, Aktie (v0.4.0)
- RG-003b Fähigkeitsbaum, Leitstand, Banden, Innenring, Zielsuche (v0.5.0)
- RG-004a Springer, Löscher, Störer, Dieb, Elite, Endboss Gegen-Kern (v0.6.0)
- RG-004b 16 neue Module (43), legendäre Module, Kurve mit Vorschau (v0.6.5)
- RG-004c Sechs Kerne, Gefahr 0–5, Archiv, Endlos, Titel mit Kern-Wähler (v0.7.0)
- RG-005a Geführte erste Partie, 43 Modul-Zeichen, Licht-Zahlen, Verschmelz-Bewegung (v0.8.0)
- RG-005b Wette mit Elite, Bild passt Auflösung an, Endboss kürzer, Balance-Schranken (v0.9.0)
- RG-009 Ende auf Glas mit Schaden je Seite, Baum lässt den Kern frei, Modul-Auskunft unter den Zeichen (v0.9.1)
- RG-010 Level-up-Karten zeigen Vorher → Nachher (v0.9.2)
- RG-011 Leitstand dreht die Acht des Webers, `SAVE_VERSION` 7 (v0.10.0)
- RG-012 Fünf Angebote im Shop ohne abgeschnittene Karten, Smoke prüft alle 55 Karten (v0.10.1)
