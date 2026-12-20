# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., 06:40):** v0.8.0: geführte erste Partie (`config.guide`, `ui.shop` → `.coach`, nur wenn `meta.runs === 0`), eigene Modul-Zeichen (`glyphs.js` `MOD_GLYPH`), Licht-Zahlen und Verschmelzen in `fx.js` (`nums`, `merge`). v0.7.0 ist komplett (VISION „v0.7“). Kerne: `config.cores` (fx mit `@pfad`-Schlüsseln, `ban`, `bias`, `slots`), `createState(seed, { core, danger, archive })`, `slotCount(state)`. Gefahr und Endlos: `waveDef(wave, danger)` baut die Zeile (`sim/waves.js`). Dauer-Fortschritt: `sim/meta.js` (`finishRun`, `buyArchive`, `readMeta`), gespeichert über `saver.loadMeta/saveMeta`; `SAVE_VERSION` 6.
Alle Zahlen-Änderungen laufen über `state.rt.m` (`sim/mods.js` `recalc`: Kern + Archiv + Module + Karten + Sets + Baum). Neue Wirkung = Schlüssel in `fx` + eine Stelle in der Sim.
Gegner: `sim/enemies.js` (`moveThief`, `moveAnticore`), Löscher/Springer in `units.js` `burn()`, Störer über `rt.jams`. Gegen-Kern rückt `rt.inset` ein.
Balance (32 Seeds, `tests/balance.test.js`): passiv fällt W4–5; Zufalls-Bot gewinnt nie; guter Bot gewinnt etwa 10/32, Median unter 40, verliert Gefahr 3. Die Läufe streuen stark. Hebel: `hpGrowth2`, `speedGrowth` (sehr stark), `waveTable`, Heilung.
Nächster Schritt v0.9: FPS-Messung mit 250 Gegnern, Balance je Kern, Wörter in der Werkstatt zählen (ART-Prüfliste: höchstens 60).
`npm test` für alle Spiele dauert 12 Minuten: während der Arbeit nur `node --test "games/ricochet-grid/tests/*.test.js"`; den vollen Lauf in einem `git worktree` im Hintergrund.

- RG-005 v0.9 Politur, geführte erste Partie, Balance, 60 FPS

## Ideen

- Am Ende einer Sieg-Partie bleiben 30–130 Licht übrig (Ziel VISION: unter 30). Der Bot spart; prüfen, ob ein Mensch alles ausgibt.
- Einheit auf der Acht (Weber) per Leitstand drehen.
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
