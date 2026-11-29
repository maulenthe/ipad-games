# Nightfall Keep – Gestaltung (Art Direction)

**Leitbild: „Ein Märchenreich in Pastell“** (Richtung Thronefall): weiche Formen, sanftes Licht, gemütlich am Tag,
geheimnisvoll in der Nacht. Low-Contrast-Welt, aus der Wichtiges (Gebäude, Gegner, Bauplätze) klar hervorsticht.

## Palette (`src/theme.js`)

| Rolle | Tag | Nacht |
|---|---|---|
| Wiese | `#a8c69f` | `#2c3a4f` |
| Wiese hell (Variation) | `#b9d4ad` | `#33445c` |
| Weg | `#e3d3b0` | `#4a5468` |
| Wasser | `#9cc9d9` | `#28405a` |
| Gebäude-Dächer | Terrakotta `#d98c6a` | gleich, abgedunkelt |
| Mauern/Stein | `#e9e1d3` | `#a9b0bf` |
| Akzent Gold | `#f2c46b` | Lichtkegel `#ffd98a` @ 0.35 |
| Gegner | Violett-Schatten `#5b3d6b` | leuchtende Augen `#ff9e7a` |
| Unerobertes Land | Nebel `#cfd6d0` @ 0.85 | `#0f1624` @ 0.9 |
| Panels | `#fbf7ef` (hell), Text `#3b3a36` | gleich |

Der Tag/Nacht-Wechsel ist ein **weicher Farbübergang über 2 s** (Interpolation der Palette), kein harter Schnitt.

## Formen und Details

- Gebäude als kleine, rundliche Modelle (Draufsicht mit leichter Schrägansicht), Dächer mit Farbe je Typ, Fenster, die nachts warm leuchten.
- Bauplätze: helle runde Plattformen mit dezentem Puls, wenn Gold für einen Bau reicht.
- Regionen: weiche, organische Grenzen; Nebel lichtet sich mit kurzer Animation bei Eroberung.
- Gegner: dunkle, weiche Silhouetten mit leuchtenden Augen; Bosse deutlich größer mit Aura.

## Bewegung (dezent)

- Bäume wiegen leicht, Wolkenschatten ziehen langsam über die Karte (Tag), Glühwürmchen (Nacht).
- Bauen: Gerüst → fertiges Gebäude in 400 ms, kleine Staubwolke.
- Feuerregen: einige glühende Punkte fallen weich, kurzes warmes Aufleuchten, kein Shake.
- Morgen: Sonnenaufgang-Farbverlauf, Einkommen als kleine aufsteigende Münz-Icons über den Häusern.

## Audio-Charakter (standardmäßig aus)

Effekte: Holzklopfen beim Bauen, sanftes Sirren der Pfeile, Glocke bei Nachtbeginn/Morgen.
Musik: Tag – leichte Laute/Harfe-artige Arpeggien; Nacht – tiefere, langsame Streicher-Pads.

## Tutorial (geführte erste Partie)

1. Willkommen: Burg schützen, Reich wachsen lassen.
2. Haus bauen (Gold am Morgen).
3. Bogenturm an der markierten Angriffsrichtung bauen.
4. Wellenvorschau erklären, Nacht beginnen.
5. Feuerregen einsetzen.
6. Morgen: Einkommen. Region erobern erklären (sobald verfügbar). Danach frei spielen.

## Burg im Kronrat

Die Handelsburg trägt eine gestreifte Markise über drei Arkaden. Das Torhaus der Militärburg hat Zinnen und ein Fallgatter. Über der Kuppel der Magieburg steht ein goldener Stern. Die Umrisse bleiben auch bei Nacht sichtbar.
