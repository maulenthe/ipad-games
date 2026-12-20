# Hub Tycoon – Gestaltung (Art Direction)

**Leitbild: „Streckennetz auf Kartenpapier“** (Richtung Mini Metro): heller, ruhiger Hintergrund, kräftige Routenfarben,
viel Weißraum, perfekte Lesbarkeit. Elegant, aufgeräumt, fast wie ein Designplakat.

Flugzeugkarten zeigen zuerst das Bild und die Modelldaten. Die Markierung für Kauf, Leasing oder Hangar steht mit Abstand im rechten Bereich.

Vergleiche die Airline-Profile in zwei Karten mit festen Zeilen. Symbole kennzeichnen Buchungen und Ticketerlös. Ein Balken zeigt den Ruf nach vier Wochen.

## Palette (`src/theme.js`)

| Rolle | Farbe | Hex |
|---|---|---|
| Meer / Hintergrund | kühler Verlauf | `#eef5f0` bis `#cadde3` |
| Land | Papier mit grünem Verlauf | `#f1e7cb` bis `#d8dfc4` (Küstenlinie `#a7b6a2`) |
| Text / Flughäfen | Anthrazit | `#2b2d31` |
| Flughafen-Füllung | Weiß | `#ffffff` |
| Routenfarben (Reihenfolge) | Rot `#e2483d`, Blau `#2f6fdb`, Gelb `#f2b632`, Grün `#3aa05a`, Violett `#8a4fd0`, Türkis `#1aa6a6`, Orange `#f07a2b`, Pink `#e05a9c` | |
| Warnung (Überfüllung) | Roter Rahmen und „Voll“ an der Warteschlange | |
| Panels | Weiß `#ffffff`, Schatten weich, Text `#2b2d31` | |

Das Meer erhält einen kühlen Verlauf und dünne Kartenlinien. Gelände und Küsten behalten den ruhigen Papierstil.
Eine gestrichelte Linie zeigt den empfohlenen Anschluss einer neuen Stadt. Ein Ausrufezeichen markiert den Flughafen, bis ein Flugzeug die Route bedient. Der Stadthinweis bleibt einzeilig. Eine laufende Anschlussfrist steht in einem roten Feld. Neue Städte melden sich auf Weiß mit anthrazitfarbener Schrift und einem Punkt in der Stadtfarbe. Ist die Anschlussfrist derselben Stadt sichtbar, ersetzt sie die Meldung unten.
Das Hauptmenü zeigt das geprüfte Flughafenbild über dem gezeichneten Streckennetz. Die Stadtnamen bleiben sichtbar. Nordlicht Air nutzt das violette Flugzeug auf der Karte und in der Konkurrenz-Info.
Ein roter Rahmen und ein Pfeil kennzeichnen die Kasse bei Pleitegefahr. Die Zahl der Wochen steht weiß auf Rot. In den Finanzen steht die Prognose beim größten erfassten Verlust.
Für Schatten, Verläufe und Flughafen-Ausbau nutze `src/drawing.js`. Die Palette steht in `src/theme.js`.
Die Bild-KI erzeugt aus `assets/requests.json` transparente Sprites im Stil aus `assets/style.txt`.
Die Herkunft steht nach der Erzeugung in `assets/ASSETS.md`. Zeichne Flugzeuge und Flughäfen auf Canvas, solange ein Sprite fehlt.

Die Karte für „Transatlantik“ zeigt die Ostküste Nordamerikas, Grönland und Island. Der Schriftzug „NORDATLANTIK“ kennzeichnet die neue Karte. Küste und Meer nutzen die bestehende Palette.

Die Ausbauwahl zeigt Gates, Startbahn, Lounge und Wartungshangar in Karten mit 56 px großen Bildern. Ungebaute Ausbauten sind grau und nutzen 40 % Deckkraft. Liegt das Bild noch nicht vor, zeigt die Karte ein Canvas-Symbol.

Optionaler **Nachtmodus** später (dunkles Kartenpapier), nicht im ersten Release.

## Formen und Details

- Flughäfen: weiße Kreise mit Anthrazit-Rand (Größe nach Stadtgröße S/M/L), Name in kleinem, sauberem Label daneben.
- Stadtflächen (v0.71): Unter jeder Stadt liegt ein weicher Kreis ohne Kontur (`cityArea` `#d8d1b8` @ 0,6, Kontrast zum Land ≤ 1,15 : 1; Ø 56/80/110 px nach Stadtgröße) mit 4–8 Häuserblöcken (`cityBlock` `#c8c0a4`, 6–10 px, fest je Stadt). Nur auf Land, unterste Ebene im Karten-Cache. Neue Stadt blendet in 300 ms ein.
- Ringe (v0.72, v0.73 kräftiger): Außen um die Stadtfläche bis zu 4 Ringe in `cityRing` `#a3987a` (3 px, Abstand 8 px; QA: auf Start-Zoom sichtbar), je nach geflogenen Fluggästen pro Tag (`CONFIG.ui.cityRings`). Ein neuer Ring blendet in 300 ms ein, ein verlorener geht sofort. Kein Rot, keine Dauerbewegung.
  Hubs bekommen einen doppelten Ring.
- Routen: weiche Bögen (quadratische Kurven), Linienstärke 6 px, abgerundete Enden; mehrere Routen zwischen Gebieten nebeneinander versetzt.
- Flugzeuge: Turboprop, Narrowbody und Widebody haben je ein Bild aus der Draufsicht. Auf der Karte dreht sich die Nase zur Flugrichtung. Ein kleiner Punkt am Heck zeigt die Routenfarbe. Der Flugzeugtyp bestimmt die Größe im Flug. Ein Schatten hebt jedes Flugzeug vom Kartenpapier ab. Die Flottenleiste zeigt größere Bilder.
- Flughafen-Bild (v0.58): Oben in „Ausbau und Hub“ steht der ganze Flughafen auf einer Platte (Grasrand `grass`, Beton `concrete`, gelber Rollweg `taxiway`). Feste Plätze: Terminal-Sprite der Stufe hinten links, Hub-Turm hinten rechts, Stadtwerbung rechts, Startbahnen vorn (Canvas, eine je Stufe). Ungebautes ist ein gestrichelter Umriss mit Namen. Neues blendet in 300 ms ein, bei reduzierter Bewegung sofort. Fehlt ein Terminal-Bild, zeichnet Canvas einen Block in Stufengröße.
- Flugzeugkarten im Routen-Panel zeigen Typ, Sitze und Reichweite oben. Darunter stehen die drei Wochenwerte in einer Zeile.
- Finanzierung: Kaufs- und Leasingkarte zeigen die Kosten nebeneinander. Der Balken vergleicht zwölf Wochen. Auf der Route markiert „Leasing“ das Flugzeug.
- Passagiere (Gesellschafter 20.12., ersetzt Art 06.12.): Wartende stehen als Punkte neben der Stadt, ein Punkt = 10 Wartende, in Fünfer-Reihen wie die Augen eines Würfels. Die Farbe ist die Farbe der Route, mit der sie fliegen. Ein offener Punkt steht für weniger als 10. Rote offene Punkte: Wartende ohne Route. Je Route ein Block, höchstens 6 Blöcke (der letzte grau für alle weiteren), höchstens 8 Reihen. Kein Text auf der Karte; die Zahlen stehen im Flughafenfenster (Farbe, Ziel, Zahl).
- Überfüllung: Der rote Rahmen pulsiert und trägt die Aufschrift „Voll“. Bei reduzierter Bewegung steht der Rahmen still. Das Flughafen-Panel nennt die verbleibenden Tage bis zum Rufverlust.

## Bewegung (dezent)

- Route ziehen: Linie folgt dem Finger, rastet beim Ziel weich ein (kurzes „Einschnappen“).
- Neue Stadt: Kreis wächst mit einem sanften Puls auf, Name blendet ein.
- Ein-/Aussteigen: Symbole gleiten ins Flugzeug, kleines Häkchen bei Ankunft.
- Wochenwechsel: dezentes Band oben („Woche 14“), Monatsbilanz als ruhiges Panel.

### Bewegung seit v0.41 (Richtung 2.0)

Jede Bewegung trägt eine Information. Werte stehen in `CONFIG.ui`.

- **Kondensstreifen:** weiß, 5 Segmente, 20 % der Route hinter dem Flugzeug. Zeigt Flugrichtung und Tempo.
- **Steigflug:** Das Flugzeug wächst bis zur Mitte des Flugs um 30 % und sinkt vor der Landung.
- **Erlös:** Bei der Landung steigt eine goldene Münze mit dem Betrag 26 px über die Stadt und verblasst in 2,4 Sekunden.
- **Ungeduld:** Wartende Figuren hüpfen 3 px, sobald das Terminal zu 70 % voll ist. Bei `prefers-reduced-motion` stehen sie still.
- **Münze zur Kasse:** Eine goldene Münze (14 px) fliegt in 0,65 Sekunden von der Stadt zur Kasse. Die Zahl der Kasse wächst kurz um 16 %.
- **Lob:** Meilensteine und Boni erscheinen als helle Meldung mit goldenem Rand (5 Sekunden).

## Audio

Gestrichen (Entscheidung des Gesellschafters, 2026-11-29). Baue kein Audio.

## Tutorial (geführte erste Partie)

1. Willkommen: Passagiere wollen zu Städten mit ihrem Symbol.
2. Erste Route Berlin–London ziehen.
3. Flugzeug kaufen und der Route zuweisen.
4. Zusehen, wie Passagiere einsteigen; Einnahmen erklären.
5. Figuren nach Ziel und die Warnung am vollen Terminal erklären.
6. Ticketpreis/Bilanz-Panel zeigen (sobald verfügbar). Danach frei spielen.

## Hauptmenü

Die Zeichnung im Hauptmenü greift Küstenlinien, Flughafen-Kreise und farbige Routenbögen der Spielkarte auf.

Zu Beginn markieren gestrichelte Ringe die Flughäfen für die erste Route. Die Markierung verschwindet nach dem Bau der Route.
