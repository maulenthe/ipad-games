# Nightfall Keep – Gestaltung (Art Direction)

**Leitbild für v1.0: Bilderbuch-Märchen.** Nutze weiche, verspielte Formen in kräftigen Farben.
Am Tag bleibt das Reich einladend. Nachts zeigen warmes Licht und klare Silhouetten, wo gekämpft wird.
Das Hauptmenü zeigt den aktuellen Spielstand vor der Karte. Die Illustration zeigt eine Insel mit Burg, Turm, Häusern und Palisade. Die Illustration erhält ihre Proportionen. Hinter der Insel bleiben Mond und Sterne sichtbar.
Für Gelände, Schatten, Licht und Treffer nutze `src/drawing.js` und die Palette aus `src/theme.js`.
Grafik-Dateien liegen in `assets/`. `style.txt` beschreibt den festen Bilderbuchstil. Die Bild-KI erzeugt aus `requests.json` transparente PNGs.
Die Herkunft steht in `assets/ASSETS.md`, sobald die Action die Dateien erzeugt. Zeichne das Gebäude auf Canvas, solange sein Bild fehlt.

Gegner zeigen ihre Rolle durch die Silhouette: Kapuze und Klinge, Schild, Wolfsprofil, Räder, Flügel, Stab, Keule oder Krone.
Der Renderer lädt nur freigegebene Gegnerbilder aus dem Manifest. Schildträger, Oger und Fledermausschwarm tragen die freigegebenen Bilder mit Endung `-v3`. Der Schamane trägt im freigegebenen Bild `enemy-shaman-v4.png` eine violette Robe und einen leuchtenden Stab. Unter der Figur liegt ein Schatten. Das Bild spiegelt sich horizontal mit der Laufrichtung. Der Canvas-Ersatz zeigt dieselbe Ausrüstung.

Aktive Angriffswege tragen am Rand des Reichs ein violettes Lager. Nachts leuchtet das Feuer. Fehlt das Bild, zeichnet Canvas ein Zelt mit Fahne. Rote Pfeile am Bildrand nennen Richtung und Gegnerzahl außerhalb des Blickfelds.

Eigene Truppen tragen das Bild ihres Kasernenpfads. Soldaten führen ein Kurzschwert, Ritter tragen Rüstung und Speerträger halten einen langen Speer. Der LP-Balken steht oberhalb der Figur. Ein goldener Ring markiert die Kronwache.

Langbogen, Ballista, Feuer und Frost haben eigene Sprites. Karte und Ausbaukarte verwenden dieselbe Bildquelle. Alle Ausbaupfade nutzen ihre freigegebenen Bilder. Das Grundbild oder die Canvas-Zeichnung bleibt als Ersatz verfügbar. Fehlt ein Mauerbild, zeichnet Canvas den gewählten Pfad.

Baumgruppen nutzen `decor-trees.png` mit 80 Weltpixeln. Sie halten Abstand zu Gebäuden, Ruinen und Rohstofffeldern. Bild und Canvas zeichnen dieselben freien Standorte. Wald, Steinbruch, Goldmine und Hain nutzen die freigegebenen Feldbilder mit 120 Weltpixeln. Nachts mischt die Karte die Gelände-Bilder mit dem dunklen Untergrund. Die Eroberungsvorschau zeigt dieselben Motive. Die Canvas-Landschaft bleibt als Ersatz sichtbar.

Die Steinkrone-Kampagnenkarte zeigt die ausgebaute Burg. Vor der Freigabe steht sie im Nachtlicht. Danach erscheint sie im Morgenlicht.

In Steinkrone zeigt die Karte für Burgstufe 2 und 3 die freigegebenen Burgbilder. Bis zum Laden zeigt sie das Grundbild der Burg oder den Canvas-Ersatz.

Im Kronrat zeigen Symbole die Wirkung der Beschlüsse. Linien verbinden die Stufen eines Pfads. Ein Schloss markiert einen Beschluss mit fehlender Voraussetzung.

## Palette (`src/theme.js`)

| Rolle | Tag | Nacht |
|---|---|---|
| Wiese | `#93b77d` | `#2c3a4f` |
| Wiese hell (Variation) | `#bad29a` | `#33445c` |
| Weg | `#e3d3b0` | `#455164` |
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
- Nacht: Angriffswege leuchten dezent in Fackelgold. Ruhige Straßen bleiben matt. Ein schwacher Bodenschein hebt die Silhouette jedes Gegners ab.
- Bauen: Gerüst → fertiges Gebäude in 400 ms, kleine Staubwolke.
- Feuerfalle: ein niedriger Steinring trägt Glut. Leuchtende Punkte zeigen die verfügbaren Ladungen. Bei Auslösung leuchtet der Wirkungsbereich kurz auf.
- Morgen: Sonnenaufgang-Farbverlauf, Einkommen als kleine aufsteigende Münz-Icons über den Häusern.

## Audio-Charakter (standardmäßig aus)

Effekte: Holzklopfen beim Bauen, sanftes Sirren der Pfeile, Glocke bei Nachtbeginn/Morgen.
Musik: Tag – leichte Laute/Harfe-artige Arpeggien; Nacht – tiefere, langsame Streicher-Pads.

## Tutorial (geführte erste Partie)

Die Ostmark-Vorschau hebt den Knopf „Baumenü öffnen“ in Gold hervor. Zum Nachtstart rahmt die Kamera die Burg und die Einmündungen der aktiven Angriffswege.

1. Willkommen: Burg schützen, Reich wachsen lassen.
2. Haus bauen (Gold am Morgen).
3. Bogenturm an der markierten Angriffsrichtung bauen.
4. Wellenvorschau erklären, Nacht beginnen.
5. Der Verteidigung zusehen oder die Nacht überspringen. Feuerfallen lösen von allein aus.
6. Morgen: Einkommen. Region erobern erklären (sobald verfügbar). Danach frei spielen.

## Hauptmenü

Im Hauptmenü liegt die Burg mit warmen Fenstern zwischen Tannen. Hügel, Mond und Straße bilden drei Tiefenebenen.

Beim Setzen eines Gebäudes markiert ein goldener Ring den Ort und die Reichweite. Palisaden zeigen ihre Ausrichtung zur Straße.
In der Karte zeichnet die Burg ihr Bild aus `assets/keep-castle.png`. Aufgerüstete Steinmauern erhalten ein eigenes Bild. Der Canvas-Ersatz bleibt für fehlende Bilder und zeigt Treffer unmittelbar. Die Nachtzusammenfassung nutzt die Landschaft aus dem Hauptmenü.

Das Wachtor nutzt `assets/gatehouse.png`. Der Sockel liegt quer zur Straße, das Bild bleibt aufrecht. Vor dem Bau markiert der Kreis den Bereich, in dem Truppen vom Tor profitieren.

Hof, Palisade, Mine und Holzfäller haben eigene Sprites. Die Palisade liegt quer zur Straße. Wimpel zeigen den Ausbaupfad, Punkte und Rauten zeigen die Turmstufe. Die Startkamera rückt die Burg ins Zentrum. Nach der ersten Nacht hält die Kamera den markierten Nachbarn sichtbar.
