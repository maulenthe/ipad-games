# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 26.12., v0.17.1):** Testreife nach `docs/RELEASE_CHECK.md`; Befunde, Zahlen-Liste, Checkliste und Messungen stehen in `RELEASE.md`.
Neu: `src/texts.js` (jedes Wort, Zahlen aus `config.js`), `src/guide.js` (Einführung, Schritte in `CONFIG.guide.steps`), `sim/advice.js` (Rat nach der Niederlage), `mods.value` (ein Wert mit Untergrenze, Sim und Shop lesen dieselbe Zahl).
`main.js`: `sheet` = was über dem Spiel liegt (menu, manual, ask, end, error); `talk()` zeigt genau eine Zeile (Einführung vor Hinweis). `window.__smoke` prüft jeden Bildschirm (im Fenster, Schrift ≥ 13 px, Tap-Ziele ≥ 44 px mit 8 px Abstand, nichts ragt aus seinem Kasten) und läuft ein zweites Mal mit fremder Schrift und 110 % Text (`harden()`, v0.17.1). Ein Canvas steht nie selbst im Layout, Sterne sind Formen.
SAVE_VERSION 11 (`intro`, `last.by`); `tests/fixtures/save-v0.16.json` lädt. Ein Spielstand wird beim Laden geprüft (`save-format.js check`).
Balance: Kerne über 64 Seeds 13–19 Siege (Prisma 19). Hebel je Kern in `CONFIG.cores`. Der gute Bot kauft breit; wenige Einheiten mit vielen Sternen sind stärker (Bankhaus zeigt es).
Szenen: jede Ansicht (`intro1`–`intro9`, `shop*`, `manual*`, `lookup*`, `pause`, `ask`, `lost`, `won`, `broken`, `portrait`, `notch`), Messungen `perf`, `soak`, `start`, Icon mit `icon`.

- RG-018 Laufgefühl am iPad einstellen: Tempo 300, Stick-Weg 44 px, Totzone 5 px; Bildrate in Welle 18 messen (am Gerät offen)
- RG-017 Klang am iPad abhören und nachmischen (`CONFIG.sound`) (am Gerät offen)
- RG-019 Härte nach der ersten Rückmeldung (Mensch gegen Bot), Welle 9 ist eine Stufe (nach dem Test)
- RG-021 iPhone: Das Feld ist klein (561 × 393 von 852 × 393, Kern 20 px). Frage an Mauritz: Balken lassen oder Feld füllen (ändert, was man sieht)
- RG-022 In Welle 1 trifft der Läufer allein oft erst nach 8–10 Sekunden: mit der Rückmeldung der Tester entscheiden (nach dem Test)

## Ideen

- Mehr Gegenstände mit eigener Wirkung (nach dem Spaß-Test), Einheiten-Kombinationen
- Englisch: zweite Tabelle neben `TEXT` in `src/texts.js`, Sprache im Menü
- Karte nennt bei Spurleger und Anker „je Sekunde“; Kreuze nie unter der Uhr; Schau-Kern auf dem iPhone-Titel neben den Knöpfen
- Bot, der auf Sterne spielt (wenige Einheiten), als zweite Balance-Schranke

## Erledigt

- RG-020 Kerne angeglichen, Prisma ist nicht mehr der schwächste (v0.17.0)
- v0.17 Testreife: Einführung, Menü, So spielst du, Texte an einer Stelle, iPhone, sichere Ränder, Fuzz-Test, Spielstand-Prüfung (v0.17.0)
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
