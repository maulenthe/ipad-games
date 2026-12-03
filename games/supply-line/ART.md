# Supply Line – Gestaltung (Art Direction)

**Leitbild: „Industrie-Blaupause bei Nacht“.** Eine dunkle, ruhige Fläche, auf der warmes Messing und Kupfer leuchten.
Klar wie Mini Metro, warm wie eine Werkstatt. Dezent animiert: Dampf steigt, Zahnräder drehen sich langsam, Güter gleiten.

## Palette (`src/theme.js`)

| Rolle | Farbe | Hex |
|---|---|---|
| Boden | dunkles Olivgrau | `#1b211d` |
| Gitter/Blaupause-Linien | gedämpftes Graugrün, 6 % Deckkraft | `#e8efe9` @ 0.06 |
| Pfad | warmes Lehmbraun, leise Pfeile (›) alle 2,5 Felder in Laufrichtung zum Tor, keine Mittellinie (seit v0.43.0) | `#5a4632` (Rand `#6e573f`, Pfeile `#f1ede4` @ 0.16) |
| Akzent 1 – Messing | Türme, Auswahl, Gold | `#d4a24c` |
| Akzent 2 – Kupfer | Fabriken, Leitungen | `#c8743c` |
| Dampfweiß | Texte, Dampf | `#f1ede4` |
| Netz/OK | Patinagrün | `#7fbf9a` |
| Gefahr | Signalrot | `#e5604f` |
| Panels | `#161b18` @ 0.94, Rand `#2c342f` | |

Güterfarben: Holz `#8b5e3c`, Bolzen `#d9b98a`, Erz `#8d8f96`, Kohle `#3a3a3f`, Eisen `#b8bcc4`, Granaten `#5b6068`,
Öl `#1e1e22` (heller Rand), Brandöl `#f08a3c`, Kupfer `#c8743c`, Spulen `#e0a06a`.

## Formen und Details

- Gebäude: einfache geometrische Grundformen mit **einem** charakteristischen Detail (Sägewerk = Sägeblatt, Werkstatt = Amboss,
  Schmelze = Schornstein mit Glut, Depot = Ring mit Speichen). Linienstärke einheitlich 2 px (Weltmaß), Radien 6 px.
- Türme: rund, Lauf zeigt zum Ziel und dreht sich weich (max. Drehgeschwindigkeit in config). Upgrade-Stufen sichtbar (Ringe/Läufe).
- Feld-Schild (v0.59.0): ein runder Chip in der Mitte jedes freien Rohstofffelds, dunkle Füllung, dunkler Messingrand (`brassDark`), Gut-Icon. Mindestens 32 px, höchstens 44 px auf dem Bildschirm. Blass (45 %) ohne Forschung, kein Schild, wenn die Kampagnenkarte die Kette nicht anbietet. Freigeschaltet: Schild springt auf (+35 %) und sendet 2 goldene Ringe (1,6 s). Bei gewählter Förderung: passende Schilder mit goldenem Rand und sanftem Puls, die anderen 25 %. Fehlt auf dem Menü-Schaubild.
- Karten-Plan (v0.60.7): Kampagne und Knopf „Weiter“ zeigen jede Karte als Plan, nicht als Gelände-Foto. Die ganze Karte, 78 px hoch (`campaign.pic`). Wenige Farben aus `THEME.plan`: Boden dunkel, Wald und Felder kaum heller, Wasser blau, Pfad hell (mindestens 2,5 px), Brücken Messing, HQ goldenes Quadrat, Tore rote Punkte mit hellem Rand. Gesperrte Karten 72 % und leicht entsättigt.
- Rohstofffelder: ruhige Muster (Wald = flache Patinafläche mit wenigen großen Baum-Dreiecken, Erz = Punkte, Kohle = dunkle Punkte, Öl = Tropfen, Kupfer = Rauten; je Feld 3 Zeichen, gedämpft).
- Boden: ruhig wie bei Mini Metro, nur sehr schwache Flecken. Keine Grasstriche, keine Steine. Netz, Gebäude und Güter sind die hellsten Elemente.
- Fluss und Brücke (Rostfluss): Wasser dunkel wie das Meer der Messingküste. Die Brücke ist heller als der Boden (Holzdeck mit Fugen, Messing-Geländer zur Wasserseite), denn sie gehört zum Nachschub-Puzzle.
- Status-Zeichen am Gebäude (SL-028): ein runder Chip oben rechts, mindestens 22 px auf dem Bildschirm, ein Icon. Bernstein mit Gut-Icon = wartet auf dieses Gut (sanfter Schein, kein Blinken). Dunkel mit Messingrand, Gut-Icon und Balken = Lager voll. Rot mit X = nicht im Netz (beim Turm oben links). Grau mit Pause = pausiert.
- Munition am Turm: Balken mindestens 32×5 px auf dem Bildschirm (heller Grund, dunkle Kontur), Warnschild mindestens 18 px, ein leerer Turm pulsiert dezent rot (1 s).
- Gegner: Steampunk-Automaten als einfache Silhouetten (Läufer = Kreis mit Beinchen-Andeutung, Panzerkäfer = Halbkreis mit Panzerlinien,
  Flieger = Propeller-Raute). Lebensbalken nur, wenn beschädigt.

## Bewegung (dezent)

- Bauen: Gebäude „wächst“ in 250 ms aus dem Boden (Skalierung 0.85 → 1, ease-out), kleine Dampfwolke.
- Produktion: langsam drehendes Zahnrad/Sägeblatt, Dampfwölkchen alle paar Sekunden.
- Güter: runde Marke mit dem Icon des Guts (Rand in der Güterfarbe), gleitende Bewegung, kurzer Schweif. Jedes Gut hat ein eigenes Icon (`src/icons.js`), auch in den Panels.
- Nachschub kommt an: Ein Turm, der mindestens 2 s nicht schießen konnte, zeigt beim ersten Schuss-bereit einen Ring in Patinagrün `#7fbf9a` und das Wort „bereit“ (0,9 s, wächst und blendet aus).
- Treffer: Gegner blitzt 80 ms hell auf. Tod: kurze Zerfall-Partikel (6–8 Stück, 300 ms). Kein Screen-Shake.
- Wellenstart: dezentes Banner („Welle 12 – Panzerkäfer“), 1,5 s.

## Clean-Pass (Gesellschafter, 2026-12-03) – Regeln für alle Pakete

- **Jede Information genau einmal.** Steht ein Wert schon an einer Stelle, zeigt keine zweite ihn. Preise stehen nur auf dem Knopf, der kauft.
- **Gleiche Dinge gleich bauen.** Zwei Karten nebeneinander haben dieselben Zeilen in derselben Reihenfolge und Höhe (CSS-Subgrid, leere Plätze bleiben frei). Zusatzeffekte stehen in einer festen Zusatz-Zeile.
- **Wenig gleichzeitig.** Ein Panel zeigt oben nur Zustand und das, was jetzt zu tun ist. Details (Verbrauch, Weg, Werte, Einstellungen) liegen hinter einem Knopf „Details“ (gestrichelt, volle Breite, 44 px).
- **Eine Aussage je Thema.** Warnungen folgen derselben Prognose wie die Wellen-Vorschau. Sagt sie „reicht“, warnt nichts anderes.
- **Knöpfe mit Luft:** mindestens 6 px Innenabstand links und rechts, Text nie bis zum Rand.
- Turm-Panel (v0.77.0): Kopf (Icon, Name, Zustand, Vorrang, Abriss, ✕) → Munition (+ Engpass, Warnung) → „Details“ → Ausbau mit zwei gleichen Spalten.
- Endfenster (v0.78.0): Kopf (Titel, Karte · Schwierigkeit · Welle) → Stern-Zeile (Leben stehen nur hier) → Grund-Box mit einem Schritt und dem freien Gold → 4 Kacheln (Gegner, feuerbereit, Lieferungen, Spielzeit) → zwei Spalten → Knöpfe. Alle Knöpfe einzeilig, 56 px hoch, kurze Namen („Karte“, „Endlos“, „Nochmal“, „Kampagne“), Hauptknopf „Weiter: <Karte> ›“ mit Plan. Ab v0.78.7 gilt die Box-Regel für jeden Grund (Rat + freies Gold in einem Satz); „Besiegt von“ nur bei mehr als einer Turmart.
- Kommandant (v0.78.2): Der Kreis links an einem Talent zeigt nur den Zustand (✓ gewählt, Schloss gesperrt, gefüllt = wählbar, grau = zu wenig TP). Die Kosten stehen nur als „· 1 TP“ neben dem Namen.
- Front bricht (v0.78.3): Rot zeigt nur Gegner und die Stelle, an der du handeln musst. Ein Turm ohne Munition hat genau ein rotes Zeichen: das Warnschild. Kein Leer-Ring, kein Reichweiten-Ring. Der rote Pfad-Abschnitt hat höchstens 0,25 Deckkraft.
- Depot und HQ (v0.78.6): Kopf wie beim Turm → Balken „Auslastung“ mit einem Wort (frei, knapp, voll; voll: roter Rat darunter) → beim HQ das Lager → Ausbau-Karte wie ein Turm-Pfad (Stufen-Kreise, Knopf mit Preis-Chip, „Netzradius 3 → 4 Felder“, „Durchsatz 4 → 8 Güter/s“). Fehlt Forschung: „🔒 Depot II · 80 Gold“ auf dem Knopf. Höchste Stufe: Leiste mit den Werten in einer Zeile.
- Bauphase (v0.78.5): Nach einer Welle bleibt die Bilanz zu. Der Chip oben links zeigt ihre Kopfzeile (rot bei Verlust, grün bei Serie) und öffnet die Zahlen auf Antippen. Der Rat für die nächste Welle steht nur in der Wellen-Vorschau.
- Bauphase-Karten (v0.78.8): Höchstens eine Karte zur Zeit. Eine offene Lernkarte klappt die Wellen-Vorschau zu ihrer Zeile (wie ein offenes Panel). Ein neuer Gegner hat keine eigene Tipp-Karte: Eigenschaften und Rat stehen als eine goldene Zeile (13 px) unter seiner Zeile in der Vorschau.
- Wellen-Vorschau (v0.78.9): höchstens 300 px breit. Kopf „Welle N · M Gegner“ → Gegner-Zeilen (Boss als rotes Abzeichen wie „neu“) → Prognose mit Balken (eine Zahl „hergestellt von Bedarf“, Legende „mit Bau“ ohne Zahl) und ein Rat → „In Reichweite“ nur mit Schritt → Knopf „Details“ (gleich wie im Turm-Panel) für Stärke, Gegner-Zuwachs und gute Reichweite. Farben: grün hält, Bernstein unter 5 % leer, Rot ab 5 % oder bei Verlust von ♥.
- Rand-Schilder (v0.78.9): Breite aus dem Text plus 10 px Innenabstand je Seite. Ein Zeichen je Bedeutung: Pfeil = Richtung, ♥ = hier gehen Leben verloren. Kein „»“.
- Kampagne (v0.78.1): Der Kopf erklärt Sterne und Talentpunkt einmal. Jede Karte zeigt oben rechts eine Zeile mit 3 Stern-Chips („★ Sieg“, „★ 15 ♥“, „★ Herausforderung“): gefüllt in Messing = geholt, Umriss = offen. Darunter rechts der Rekord.
- Einstellungen (v0.78.12): Jeder Schalter ist eine Zeile: Name links (Kleinschrift wie „Schwierigkeit“), „An | Aus“ rechts (aktiver Teil in Messing). Kein Knopf mit „ein/aus“, kein Toast nach dem Umschalten. Export und Import stehen nebeneinander unter der Zwischenzeile „Spielstand“. Entwickler-Optionen nur mit `?dev` in der Adresse.
- Fabrik-Panel (v0.78.14): Kopf wie beim Turm → eine Rezept-Zeile als Bild: je Gut ein Platz (76 px: Icon 22 px + „4/4“, darunter Balken 8 px), „+“ zwischen Eingängen, Pfeil mit der Rate darunter, dann der Ausgang. Wartet die Fabrik, ist der fehlende Eingang rot (Balken und Zahl); ein volles Ausgangslager ist Bernstein. Rezept-Mengen und Zeit je Stück nur hinter „Details“. Keine Rate doppelt.
- Forschung (v0.78.15): Knoten = Kreis 52 px + Name + eine Preis-Zeile (Messing = bezahlbar, grau = noch nicht; erforscht ohne Preis). Erforscht: Patinagrün mit Häkchen. Gesperrt: blasser Kreis mit Schloss, durchgezogener Rand. Gewählt: nur ein Messing-Ring. Linien immer durchgezogen 2 px (grau offen, grün erforscht). Der Knopf der Detail-Karte trägt den Zustand („Erforschen · 120 FP“ oder grau „Noch 108 FP“); kein Zustands-Chip.
- Hauptmenü (v0.78.17): Jeder Knopf = Name (19 px) + eine Zeile (15 px, grau). Kein Symbol im Knopf. Hauptknopf (Weiterspielen, sonst Neues Spiel) in Messing; freie Talentpunkte = Messing-Rand + goldene Zeile. Die Schwierigkeit steht nur am Schalter darunter; eine laufende oder beendete Partie nennt ihre eigene.
- Hauptmenü-Schaubild (v0.89.4): Titel und Knöpfe stehen auf ruhiger, dunkler Fläche (Verlauf deckend bis 40 %, offen ab 75 %). Das Schaubild beginnt rechts der Knopf-Spalte: HQ bei 69,5 % der Breite (x ≈ 820 px bei 1180), Gegner erst ab x = 480 px, der Eingangspfeil liegt unter dem Verlauf.
- Marke (v0.78.13): Ein Zeichen überall – Messing-Linie wie ein Metro-Plan, Kupfer-Zahnrad, 3 Güter. Quelle `assets/app-icon-b-v2.png` (gpt-image-2, 1024 px, deckend, zugleich App-Store-Symbol). Daraus verkleinert: `icon-512.png`, `icon-180.png`; Startbilder `splash/*.png` (Zeichen ca. 300 px bei 2360 px Breite), Ladebild und Hauptmenü (120 px). Außerhalb des App-Symbols immer mit 22 % Eckradius (`CONFIG.brand.radius`). Neues Symbol = nur die Quelldatei tauschen und die Bilder neu verkleinern.

## Typografie

System-Schrift (`-apple-system`), Zahlen tabellarisch (`font-variant-numeric: tabular-nums`). Überschriften 600, Fließtext 400.
Mindestgrößen im Panel: Werte 13 px, Preise 12 px. Ausbau-Karte: eine Hauptzeile mit Icon, 17 px (Vorher grau, Nachher Patinagrün `#7fbf9a`), darunter ein Balken „Wirkung“ Vorher/Nachher (Art, 2026-11-30). Kosten-Zeile: Gut-Icon + „Bolzen pro Minute“ (grau), darunter „▲ mehr“ orange oder „▼ weniger“ grün mit Vorher → Nachher (v0.50.1).

## Audio-Charakter (standardmäßig aus)

Effekte: Zischen beim Bauen, metallisches Klacken bei Armbrust, dumpfes Plopp beim Mörser, Knistern bei Tesla.
Musik: ruhiger Industrie-Ambient (tiefe Drones, leiser Rhythmus wie ferne Maschinen, langsam wechselnde Akkorde).

## Tutorial (geführte erste Partie)

1. Willkommen: Ziel erklären (Gegner dürfen das Ende des Pfads nicht erreichen).
2. Sägewerk auf Wald bauen (Spotlight auf Waldfeld).
3. Bolzenwerkstatt bauen – Güterfluss zeigen.
4. Armbrust am Pfad bauen – Munitionsbalken erklären.
5. Zweite Armbrust an der Kurve unten bauen (zweiter Pfad-Abschnitt). Wer so baut, hält Welle 1 ohne Verlust.
6. Welle starten.
7. Depot bauen, um das Netz zu vergrößern.
8. „Welle früher rufen“ erklären. Danach frei spielen.

Rahmen: Das Spotlight des Tutorials ist gestrichelt in Dampfweiß `#f1ede4` und pulsiert langsam (2,4 s). Der Auswahlrahmen eines Gebäudes ist durchgezogen in Gold. Beide sind nie gleich (Art, 2026-11-30).
