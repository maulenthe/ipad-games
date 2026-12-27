# Backlog Ricochet Grid

## Jetzt

**Übergabenotiz (RG-Lead, 27.12., v0.20 Ein klares Feld):** Gegenprobe 3 eingearbeitet, Tabelle in `RELEASE.md`.
**Das Feld endet bei `CONFIG.field.top` (84) für alle:** Gegner, Kreuze, Kugeln, Licht (`sim/enemies.js`), Einheiten und Schüsse (`sim/units.js`: Abpraller prallen dort ab, die anderen gleiten). `render.js` zeichnet das Feld mit `clip()` nur darunter; die Kopfleiste ist glattes Glas.
`rollShop(state, shown)`: „Neue Karten“ meidet die vier gezeigten. Boss fällt: `endTick = waveTick` (sofort Shop-Phase), `main.js` zeigt 1,3 s „Rammbock besiegt“ (`CONFIG.finale.boss`).
Treffer: `emit('hitBy', x, y, Art, Kugel)` vor `coreHit`; `fx.dmgs[].kind/bolt`, `render.js` zeichnet das Zeichen neben die Zahl.
Hinweise (`main.js`): gelten erst nach ihrer Standzeit als gesagt (`read()`); Start-Hinweise (Boss, neuer Gegner, volles Leben) nur in den ersten `tips.start` 10 s; `fade` kommt sofort nach vorn, mit Ring (`note.mark`). Zinsen-Hinweis entfernt: die Regel steht am Betrag.
Einführung: erstes Kreuz nach `ease.wait` 2,5 s, steht `ease.cross` 4 s; Schritt `cross` endet mit dem Kreuz.
Balance: `hpGrowth` 0.17 → 0.21 (kleineres Feld für Abpraller). Kerne, 64 Seeds: Prisma 25, Magnet 19, Pendel 22, Bankhaus 29, Spiegel 27, Glutkern 22. Die Messung streut stark (± 6); Skript-Idee: mehr Seeds.
Selbst gespielt bis Welle 8 (253 Befehle); Wellen 10–20 nur über Szenen gesehen.

- RG-018 Laufgefühl am iPad einstellen: Tempo 300, Stick-Weg 44 px, Totzone 5 px; Bildrate in Welle 18 messen (am Gerät offen)
- RG-017 Klang am iPad abhören und nachmischen (`CONFIG.sound`) (am Gerät offen)
- RG-019 Härte nach der ersten Rückmeldung (Mensch gegen Bot), Welle 9 ist eine Stufe (nach dem Test)
- RG-021 iPhone: Das Feld ist klein (561 × 393 von 852 × 393, Kern 20 px). Frage an Mauritz: Balken lassen oder Feld füllen (ändert, was man sieht)
- RG-022 In Welle 1 trifft der Läufer allein oft erst nach 8–10 Sekunden: mit der Rückmeldung der Tester entscheiden (nach dem Test)

## Ideen

- Mehr Gegenstände mit eigener Wirkung (nach dem Spaß-Test), Einheiten-Kombinationen
- Englisch: zweite Tabelle neben `TEXT` in `src/texts.js`, Sprache im Menü
- Karte nennt bei Spurleger und Anker „je Sekunde“; Schau-Kern auf dem iPhone-Titel neben den Knöpfen
- Bot, der auf Sterne spielt (wenige Einheiten), als zweite Balance-Schranke

## Erledigt

- v0.20 Gegenprobe 3: Feld endet unter der Kopfleiste, neue Karten sind neu, Boss besiegt = sofort geschafft, Verursacher am Treffer, ruhigeres Bild (v0.20.0)
- v0.19 Gegenprobe 2: nichts Gefährliches hinter der Anzeige, Sätze in der Kopfleiste, Boss mit Regel und Ergebnis, Menü im Shop, Treffer-Zahl, Restlicht (v0.19.0)
- v0.18 Gegenprobe 1: Ziel bleibt stehen, Steuerung richtig gezeigt, Schaden je Einheit im Shop, Anzeigen frei, Hinweise beim ersten Auftreten (v0.18.0)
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
