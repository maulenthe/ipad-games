# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 22.12., v0.12 Aufräumen):** Ein Fortschritt: Shop (`sim/shop.js`: Sterne über `starTarget`, Preis = Preis × `tier.cost`) und Baum (`sim/tree.js`: 3 × 4 Knoten, `state.points` aus `xp`/`levelCost` in `nextWave`). Lenken für alle Einheiten: `steerUnit(u, x, y, wave)` in `sim/place.js` (Werkstatt `place`, Welle `flick {x, y}`); `render.js` zeichnet die neue Bahn über eine gelenkte Kopie (`steered`, `tracePath`).
UI: `#ui` deckt das ganze Fenster; Werkstatt = ein Dock (`ui.shop`), Leiste darüber (`infoStrip`: Karte, Einheit oder Wellen-Bilanz), Baum als Overlay (`ui.tree`). Greifen: nächste Einheit im Umkreis `CONFIG.flick.catch` = 140 Bildschirm-px, Ziehen ist relativ (Ziel = Einheit + Fingerweg). `SAVE_VERSION` 9 (`to9` in `migrate.js`).
Balance (32 Seeds): passiv W4, nur Hände W7–8, Zufall 0 Siege (4 über W14, max W20), guter Bot + Hände 17/32 (Median Kern 81), ohne Hände 4/32. Hebel: `hpGrowth2` 0,034, `CONFIG.level`, Baum-Werte. Gefahr 5: 0/12.
Offen: Gefühl des Greifens am iPad (RG-015); iPhone quer nur in Chromium geprüft; Ton (RG-017).
Tests: `node --test "games/ricochet-grid/tests/*.test.js"` (32 s), `node scripts/shots.mjs ricochet-grid --vp 1180x660`.

- RG-015 Gefühl am iPad: Fang-Feld (140 Bildschirm-px), Zeitlupe 15 %, kürzester Zug 22 px, Finger verdeckt die Einheit? Nach Rückmeldung von Mauritz einstellen (`CONFIG.flick`)
- RG-016 Siege knapper machen (Median unter 50 Integrität), Gefahr 1–5 für Spieler mit Händen neu staffeln
- RG-017 Ton (erzeugte Klänge): Abprall, Schnipp, Kern-Puls, Treffer – eigenes Paket, Regel „kein Audio“ ist für RG aufgehoben (Gesellschafter 20.12.)
- RG-006 Bildrate am iPad messen (Welle 18–20, Endlos ab Welle 25); bei unter 60 FPS: Bloom-freie Sprites für Schwarm, Wände als ein Pfad je Einheit
- RG-007 Balance nach der ersten Rückmeldung von Mauritz (Gefahr 0 in 3–6 Versuchen?), Bot je Kern
- RG-008 Werkstatt: höchstens 40 Wörter (Stand v0.12: 34–36, Smoke prüft es)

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
- M1 „Ich spiele“: Zielen, Schnippen, Kern-Puls, schrittweise freischalten, Kaufhilfe, größer und voller, warum verloren (v0.11.0)
- RG-014 Volles Feld: Karte nennt „Plätze voll“ statt durchgestrichenem Preis, Plätze antworten auf den Tipp (v0.10.3)
