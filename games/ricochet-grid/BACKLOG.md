# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 20.12., M1):** v0.11.0 „Ich spiele“. Neu: Zielen in der Werkstatt (`place` für jede Einheit, `sim/place.js`), Schnippen und Kern-Puls in der Welle (`sim/play.js`: `grab`, `flick`, `drop`, `pulse` über `applyAction`), Zeitlupe als Faktor im Sim-Schritt (`rt.pace`, `rt.clock` in `step()`; das Bild blendet mit `rt.clock`).
Erste Partie: `state.intro` + `unlocked(state, was)` (`CONFIG.intro`); Titel: `menuOpen(meta)`. Gesten-Lektionen (`lesson()` in `main.js`) halten die Welle an, bis der Spieler schnippt bzw. den Kern-Puls zündet. Kaufhilfe: `fitOffer` (`sim/shop.js`). Endbild: `stats.leak` (12 Rand-Abschnitte), `stats.by`. `SAVE_VERSION` 8.
Balance (32 Seeds, Bot `goodBot` + `pilot` = eine Geste je 1,5 s): passiv fällt W4; nur schnippen ohne Kauf W6–8; guter Bot mit Händen 16/32, ohne Hände 5/32; Gefahr 3: 4/12, Gefahr 5: 0/12. Hebel: `hpGrowth2`, `speedGrowth`, `flick.dmg`, `focus.perSecond`.
Offen: Siege sind noch nicht knapp (Median 78 Integrität) → RG-016. Zielen/Schnippen nur in Chromium mit künstlichen Touch-Ereignissen geprüft, nicht am iPad → RG-015. Kein Ton (kommt als eigenes Paket).
Tests: `node --test "games/ricochet-grid/tests/*.test.js"` (40 s), Abnahme-Skript siehe Bericht.

- RG-015 Gefühl am iPad: Fang-Feld (90 Feld-px), Zeitlupe 15 %, kürzester Zug 26 px, Finger verdeckt die Einheit? Nach Rückmeldung von Mauritz einstellen (`CONFIG.flick`)
- RG-016 Siege knapper machen (Median unter 50 Integrität), Gefahr 1–5 für Spieler mit Händen neu staffeln
- RG-017 Ton (erzeugte Klänge): Abprall, Schnipp, Kern-Puls, Treffer – eigenes Paket, Regel „kein Audio“ ist für RG aufgehoben (Gesellschafter 20.12.)
- RG-018 Radius von Orbiter und Pulsar beim Zielen einstellbar (heute: Lage auf dem Ring)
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
- M1 „Ich spiele“: Zielen, Schnippen, Kern-Puls, schrittweise freischalten, Kaufhilfe, größer und voller, warum verloren (v0.11.0)
- RG-014 Volles Feld: Karte nennt „Plätze voll“ statt durchgestrichenem Preis, Plätze antworten auf den Tipp (v0.10.3)
