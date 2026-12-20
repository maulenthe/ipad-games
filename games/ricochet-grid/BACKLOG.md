# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 09:00):** v0.10.3. Die Versions-Leiter aus `VISION.md` ist durchgebaut (12 Einheiten, 43 Module, 10 Gegner + 2 Bosse, 6 Kerne, Gefahr 0–5, Archiv, Endlos, geführte erste Partie). Kein offener Auftrag. Der Powersprint endet 20.12., 09:00: danach gilt der ENTWICKLUNGSSTOPP.
Letzte Session (v0.10.3), Befund aus dem Bild der Werkstatt in Welle 11: Bei vollem Feld sahen neue Einheiten aus wie „zu teuer“. Jetzt trennt die Karte beide Gründe (`boardBlock` in `sim/shop.js`: `slots`, `done`; Klasse `.blocked` neben `.poor`), ein Tipp lässt die Plätze orange aufleuchten (`ui.deny`).
Aufbau: Zahlen laufen über `state.rt.m` (`sim/mods.js` `recalc`: Kern + Archiv + Module + Karten + Sets + Baum). Wellen: `waveDef(wave, danger)` (`sim/waves.js`). Dauer-Fortschritt: `sim/meta.js`. `SAVE_VERSION` 7.
Balance (32 Seeds, `tests/balance.test.js`, `tests/meta.test.js`), unverändert: passiv fällt W4–5; Zufalls-Bot gewinnt nie; guter Bot gewinnt 9/32 mit Median 35 Integrität, verliert Gefahr 3. Hebel: `hpGrowth2`, `speedGrowth` (sehr stark), `waveTable`, `coreGun`.
Offen aus der Sicht: Der Shop bietet weiter Einheiten an, die das volle Feld nicht nimmt (in Welle 11 oft 1–2 von 4 Karten). Das ist gewollt hart (verkaufen oder würfeln), aber Mauritz soll es am Gerät beurteilen → RG-007.
Bildrate (Chromium ohne Grafikkarte, 250 Gegner): Bild 19 FPS doppelte, 44 FPS einfache Auflösung (`config.render` schaltet von selbst). **Am iPad nicht gemessen.** Schrift am iPad („Avenir Next“) hat andere Breiten: Karten bei fünf Angeboten am Gerät ansehen.
`npm test` für alle Spiele dauert 11 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"` (17 s).

- RG-006 Bildrate am iPad messen (Welle 18–20, Endlos ab Welle 25); bei unter 60 FPS: Bloom-freie Sprites für Schwarm, Wände als ein Pfad je Einheit
- RG-007 Balance nach der ersten Rückmeldung von Mauritz (Gefahr 0 in 3–6 Versuchen?), Bot je Kern
- RG-008 Werkstatt: Wörter je Bild unter 60 halten (Stand: 53 in Welle 1, 57 in Welle 2)

## Ideen

- Am Ende einer Sieg-Partie bleiben 30–130 Licht übrig (Ziel VISION: unter 30). Der Bot spart; prüfen, ob ein Mensch alles ausgibt.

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
- RG-013 Lichtwelle an Bande und Innenring statt am falschen Ort (v0.10.2)
- RG-014 Volles Feld: Karte nennt „Plätze voll“ statt durchgestrichenem Preis, Plätze antworten auf den Tipp (v0.10.3)
