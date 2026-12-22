# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 22.12., v0.13 Neon):** Glühen: `render.js` zeichnet Spuren, Lichtwände, Einheiten und Kern je Frame in einen Puffer in ¼-Größe (`fillGlow`), faltet die Spiegelung hinein und legt ihn einmal über das Feld (`putGlow`). Werte in `CONFIG.render` (`glowRes`, `glow`, `mirror`, `mirrorAlpha`). Bei langsamen Frames fällt nach der kleinsten Auflösung als letzte Stufe das Glühen weg (`lower`).
Hintergrund: Gitter mit Tiefe (zweites, helles Gitter mit radialer Maske) und Glas-Schimmer, einmal offscreen. Spur 72 Ticks (`fx.js TRAIL`), drei Striche je Band.
Karten: `<canvas class="mini">`, `drawMini` (render.js, analytische Bahnen ohne Zustand), gezeichnet in `ui.frame` nur bei offener Werkstatt. Baum: `--lit` je Ast, Leitung als `::after`. Ende: `fx.finale`/`finaleOn`, Dauer `CONFIG.finale`, Tipp ruft `endShow`.
Bildzeit (Szene `wave`, 1180×660, ~210 Gegner, Headless-Chromium mit Software-Grafik): JS-Median 0,9–1,2 → 1,3–2,3 ms; bei DPR 2 sinkt die Bildzahl dort von 110 auf 44–69 je 2 s (Füllrate in Software). Am iPad messen (RG-006).
Offen: Gefühl des Greifens am iPad (RG-015); Ton (RG-017).
Tests: `node --test "games/ricochet-grid/tests/*.test.js"`, `node scripts/shots.mjs ricochet-grid --vp 1180x660` (Szene `wave` druckt die Bildzeit).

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
