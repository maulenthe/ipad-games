# Supply Line – Gestaltung (Art Direction)

**Leitbild (ab 2026-12-03): „Lebendiges Netz – eine Modellbahn in Messing. Das Netz bringt das Licht.“** Details und Regeln für die Karte: „Art Bible 2.0“ (direkt unten).
Altes Leitbild „Industrie-Blaupause bei Nacht“ bleibt die Grundlage für HUD und Panels (Abschnitte ab „Palette“). Auf der Karte gilt bei Widerspruch die Art Bible 2.0.

## Art Bible 2.0 – „Lebendiges Netz“ (Art-Director, ab 2026-12-03)

Stand 07.12., 13:37: **Hier stehen nur die gültigen Regeln (A, B) und die offenen Kapitel (L, M2, N).** Die gebauten Kapitel stehen in `ART_ARCHIV.md` (Liste unten; Ziel ≤ 300 Zeilen, CSO 06.12.). G Wetter entfällt (gebaut nach B-Kurzform, `weatherview.js`).
Nächster Lauf: Prüfung N, sobald gebaut (Eisenkessel Endlos W25, Übersicht); sonst Kapitel O „Erste Minute auf dem iPad“ (Start-Ansicht Kohlental bei 1366 × 1024: was sieht man vor dem ersten Tipp).
Stimmungsreferenz: `assets/chapter-1-kohlerevier.png`, `chapter-2-kueste-gebirge.png`, `chapter-3-winterfront.png` (Kapitel-Titelbilder, 03.12.) – Licht nur am Netz, Dämmerung außerhalb. Die Karte bleibt flacher und ruhiger als diese Bilder; übernimm Licht und Farben, nicht die Detaildichte.
Maße in Feldern (1 Feld = 48 Welt-px = `CONFIG.world.tile`), Linien in Welt-px. Alle Werte gehören in `THEME`/`CONFIG.anim`, nicht in den Code.

### A. Leitbild und Grundregeln

**Schärfung des Leitbilds (Art, 03.12.):** Die Karte liegt im Dämmerlicht. **Licht gibt es nur, wo dein Netz reicht.** Jedes Depot ist eine Lampe,
jede Verbindung ein Weg, der mit dem Verkehr zum Gleis wächst. Gründe: (1) Das Netz ist der Kern des Spiels und wird der schönste, hellste Teil des Bildes.
(2) Die Netzreichweite ist ohne Netz-Ansicht lesbar: hell = versorgt. (3) Netz-Gegner haben eine sichtbare Wirkung: Wo der Saboteur kappt, geht das Licht aus.
(4) Die drei Biome unterscheiden sich vor allem durch Licht und wenige Farben, nicht durch mehr Details.

Regeln (prüfbar am Screenshot 1180×820, Zoom 1):
1. **Helligkeit (hell → dunkel):** Gegner und Warnungen > Träger und Güter > Gebäude und Türme > Netz-Wege > Gegner-Pfad > Boden im Netzlicht > Boden außerhalb. Bricht ein Effekt diese Reihenfolge, ist er falsch.
2. **Pfad ≠ Weg:** Der Gegner-Pfad ist ein breites, mattes Band in Erdtönen. Netz-Wege sind schmale Metall-Linien (Messing, Kupfer). Nie dieselbe Farbe für beides.
3. **Bewegung = Information:** Ein Gebäude ohne Arbeit steht still und ist dunkel. Nur was arbeitet, dreht, raucht oder leuchtet.
4. **Unruhe-Budget je Bildschirm:** höchstens 40 bewegte Effekt-Teile (jede Rauchwolke, jeder Funke zählt) plus ein Wetter-Effekt. Ist das Budget voll, fällt zuerst Wetter weg, dann Rauch. Träger, Gegner und Treffer fallen nie weg.
5. **Canvas zuerst:** Alles auf der Karte wird mit Canvas gezeichnet (scharf bei jedem Zoom, drehbar). Bild-Dateien nur für Titelbilder, Menü und App-Symbol.

**Ebenen (unten → oben):**
1. Boden des Bioms und Gelände (Wald, Felder, Wasser, Höhenlinien, Deko) – Cache (`buildTerrainLayer`).
2. Gegner-Pfad – Cache.
3. Netzlicht (abdunkeln außerhalb, Schein innen) – eigener Cache, neu nur bei Netz-Änderung.
4. Feld-Schilder (über dem Licht, damit man Rohstoffe immer findet).
5. Netz-Wege (Pfad, Karrenweg, Gleis) – Cache, neu bei Stufen-Wechsel; nur das Wachsen ist live.
6. Schlagschatten von Gebäuden und Türmen.
7. Gebäude und Türme mit Licht im Takt.
8. Träger (Kiepe, Lore, Zug).
9. Rauch, Dampf, Funken.
10. Gegner, Geschosse, Treffer.
11. Wetter (Bildschirm-Raum, über der Karte, unter dem HUD).
12. Markierungen (Warnschild, Tor-Schilder, Netz-Ansicht, Geist, Auswahl).

**A2 Helligkeits-Leiter in Zahlen (Art, 04.12., 14:00).** Regel 1 als Messwert: Helligkeit L* (CIELAB), gemessen am Screenshot 1180 × 820, Zoom 1, ohne Effekte.
Befund Hafenfestung W11 (v0.130.0): Boden im Netzlicht L* 27 = Turmsockel `#3a4049` L* 27 – Türme und Werkstätten trennt nur noch ihr Schatten. Der Pfad im Licht hat L* 43 und ist die hellste große Fläche der Karte (heller als jeder Gebäudekörper, L* 27–35). Bei 6 Pfaden wie auf Karte 10 bestimmt der Pfad das Bild, nicht das Netz.

| Ebene | L* | Werte je Biom (I · II · III) |
|---|---|---|
| Boden außerhalb des Netzes (gedämmert) | 8–12 | aus B, unverändert |
| Boden im Netzlicht | höchstens Biom-Boden + 6 | ≤ 18 · ≤ 20 · ≤ 24 |
| Gegner-Pfad, Fläche (im Licht und außerhalb gleich) | 23–27 | `#4a3a2a` · `#433e36` · `#403b38` |
| Gegner-Pfad, Rand und Pfeile | Fläche + 6 | Rand `#5c4a36` · `#55503f` · Schneerand wie B |
| Gebäude- und Sockelkörper | 27–36, immer ≥ Pfad und ≥ Boden im Licht + 8 | Farben bleiben |
| Kupfer, Messing, Güter, Gegner, Warnungen | ≥ 55 | Farben bleiben |

- **Netzlicht hellt den Pfad nicht auf.** Der Schein (B „Netzlicht“) spart die Pfad-Felder aus, wie heute schon das Abdunkeln (`pathShare`). Der Pfad bleibt so eine ruhige, gleich dunkle Bahn; das Licht liegt auf dem Land des Spielers.
- **Kantenlicht** an jedem Gebäude und Turm: 1 px Linie oben und links auf der Kontur, `#f1ede4` @ 0,14 (Licht kommt von oben links). Es trennt jeden Körper vom Boden, auch wo der Schatten auf dunklem Grund verschwindet. Im Sockel-Vorrender (D1) mitzeichnen, kostet nichts pro Frame.
- **Prüfung (automatisch möglich):** Pixel an 5 festen Stellen je Karte messen (Boden außen, Boden im Licht, Pfad, Sockel, Werkstatt). Alle Werte in ihrer Zeile; Sockel − Boden im Licht ≥ 8.

**Schatten:** Licht kommt in allen Biomen von oben links. Gebäude und Türme werfen einen Schlagschatten mit Versatz (+0,06 | +0,08) Felder in der Biom-Schattenfarbe,
weich bis höchstens 4 px. Leistung: je Gebäudetyp einmal vorrendern, nicht pro Frame mit `shadowBlur`.

### B. Biome je Kapitel

Messing, Kupfer, Patina, Signalrot, alle Güterfarben und alle HUD-Farben bleiben in jedem Biom gleich (Wiedererkennung). Ein Biom ändert nur die Zeilen unten.
Daten: `THEME.biomes.{coal, coast, winter}`; jede Karte nennt ihr Biom in `CONFIG.maps.<id>.biome` (Karten 1–5 = `coal`).

| Rolle | I Kohlerevier (Karten 1–5) | II Küste und Gebirge (6–10) | III Winterfront (11–15) |
|---|---|---|---|
| Stimmung | Abend, Lampenlicht, Kohlestaub | kühler Tag, Wind, klare Sicht | Nacht, Schnee, Kälte |
| Boden | `#1b211d` (wie bisher) | Schiefer `#1d2429` | Schnee bei Nacht `#262d36` |
| Boden-Flecken (höchstens ±3 % Helligkeit) | `#20271f` | Gras `#222b2a`, Fels `#2a3036` | Wehen `#303845` |
| Gegner-Pfad / Rand | `#5a4632` / `#6e573f` | Schotter `#5b5448` / `#6f675a` | gefrorener Lehm `#4a4440` / Schneerand `#8a96a3` @ 0,35 |
| Wald (Fläche / Baum) | `#2b3f32` / `#3b5a45` | Kiefer `#263a35` / `#35514a` | `#2c3a3a` / `#35514a` mit Schneekappe `#c9d3dc` @ 0,5 |
| Wasser (Fläche / Welle) | `#14262b` / `#2b4a52` | Meer `#132a33` / Gischt `#f1ede4` @ 0,28 | Eis `#2f3c48` / Risse `#8a96a3` @ 0,4 |
| Biom-Merkmal (nur Deko auf leeren Feldern, höchstens 6 % der Felder) | Halden: flache Hügel `#23262a`, 3 Kohle-Punkte `#3a3a3f` | **Höhenlinien** `#e8efe9` @ 0,07, 1 px; Linien-Abstand zeigt die Steigung (eng = steil) | Schneewehen: weiche Bögen `#3a4452`, 2 px |
| Netzlicht innen (additiv) | `#ffd9a0` @ 0,07 | `#e6f0ff` @ 0,04 | `#ffc87a` @ 0,10 |
| Abdunkeln außerhalb des Netzes | `#0c0f0d` @ 0,30 | `#0a0e12` @ 0,18 | `#06080c` @ 0,45 |
| Schlagschatten | `#000000` @ 0,35 | `#0a0e12` @ 0,28 | `#000000` @ 0,40 |
| Rauch und Dampf | `#f1ede4` | `#f1ede4` | `#dfe6ee` |
| Wetter (Kurzform, Details in G) | Kohlestaub-Dunst | Nebelbänke, Gischt an der Küste | Schneefall; Sturm nur in Bosswellen |

**Netzlicht (Ebene 3):** Je Depot und HQ ein weicher Kreis mit Radius = Netzradius + 0,5 Felder, Rand weich über 0,75 Felder. Innen: Schein der Biom-Farbe,
zur Mitte hin stärker. Außerhalb aller Kreise: Abdunkeln laut Tabelle; der Gegner-Pfad und die Tore außerhalb nur mit der halben Deckkraft (man sieht Gegner kommen).
Neues Depot: Der Lichtkreis wächst in 0,6 s (ease-out) – das ist der Moment „das Netz bringt Licht“. Leistung: Maske als Offscreen-Canvas mit 12 px je Feld,
weich hochskaliert; ein wachsender Kreis wird live gezeichnet, bis er fertig ist, dann in den Cache übernommen.
**Grenze:** Abdunkeln nie stärker als in der Tabelle. Feld-Schilder, Gegner, Tor-Schilder und Warnungen liegen immer über dem Licht.
Netz-Ansicht an: Abdunkeln auf die Hälfte (die Ansicht hat ihre eigene Netzfläche).

**Wetter (Kurzform):** I: 2 Dunstbänder `#e8efe9` @ 0,03, 3 Felder hoch, ziehen in 60 s über das Bild (Grenze 0,05). II: höchstens 2 Nebelbänke `#dfe8ee` @ 0,05,
4 Felder hoch, 45 s (Grenze 0,07; nie über einem Tor stehen bleiben). III: 50 Flocken im Bildschirm-Raum, 1,5–2,5 px, `#f1ede4` @ 0,35, fallen 40 px/s schräg
(Grenze 80 Flocken, 0,45); Sturm nur in Bosswellen: Schleier `#dfe6ee` @ 0,10 und 80 schnellere Flocken, endet mit der Welle.
Wetter ist nur Optik. Hat eine Karte eine Wetter-Regel, zeigt das HUD sie zusätzlich. Einstellung „Wetter An | Aus“ (Standard An).
### Gebaute Kapitel (Text in `ART_ARCHIV.md`)
B2 Küste und Gebirge · B3 Winterfront, Eis, Luftkampf · B4 Kohlerevier im Abendlicht · B5 Felder als Gelände, Modellplatte · B6 Wasser, Eis, Gletscher · C Wege, Träger, Fabriken · D Türme, Veteranen, Verbund · E1–E3 Gegner-Silhouetten, Boss-Auftritt · F Effekte und Treffer · H1–H4 Kapitel, Feldzug-Karte, Hauptmenü, Ende-Bühne, Tutorial · I Gebäude je Rolle und Kette · J Endlos und Meisterstück · K Werk-Vorrang und Frost (v0.221.0) · M1 Läufer als Aufzieh-Automat (v0.220.0) · Audio und alter Tutorial-Ablauf.
Ein gebautes Kapitel gilt weiter. Ändert ein neues Kapitel hier eine Regel von dort, steht das im neuen Kapitel („ersetzt B2 …“).

### L. App-Store-Bilder (Art, 06.12., 19:37) – Vorlage, bauen erst mit der App-Hülle

Befund `store/screenshots/` (05.12.): Menü, Kampagne und ein gebautes Netz, alle aus Kapitel I, vor B5, ohne Titel. Kein Bild zeigt Winter, Boss oder eine Entscheidung. In der App-Store-Suche sieht man die Bilder nur ≈ 300 px breit: dort entscheidet das erste Bild.
**Rahmen (alle 5 Bilder gleich):** 2732 × 2048 px (13-Zoll-iPad quer). Das Spielbild (logisch 1366 × 1024, Faktor 2) liegt auf 84 % verkleinert (2295 × 1720) unten mittig als **Modellplatte auf dem Tisch** (B5.4): Holzkante 28 px `#2a2118`, Messing-Leiste und 4 Eckbeschläge, Schatten, Tisch `#14110d` mit Maserung. Oben 300 px Titel: eine Zeile, System-Schrift 600, 76 px, `#f1ede4`, linksbündig bei x = 218, davor ein Messing-Punkt Ø 22 px `#d4a24c`. Kein Geräterahmen, keine Pfeile, keine Abzeichen.
| # | Motiv | Karte · Moment | Zoom | Titel DE / EN |
|---|---|---|---|---|
| 1 | Das Netz bringt das Licht | Polarnacht W12 (Bot `BRIDGE_P`), 4 s nach Wellenstart, Flak schießt, Schneefall an | 0,9 | „Dein Netz bringt Licht an die Front.“ / “Your network brings light to the front.” |
| 2 | Boss | Eisenkessel W15, 3 s nach dem Boss-Auftritt (E3), Leviathan in der Bildmitte, Türme mit Stufe II–III | 1,2 | „Halte die Front gegen Automaten-Kolosse.“ / “Hold the line against clockwork giants.” |
| 3 | Feldzug | Feldzug-Karte mit 12 Siegen, Kapitel III offen, eine Lieferung gewählt (H2) | – | „15 Karten. 3 Kapitel. Ein Feldzug.“ / “15 maps. 3 chapters. One campaign.” |
| 4 | Entscheidung | Eisgang nach dem Eisbruch, Entscheidungskarte offen (`tests/shot-thaw.mjs`) | 1 | „Jede Wahl zeigt vorher ihren Preis.“ / “Every choice shows its price first.” |
| 5 | Tagesbefehl | Telegramm über dem Hauptmenü, Tafel mit Werkmeister und 2 Mitspielern | – | „Jeden Tag ein neuer Befehl.“ / “A new order every day.” |
- Im Bild: HUD sichtbar, Gold und ♥ wie in einer echten Partie. Kein Tipp-Toast, keine Lernkarte, kein Tutorial-Sucher (Bild 4: nur die Entscheidungskarte).
- Reihenfolge = App-Store-Reihenfolge. Bild 1 ist das stärkste Bild des Leitbilds (warmes Netz in kalter Nacht) und steht darum vorn.
- Technik: Rahmen per Playwright aus einer lokalen HTML-Seite in `store/` (Canvas, keine fremden Schriften), als Erweiterung von `tests/screen-check.mjs`.
**Prüfung L:** Die 5 Bilder nebeneinander bei 300 px Breite: Jedes Bild hat ein anderes Hauptmotiv und anderes Licht, jeder Titel ist lesbar.

### M. Gefecht: Läufer als Uhrwerk, Licht an der Front (Art, 07.12., 06:37)

Befund v0.219.1 (Salzküste W13 Zoom 1,4; Eisenkessel Endlos W19 Zoom 0,8; Polarnacht W13 Zoom 0,9): Der Läufer ist der häufigste Gegner – auf der Salzküste 12 in einer Reihe, im Endlos 25+ gleichzeitig. Er ist eine volle rote Scheibe `#d9604c` mit rosa Kern `#f2a08f`. Die Kolonne liest sich wie eine Perlenkette aus Tomaten, nicht wie Uhrwerk-Automaten (Titelbilder, `style.txt`). Sie ist die größte rote Fläche der Karte (gegen U7 „Rot sparen“). Bei Nacht (Kapitel III, Endlos) liegt das Gefecht im Dunkel außerhalb des Netzes: Die Front sieht man nur an den Gegnern, nicht am Schießen.
**Leitsatz: „Rot ist der Rand, nicht die Fläche.“** Werte in `THEME.enemies.runner` und `CONFIG.anim.fx.front`.

**M1 Läufer als Aufzieh-Automat:** gebaut in v0.220.0, Text in `ART_ARCHIV.md`. Prüfung 07.12., 13:37 (Eisenkessel Endlos W25): Die Kolonne liest sich als Reihe roter Ringe mit Messing-Auge, nicht mehr als Kugeln – bestanden.

**M2 Licht an der Front** (nur wo das Abdunkeln ≥ 0,40 ist: Kapitel III und die Nacht-Phasen der „langen Schicht“ J1; nach der Ernte):
- **Mündungslicht:** je Schuss ein Lichtfleck auf dem Boden unter der Mündung, radial `#ffc87a` @ 0,18 → 0, r 0,9 Felder, 90 ms, Mischmodus `lighter`. Ein vorgerendertes Bild (64 px), skaliert – kein Verlauf pro Frame.
- **Treffer-Glut:** am Gegner r 0,4 Felder, `#ffd36b` @ 0,12, 120 ms.
- **Wirkung:** Aus der Übersicht flackert die Front dort, wo gekämpft wird – man sieht, welcher Abschnitt hält.
- **Grenze:** höchstens 12 Lichtflecke gleichzeitig (ältester fällt weg), Aufhellung eines Pixels ≤ +8 L* (2 Flecke übereinander, nicht mehr), unter Zoom 0,6 aus, Einstellung „Wetter Aus“ schaltet M2 mit aus. Zählt im Unruhe-Budget (A, Regel 4) wie Rauch, fällt bei vollem Budget aber vor dem Rauch weg.

**Prüfung M:** Salzküste W13 Zoom 1 und Eisenkessel Endlos W18 Zoom 0,8: Ein Tester sagt zur Kolonne „Aufzieh-Figuren“, nicht „Kugeln“. Pixel: Anteil `#d9604c` im Läufer ≤ 55 %. Polarnacht W12 Zoom 0,9, Standbild nach 4 s: Jeder Front-Abschnitt mit Gefecht hat ≥ 1 Lichtfleck. `perf-sl.mjs`: p95 Eisenkessel W18 steigt um höchstens 1 ms.
**Reihenfolge für den Lead:** M1 (in der Ernte möglich: nur Zeichnung, kein System) → M2 nach der Ernte.

### N. Masse: Auf Abstand spricht nur, was du jetzt tun musst (Art, 07.12., 13:37)

Befund v0.222.6 (Eisenkessel Endlos W25, Bot `BOTH_E`, 33 Gebäude, Start-Ansicht ≈ 22 px je Feld): Die Basis ist ein Feld aus gelben Zickzacks. 12 Türme tragen Rang III, jeder Stapel aus 3 Winkeln ist ≈ 10 × 26 px groß – so groß wie der Turm. Ursache: D4 verlangt „mindestens 10 px“, darum wachsen die Winkel beim Herauszoomen relativ zum Turm auf das 3-Fache; und `CONFIG.veterans.minZoom` ist 0,5 statt 0,7 aus D4. Dazu 4 Warndreiecke „Munition leer“, je so groß wie ein Turm, 33 Munitionsbalken (auch volle) und eine rote Tönung der Straße um das HQ (Straße `#4a3a2a` → ≈ `#824647`). Messung im Rechteck der Basis (205 × 230 px): Gold-Anteil 5,3 %. Man findet den einen leeren Turm nicht, weil alle Türme gleich laut sind.
**Leitsatz: „Auf Abstand spricht nur, was du jetzt tun musst.“** Gilt auf allen Karten, nicht nur im Endlos (Kapitel II startet bei Zoom ≈ 0,6). Werte in `CONFIG.lod` (neu): `near: 38, far: 26` (Bildschirm-px je Feld, p = 48 × Zoom).

| Stufe | p (Zoom) | Rang (D4) | Munition | Warnung | Verbund-Klammer (D5) |
|---|---|---|---|---|---|
| Nah | ≥ 38 (≥ 0,8) | wie heute, 1–3 Winkel | Balken an jedem Turm | Dreieck wie heute | wie heute |
| Mittel | 26–38 | **1 Winkel** je Veteran (Rang III: Hellmessing `#ffd36b`, sonst `#d4a24c`) | Balken nur unter 50 % | Dreieck ≤ 0,45 Felder | @ 0,35 |
| Fern | < 26 (< 0,55) | keiner (Rang steht im Panel) | kein Balken | **Punkt** (N2) | keine |

**N1 Rang skaliert mit dem Turm** (ersetzt in D4 „mindestens 10 px“ und „unter Zoom 0,7 keine Winkel“): Winkelmaße nur in Feldern (0,16 × 0,06, Abstand 0,05), keine Mindestgröße in px. Die Stufe allein entscheidet, ob Winkel erscheinen. `CONFIG.veterans.minZoom` entfällt zugunsten von `CONFIG.lod`.
**N2 Warnung nach Dringlichkeit:** Auf „Fern“ wird „Munition leer“ ein Punkt Ø 0,26 Felder (mindestens 6 px) `#e5604f`, Kontur 1 px `THEME.outline`, an der Stelle des Dreiecks (oben rechts am Turm). „Munition knapp“ (`THEME.warn`) zeigt sich auf „Fern“ gar nicht. Auf „Mittel“ und „Fern“ gilt je Gruppe (Türme ≤ 3 Felder voneinander) höchstens **ein** Dreieck: am Turm, der am längsten leer steht; die anderen bekommen den Punkt. So zeigt die Übersicht genau eine rote Stelle je Problem.
**N3 Ruhe am HQ:** Das HQ ist auf „Fern“ das hellste Ding der Basis (Messing-Rahmen und Fahne wie heute). Rote Tönung zeichnet nie flächig auf Straße oder Gebäude in 4 Feldern um das HQ: Gefahr auf der Straße ist eine **Randlinie** – 2 px `#e5604f` @ 0,6 an beiden Straßenkanten – wie in M „Rot ist der Rand, nicht die Fläche“. Quelle der heutigen Tönung zuerst finden (Bruch-Markierung `drawBreach` oder ein Straßen-Effekt) und nur diese umstellen.
- **Grenze:** Keine neuen Formen, keine Teilchen, keine Bilder. Wechsel zwischen den Stufen ohne Überblendung (beim Zoomen sieht man den Sprung nicht, weil die Winkel dann klein sind).

**Prüfung N:** Eisenkessel Endlos W25 Start-Ansicht (Skript wie `tests/shot-shift.mjs`, Bot `BOTH_E`): Gold-Anteil im Basis-Rechteck ≤ 3 % (heute 5,3 %, gemessen mit R > 180, G > 130, B < 110). Ein Tester zeigt in < 2 s auf den leeren Turm. Zoom 1,4 auf dieselbe Basis: unverändert gegen heute (Nah-Stufe). `perf-sl.mjs`: p95 Eisenkessel W18 sinkt oder bleibt gleich.
**Reihenfolge für den Lead:** N1 → N2 → N3. Eine Zeichnungs-Regel, kein System – passt in die Ernte.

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
- Rohstofffelder: Gelände nach B5 (Archiv) – weiche Kante, Blätterdach, Geröll, Kohle-Brocken. Die alten Zeichen-Muster gelten nicht mehr.
- Boden: ruhig wie bei Mini Metro, nur sehr schwache Flecken. Keine Grasstriche, keine Steine. Netz, Gebäude und Güter sind die hellsten Elemente.
- Fluss und Brücke (Rostfluss): Ufer und Strömung nach B6. Die Brücke ist heller als der Boden (Holzdeck mit Fugen, Messing-Geländer zur Wasserseite), denn sie gehört zum Nachschub-Puzzle.
- Status-Zeichen am Gebäude (SL-028): ein runder Chip oben rechts, mindestens 22 px auf dem Bildschirm, ein Icon. Bernstein mit Gut-Icon = wartet auf dieses Gut (sanfter Schein, kein Blinken). Dunkel mit Messingrand, Gut-Icon und Balken = Lager voll. Rot mit X = nicht im Netz (beim Turm oben links). Grau mit Pause = pausiert.
- Munition am Turm: Balken mindestens 32×5 px auf dem Bildschirm (heller Grund, dunkle Kontur), Warnschild mindestens 18 px, ein leerer Turm pulsiert dezent rot (1 s).
- Gegner: Steampunk-Automaten als einfache Silhouetten (Läufer = Kreis mit Beinchen-Andeutung, Panzerkäfer = Halbkreis mit Panzerlinien,
  Flieger = Propeller-Raute). Lebensbalken nur, wenn beschädigt.

## Bewegung (dezent)

- Bauen: Gebäude „wächst“ in 250 ms aus dem Boden (Skalierung 0.85 → 1, ease-out), kleine Dampfwolke.
- Produktion: langsam drehendes Zahnrad/Sägeblatt, Dampfwölkchen alle paar Sekunden.
- Güter: runde Marke mit dem Icon des Guts (Rand in der Güterfarbe), gleitende Bewegung, kurzer Schweif. Jedes Gut hat ein eigenes Icon (`src/icons.js`), auch in den Panels.
- Nachschub kommt an: Ein Turm, der mindestens 2 s nicht schießen konnte, zeigt beim ersten Schuss-bereit einen Ring in Patinagrün `#7fbf9a` und das Wort „bereit“ (0,9 s, wächst und blendet aus).
- Treffer und Tod: siehe Art Bible 2.0 F (Funken, Zahnrad beim Tod). Kein Screen-Shake.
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
