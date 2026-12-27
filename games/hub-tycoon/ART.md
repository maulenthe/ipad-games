# Hub Tycoon – Gestaltung (Art Direction)

**Leitbild: „Gemalter Atlas“** (von Mauritz am 26.12.2026 aus drei Entwürfen gewählt: `docs/design/hub-tycoon-look/a-gemalter-atlas.webp`). Unten ein ruhiges Gemälde von Europa, darüber ein klares Liniennetz, die Bedienung aus Papier und Tinte. Wer Entwurf und Spiel sieht, muss dasselbe Spiel erkennen.

## Regeln
- **Das Gemälde bleibt leise.** Es hat wenig Kontrast und liegt still, nur Wolkenschatten ziehen langsam darüber. Nichts im Gemälde darf wie eine Route, ein Flughafen oder ein Knopf aussehen.
- **Papier sagt: Das gehört zum Spiel.** Flughäfen, Wartende, Routenrand und Karten liegen auf Papier (`paper` `#f8f1df`), beschriftet in Tinte (`ink` `#28384a`). Darum liest man sie auf Wiese, Wüste und Meer.
- **Der Kreis ist die Halle.** Wartende stehen auf Papier rund um den Flughafen, in Fünfer-Gruppen mit einer Lücke dazwischen: Ein Blick zählt sie. Liegt der nächste Flughafen sehr nah, bleibt der Kreis zur Route hin offen. Schließt sich der Kreis, ist die Halle voll. Danach wird er blass rot, der rote Ring läuft, und „+3“ nennt die Reisenden zu viel. Eine größere Halle ist ein größerer Kreis. Ein Terminal gibt dem Flughafen eine Tintenwand, eine zweite Bahn ragt als Kreuz aus zwei Pisten hervor.
- **Rot gehört dem Alarm** (`alarm` `#d23f31`): Ring, überfüllte Halle, Verlust. Keine Route ist rot.
- **Farbe gehört den Routen.** Acht satte Farben mit hellem Rand, keine davon hell oder rot (`theme.js routes`, jede mindestens 3 : 1 auf Papier). Linie, Leitwerk und Wartende einer Route haben dieselbe Farbe; ein hohles Zeichen mit Tintenrand heißt: kein Weg.
- **Flugzeuge sind weiß** mit Tintenlinie. Schatten und Streifen am Heck haben die Farbe der Route. Der Streifen wird länger, je voller das Flugzeug ist.
- **Orange (`sun` `#d9822b`) sagt: Jetzt oder neu.** Heute, Fortschritt, Fahne (auf einem Mast am Flughafen, an der Seite, wo kein Nachbar steht, mit der Zahl der Reisenden: „Messe +7“), die Sterne an den zwei Marken des roten Rings, die drei Sterne im Kopf, Stern, was eine Belohnung dazugibt, und der Ring um das, wovon die Hilfe gerade spricht.
- **Form nennt den Ort.** Jede Stadt hat in ihrem Level ein eigenes Zeichen.
- **Schrift:** Iowan Old Style (auf dem iPad vorhanden), sonst Palatino oder Georgia. Eine Familie für alles, normale Schreibweise.
- **Karten:** einzelne Papierstücke mit gerissenem Rand. Der Hauptknopf ist aus Tinte, Nebenknöpfe sind nur getönt. Höchstens drei Angaben oben.

- **Die Hilfe zeigt mit einer Hand** aus Papier mit Tintenrand. Sie zieht den Weg vor, den der Finger gehen soll; eine gepunktete Papierlinie zeigt ihn.
- **Dein Flughafen (Karriere)** ist dasselbe Papier von schräg oben: weiße Häuser mit Tintenlinie auf einem ruhigen Stück des Gemäldes, Dächer in gedecktem Blaugrau, Holz und Ziegel nur am Schuppen. Der letzte Teil ist der Abend: Das Land dunkelt ab, Lampen und Fenster leuchten warm.

## Zeichnung
- `assets/atlas.webp` (3352 × 2176) entsteht aus `look-atlas.png` (gpt-image-2) mit `assets/atlas.py`: Kontrast senken, Pinselflächen, Schnee nur in den Alpen, links 140 px Atlantik und unten 64 px Meer und Sand dazu. `CONFIG.cities[…].at` sind Punkte auf diesem Bild in halber Größe.
- `src/painting.js` malt den Ausschnitt einmal je Level in einen eigenen Canvas (`#painting`). Der Spiel-Canvas darüber zeichnet nur, was sich bewegt.
- `src/airport.js`, `src/planes.js`, `src/shapes.js` zeichnen Karte, Belohnungen, Anleitung (`src/pictures.js`) und Icon mit demselben Code. `src/career.js` zeichnet den Flughafen der Karriere. Weiche Schatten und Schriftränder sind fertige Bildchen (`sprite`); `ctx.filter` gibt es in Safari nicht.
- `assets/paper.svg`, `assets/ink.svg`: Papierkarte als `border-image`.

## Bewegung
Der Ring läuft, Flugzeuge fliegen, das gehobene Flugzeug folgt dem Finger 1:1. Der Papierkreis wächst weich mit der Menge, der Name weicht erst aus, wenn es voll wird. Neue Route und neue Stadt erscheinen in 260–280 ms, „+3“ steigt nach der Landung auf. Karten 160–220 ms. Der neue Teil des Flughafens wächst in 1,5 s aus dem Boden (Tippen überspringt). Mit „Bewegung reduzieren“ stehen Wolken, Hand und Markierung, und der Flughafen steht sofort.
