# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 25.12., v0.16 Du bist der Kern):** Sim neu: `core.js` (Laufen, Licht, Treffer), `enemies.js` (Tabelle `AI` je Verhalten, `announce` → `arrive`), `units.js` (Bahnen am Kern), `mods.js` (`values` = sechs Werte). Weg: tree, place, play, Zeitlupe, 2×-Tempo.
Finger: `engine/stick.js` (reine Logik, Tests in core.test.js), Gefühl in `CONFIG.stick` und `CONFIG.core.grip/stop/speed`.
Balance: Hebel `hpGrowth`, `hpGrowth2`, `waveTable`. Stand über 96 Seeds: guter Bot 29 Siege, meist Ende in Welle 9, 15, 17. Der Bot trifft fast nie Jäger, ein Mensch schon: nach Rückmeldung nachstellen.
SAVE_VERSION 10: ältere Partien werden verworfen (`migrate` gibt null), Meta bleibt.
Szenen: `wave3`, `wave12`, `shop`, `perf` (Bildzeit), `finger` (3 Wellen mit echten Touch-Ereignissen, 90 s), `check` (Smoke in beliebiger Fenstergröße).

- RG-018 Laufgefühl am iPad einstellen: Tempo 300, Stick-Weg 44 px, Totzone 5 px; Bildrate in Welle 18 messen
- RG-019 Härte nach der ersten Rückmeldung (Mensch gegen Bot), Welle 9 ist eine Stufe
- RG-020 Kerne angleichen: Bankhaus und Spiegel gewinnen mit dem Bot 16 von 24, Prisma 6 von 24
- RG-017 Klang am iPad abhören und nachmischen (`CONFIG.sound`), neu: Licht-Tonleiter, Ticken der letzten 5 Sekunden

## Ideen

- Mehr Gegenstände mit eigener Wirkung (nach dem Spaß-Test), Einheiten-Kombinationen

## Erledigt

- v0.16 Du bist der Kern (v0.16.0); damit hinfällig: RG-006, RG-007, RG-008, RG-015, RG-016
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
