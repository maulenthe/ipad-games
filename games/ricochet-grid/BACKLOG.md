# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 23.12., v0.15 Lesbarkeit und Kurve):** Wellen-Tabelle neu (`CONFIG.waveTable`, ~¼ der Gegner, Fenster kürzer). Zähigkeit: `CONFIG.tough` (×(1 + tough·(Welle−1)) auf das Leben) ist der Balance-Hebel; `hit` von Läufer, Brocken, Schildträger, Teiler, Springer, Elite höher.
Schwarm = Verband: `spawnFlock` (enemies.js), Plan-Zeile `flock: n`, Glieder tragen `grp`/`k`, gleiche Richtung. Bild: render.js sammelt je `grp` und zieht eine weiche Schleife (kein Sechseck = Brocken). Rammbock und Gegen-Kern rufen Verbände.
Lesbarkeit: `near()` (render.js) dimmt Gegner nach Abstand zum Kern, `CONFIG.look`; Lebensbogen ab 40 Grund-Leben; Boss-Linie unten. `entryT` (waves.js) hält oben die Lücke unter der Kern-Zahl frei (`CONFIG.hudGap`).
Shop: `rollShop` zieht keine Art doppelt (`pickNew`), Test in sim.test.js. Bankhaus: `interestPer 3` (1 je 7).
Balance ist chaotisch: jede Änderung am RNG-Verbrauch verschiebt die Siege um ±4 von 32. Immer über 96 Seeds gegenmessen (Stand: 38/96, Median-Kern 50). Median-Schranke läuft über 64 Seeds.
Offen: Gefühl am iPad (dimmen zu stark?), Welle 17 ist die häufigste Endstation, Gefahr 1–5 neu staffeln (RG-016).
Tests: `node --test "games/ricochet-grid/tests/*.test.js"`, Szenen `poster` (Welle 15), `wave` (Welle 18 + Bildzeit), `boss`.

- RG-015 Gefühl am iPad: Fang-Feld (140 Bildschirm-px), Zeitlupe 15 %, kürzester Zug 22 px, Finger verdeckt die Einheit? Nach Rückmeldung von Mauritz einstellen (`CONFIG.flick`)
- RG-016 Siege knapper machen (Median unter 50 Integrität), Gefahr 1–5 für Spieler mit Händen neu staffeln
- RG-017 Klang am iPad abhören und nachmischen (`CONFIG.sound`), Rückmeldung von Mauritz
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
- M3 „Klang und Wucht“: erzeugte Töne mit Stimmen-Budget, Stumm-Schalter, Hit-Stop, Ruck, Boss-Warnung, `buzz(kind)` (v0.14.0)
- M1 „Ich spiele“: Zielen, Schnippen, Kern-Puls, schrittweise freischalten, Kaufhilfe, größer und voller, warum verloren (v0.11.0)
- RG-014 Volles Feld: Karte nennt „Plätze voll“ statt durchgestrichenem Preis, Plätze antworten auf den Tipp (v0.10.3)
