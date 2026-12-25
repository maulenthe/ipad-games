# Hub Tycoon – Gestaltung (Art Direction)

**Leitbild: „Klares Reiseplakat“** (Mauritz, 25.12.2026). Wenige warme Farbflächen, große ruhige Formen, eine kräftige Farbe je Route, klare Schrift.

## Regeln
- **Fläche statt Verlauf.** Meer, Land, Felder, Berge und Sonne sind flach wie Papierschnitt. Land hat unten eine dunkle Schnittkante. Keine Verläufe, kein Glühen, keine weichen Schatten.
- **Rot gehört dem Alarm.** Nur Ring, überfüllte Halle und Verlust sind rot (`alarm` `#d5202f`). Keine Route ist rot.
- **Farbe gehört den Routen.** Acht Routenfarben, immer mit Papierrand (`paper` `#fff4dc`). Flugzeuge und Wartende tragen die Farbe ihrer Route. Flüsse und Felder bleiben blass.
- **Form nennt den Ort.** Jede Stadt hat in ihrem Level ein eigenes Zeichen in Tinte (`ink` `#22304a`).
- **Gelb (`sun` `#f5b335`) sagt: Hier ist etwas für dich.** Freies Flugzeug, Fahne, Wochenende, Münze, Stern.
- **Jedes Level ist ein Plakat** mit eigenem Licht: Morgen (Apricot), Norden (Seegrün), Alpen (Eisblau), Süden (Türkis und Ocker). Werte in `THEME.looks`.
- **Schrift:** Futura (auf dem iPad vorhanden), Ersatz Avenir Next. Normale Schreibweise, keine Großbuchstaben-Etiketten.
- **Oberfläche:** Papierstreifen, die aus dem Bildrand wachsen: oben Ziel, Kasse, Woche; unten der Hangar. Höchstens drei Angaben oben.
- **Der eine große Moment** ist das Titelbild: ein Flugzeug zieht seine Route über Europa.

## Zeichnung
Alles ist Canvas oder SVG im Code: `src/backdrop.js` (Plakat), `src/planes.js` (Flugzeuge), `src/shapes.js` (Zeichen). Keine Bilddateien.

## Bewegung
Der Ring läuft, Flugzeuge fliegen, das gehobene Flugzeug folgt dem Finger 1:1. Neue Route und neue Stadt erscheinen in 260–280 ms, „+3“ steigt nach der Landung auf. Leisten und Karten 160–220 ms. Sonst steht alles still.
