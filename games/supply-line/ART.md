# Supply Line – Gestaltung (Art Direction)

**Leitbild (ab 2026-12-03): „Lebendiges Netz – eine Modellbahn in Messing. Das Netz bringt das Licht.“** Details und Regeln für die Karte: „Art Bible 2.0“ (direkt unten).
Altes Leitbild „Industrie-Blaupause bei Nacht“ bleibt die Grundlage für HUD und Panels (Abschnitte ab „Palette“). Auf der Karte gilt bei Widerspruch die Art Bible 2.0.

## Art Bible 2.0 – „Lebendiges Netz“ (Art-Director, ab 2026-12-03)

Stand 15.12., 13:37: **Hier stehen nur die gültigen Regeln (A, B) und die offenen Kapitel (L, M2, Q, Z, AF-Rest, AG).** Die gebauten Kapitel stehen in `ART_ARCHIV.md` (Liste unten; Ziel ≤ 300 Zeilen, CSO 06.12.).
**Wetter und Biome „raus“ (Gesellschafter 07.12.) – Auslegung Art:** Raus ist das Wetter (`weatherview.js`, Schalter „Wetter“, B „Wetter“) und jede Biom-*Regel*. Die Biom-*Farben* (B-Tabelle ohne Zeile „Wetter“) bleiben als Kartenfarben: kein System, kein Schalter, aber sie tragen „Jede Karte ein eigenes Gesicht“ (SL 1.1, Punkt 7). Fällt „Wetter Aus“ weg, gilt in M2 nur noch die Zoom-Grenze.
Nächster Lauf (19:37): Prüfe AG am Bild, sobald gebaut (`shot-day.mjs glet de 8 gletscher`, Gegenprobe `eisg de 10 eisgang`); sonst M2 am Bild (Polarnacht W12, `tests/shot-front.mjs`: flackert die Front aus der Übersicht?) und Kapitel II Küste: Liest sich Messingküste neben Salzküste als eigene Karte?
**Empfehlung Art zur Optik-Wahl (09.12., 07:37): Tag.** Gleicher Bau, Kohlental W9: Bei Tag liest man Wald, Pfad, Szenerie, Türme und Gegner sofort; bei Nacht sind rund zwei Drittel der Platte schwarz, die Szenerie (P3) und der Wald außerhalb des Netzes verschwinden. Bergpass W10 bei Nacht: Schiefer, Höhenlinien und Hang dunkel auf dunkel – genau Mauritz' „noch sehr hässlich“. Das Leitbild bleibt: Bei Tag bringt das Netz die Farbe (Q), Licht bleibt für Kapitel III und das Endlos (M2).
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

**Wetter (Kurzform):** raus (Gesellschafter 07.12., v0.270.0); Text in `ART_ARCHIV.md` (G).
### Gebaute Kapitel (Text in `ART_ARCHIV.md`)
B2 Küste und Gebirge · B3 Winterfront, Eis, Luftkampf · B4 Kohlerevier im Abendlicht · B5 Felder als Gelände, Modellplatte · B6 Wasser, Eis, Gletscher · C Wege, Träger, Fabriken · D Türme, Veteranen, Verbund · E1–E3 Gegner-Silhouetten, Boss-Auftritt · F Effekte und Treffer · H1–H4 Kapitel, Feldzug-Karte, Hauptmenü, Ende-Bühne, Tutorial · I Gebäude je Rolle und Kette · J Endlos und Meisterstück · K Werk-Vorrang und Frost (v0.221.0) · M1 Läufer als Aufzieh-Automat (v0.220.0) · N Detailstufen auf Abstand (v0.224.0) · O Erste Minute: Das Licht geht an (v0.231.0) · R Die Welle ist gehalten (v0.267.0–v0.270.0) · S Die Weiche zeigt sich am Stück (v0.276.0) · P Bauen hat Wirkung (v0.246.0–v0.247.0, Prüfung P offen) · T Panzer spricht (v0.284.0, Prüfung T offen) · V Flieger als Segler (v0.292.0) · U1, U2, U4 Gebirge mit Relief (v0.293.0) · W1, W2, W4 Wintertag (v0.293.19–v0.300.0, W-Text und Prüfungen im Archiv) · X Modellhäuser und Flak-Sperre bei Tag (v0.302.0–v0.303.0) · Y Tag auf allen Karten (v0.316.0–v0.321.0) · AA Das Netz bei Tag: Pfad, Damm, Gleis (v0.324.0, AA3 bleibt Regel) · AB Wasser bei Tag (v0.328.0–v0.329.0) · AC Kohlerevier bei Tag: Äcker, Hecken, Halde (v0.340.0) · AD Die Mitte bei Tag: Holzdeck, Gusseisen, Halde mit Höhe (v0.342.0–v0.343.0) · W3 Schnee-Hauch (v0.344.0) · AE Küste bei Tag: Schotter, Weiden, Festung (v0.348.0, Prüfung 15.12. bestanden mit Rest) · AF Gebirge bei Tag (v0.353.0–v0.354.0, Text bleibt hier bis der Rest gebaut ist) · Audio und alter Tutorial-Ablauf.
Ein gebautes Kapitel gilt weiter. Ändert ein neues Kapitel hier eine Regel von dort, steht das im neuen Kapitel („ersetzt B2 …“).

### P3.W Jede Winterkarte ihr Bild (SL-Lead, 15.12., v0.351.0; QA-Spaß 13.12.: „Eisgang, Gletscher, Nordlager und Frostsee sehen bei Tag sehr ähnlich aus“)
Die Szenerie-Gruppen (P3) erzählen auf drei Winterkarten die Regel der Karte. Farben aus der Kapitel-Palette (`THEME.scenery.III` / `winterDay`), gleiche Umrisslinie, gleicher Schatten. Liste je Karte: `CONFIG.scenery.kinds[<Karte>]`.
- **Frostsee (Fischer):** Hütte + Trockengestell (2 Pfosten, Querstange, 4 Fische in Dachfarbe) + Schlitten (2 Kufen vorn gebogen, Ladung als Kasten).
- **Gletscher (Weg über das Eis):** Hütte + Steinmann (3 Steine, unten am größten, Schneehügel). Die Markierstangen (Pfosten 0,66 Felder, Wimpel `flag` – Tag `#b4533c`, Nacht `#7a3a2c`) stehen seit v0.352.0 nur noch auf dem sicheren Weg über das Eis: 6 Stangen von der Zunge bis zur Erzader am Nordrand (Karte `trail`, über dem Gletscher gezeichnet; ein Gebäude auf der Stange blendet sie aus). QA-Spaß 15.12.: „Die Szenerie zeigt den Weg.“
- **Nordlager (das Lager):** Zelt statt Hütte (Dreieck mit Abspannleinen, Schnee am First); die dunkle Tür ist das Fenster und leuchtet im Netzlicht. Dazu Holzstapel und Schneezaun.
- Eisgang (Fluss, Eisbruch) und Polarnacht (Nacht) behalten das Kapitelbild.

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
**M2 gebaut in v0.356.0** (`src/frontlight.js`, Test `front-light.test.js`, Bild `tests/shot-front.mjs`). Abweichungen: (1) Gilt, wo die Dämmerfarbe dunkel ist und das Abdunkeln ≥ 0,30 (heute nur Polarnacht, auch in den Endlos-Nächten dort); die Tag-Platten haben eine helle Dämmerung und bekommen kein Licht. (2) Deckkraft 0,038 (Mündung) und 0,03 (Treffer) statt 0,18 und 0,12: Nur so hält die Grenze „≤ +8 L* bei 2 Flecken“ auf dem dunklen Winterboden (eine Mündung +4 L*). „Wetter Aus“ gibt es nicht mehr.

### Q. Die Platte bei Tag: Das Netz bringt die Farbe (Art, 08.12., 13:37) – legt die Palette „Tag“ fest (ersetzt die vorläufigen Werte aus v0.248.0)
Befund v0.248.0 Kohlental W3 (1180 × 820, Bot `SOLID`, Tag gegen Nacht): Tag ist auf einen Blick besser – Wald, Pfad, Gebäude und Szenerie trennt man sofort, Gegner auf dem Erdweg klar (QA 7/10). **Drei Fehler:** (1) Das Netzlicht wird bei Tag ein senfgelber Fleck: Boden am HQ `#b2b274` statt `#a9b57c` – das liest sich wie ein Fleck auf der Platte, nicht wie Licht. (2) Das Abdunkeln außen (`#3a4656` @ 0,14) macht die Wiese trüb (`#96a274`): Bei Tag wirkt Dunkel nicht wie Dämmerung, sondern wie Schmutz. (3) Graue Halden-Scheiben `#706d61` stehen allein auf der Wiese und lesen sich als Vorkommen (QA). Dazu Bergpass (v0.252.0, Nacht): Schiefer, Höhenlinien und Hang sind dunkel auf dunkel; die Höhenlinien stehen als einzelne Kringel verstreut, der Hang ist ein Band aus Pfeilen. Genau hier fehlt das Leitbild „Kapitel II = kühler Tag, klare Sicht“.
**Schärfung des Leitbilds (bei Tag):** „Eine Modellbahn-Anlage im Tageslicht. **Das Netz bringt die Farbe.**“ Wo dein Netz reicht, ist das Land satt und klar; außerhalb liegt ein heller, kühler Dunst. Gründe: Licht wirkt nur im Dunkeln – bei Tag trägt Farbe dieselbe Aussage („hell und warm = versorgt“). Der Dunst hellt auf statt abzudunkeln, also wird die Platte nie schmutzig. Netz-Gegner behalten ihre Wirkung: Wo der Saboteur kappt, kommt der Dunst zurück.

**Q1 Netz, Dunst und Lampe bei Tag** (alle Tag-Biome; Werte in `THEME.biomes.<b>Day.light`):
- **Kein Schein-Kreis bei Tag** (`glowA` 0). Innen bleibt der Boden genau die Biom-Farbe aus Q3.
- **Dunst außerhalb:** Biom-Dunstfarbe (Q3) @ 0,30, Mischmodus normal (`source-over`), Rand weich über 0,75 Felder wie B „Netzlicht“. Pfad und Tore außerhalb nur @ 0,15 (man sieht Gegner kommen). Neues Depot: Der Dunst weicht in 0,6 s (ease-out) – „das Netz bringt die Farbe“.
- **Lampen-Pfütze** nur am HQ (r 1,2 Felder) und an Depots (r 0,6): `#ffe2a8` @ 0,10, Mischmodus `soft-light`, Pfad ausgespart. Szenerie-Fenster im Netz: `#ffd36b` @ 0,9 (sie bleiben das Zeichen „versorgt“), außerhalb `#4a4232`.
- **Grenze:** Dunst ≤ 0,35 (darüber wirkt die Platte neblig und Gegner außen verblassen); Kontrast Boden innen : außen 1,10–1,20 : 1 (gemessen: I 1,15). Lampen-Pfütze ≤ 0,12, sonst kommt der Senf-Fleck zurück. Nie abdunkeln bei Tag.

**Q2 Kontrast-Leiter bei Tag** (ersetzt A2 auf Tag-Karten; Messung: Kontrast-Verhältnis WCAG am Screenshot, Zoom 1):
| Paar | Ziel |
|---|---|
| Boden : Pfad | ≥ 3,5 : 1 (I 4,5 · II 4,8 · III 6,1) |
| Läufer `#d9604c` : Pfad | ≥ 2,5 : 1, dazu Kontur 1 px `#2a1d14` |
| Gebäude- und Turmkörper : Boden | ≥ 4 : 1 (Sockel `#3a4049`: I 4,8 · II 5,3 · III 6,4) |
| Szenerie-Körper : Boden | 1,8–2,4 : 1 (immer schwächer als jedes Gebäude) |
| Wald, Wasser, Eis : Boden | ≥ 1,8 : 1, Eis über seinen Rand |
| Flieger über der Wiese | Kontur 1,5 px `#2a2f2c` + Bodenschatten 0,25 Felder nach unten rechts @ 0,30 (heute 1,1 : 1) |
- Schlagschatten bei Tag: Biom-Schattenfarbe (Q3), Versatz (+0,08 | +0,10) Felder, weich 4 px – bei Tag tragen Schatten die Tiefe, nicht Kantenlicht (Kantenlicht A2 bei Tag aus).
- **Halden bei Tag: weg** (`feature.limit` 0). Die Szenerie (P3) füllt die Fläche; eine graue Scheibe ohne Symbol hält jeder für ein Vorkommen.
- **Boden-Flecken** höchstens ±2 % Helligkeit, Größe 0,3–0,6 Felder (heute bis 0,9 – große Ovale lesen sich als Tarnmuster, B3.1).
- Rauch bei Tag `#6a6660` @ 0,45 (dunkel auf hell), Funken bei Tag `#e07a2c` (Gold verschwindet auf der Wiese), M2 Mündungslicht bei Tag aus.

**Q3 Palette je Kapitel bei Tag** (je Biom eine Zeile `coalDay`, `coastDay`, `mountainDay`, `winterDay`; Küste und Gebirge teilen Spalte II, nur `mountainDay` hat Höhenlinien; HUD, Messing, Kupfer, Güter und Gegner bleiben gleich):
| Rolle | I Kohlerevier – später Nachmittag | II Küste und Gebirge – klarer Morgen | III Winterfront – Wintertag, tiefe Sonne |
|---|---|---|---|
| Boden (im Netz) | Wiese `#a9b57c` | Salbei-Fels `#b4bba6` | Schnee `#c3ccd6` |
| Dunst außen (Q1) | `#d8dccb` | `#dde3e6` | `#e6ecf2` |
| Pfad / Rand / Pfeile | Erde `#54402b` / `#6e5638` / `#f1ede4` @ 0,20 | Schotter `#4c453c` / `#6b6255` / wie I | gefrorener Lehm `#4a413b` / Schneerand `#f1f4f6` @ 0,6 / wie I |
| Wald (Fläche / Krone) | `#7f9a58` / `#6a8a4a` | Kiefer `#6f8a72` / `#5f7a64` | `#6f8580` / `#4d6660` mit Kappe `#f1f4f6` @ 0,8 |
| Wasser | `#5f9cb2`, Welle `#ffffff` @ 0,4 | Meer `#3f7a92`, Gischt `#f4f1e8` @ 0,5 | Eis `#a9c3d6`, Rand `#5d7487` 2 px, Risse `#5d7487` @ 0,5 |
| Erz / Kohle | `#b3a184` / `#6c6a66` | Erz `#a7a294`, Salz `#e4e1d6` mit Rand `#8a8578` | wie II |
| Szenerie-Körper / Dach | `#85735a` / `#6a5a48` | `#8a8072` / `#5e6a70` | `#948c80` / Schnee `#f1f4f6` |
| Raster | `#2c3320` @ 0,06 | `#27302c` @ 0,06 | `#2f3a48` @ 0,05 |
| Schlagschatten | `rgba(40,48,20,0.30)` | `rgba(30,40,45,0.28)` | `rgba(40,55,90,0.28)` (blau auf Schnee) |
| Biom-Merkmal | – (Halden weg) | **Höhenlinien** `#4a5a52` @ 0,22, 1 px, nur geschlossene Linien um eine Kuppe (3–4 Ringe, Abstand 0,35 Felder), höchstens 3 Kuppen je Karte – keine einzelnen Kringel | Schneewehen `#ffffff` @ 0,35, 2 px Bögen |
- **Hang (Bergpass, `slope`):** statt Pfeil-Band **Bergstriche** wie auf alten Karten: kurze Striche quer zum Hang, 0,35 Felder lang, 1,5 px, `#5e6a62` @ 0,45, alle 0,25 Felder, an der Oberkante dicht und zur Unterkante hin halb so lang. Die Oberkante bekommt eine Linie 2 px `#4a5a52` @ 0,5. Wirkung: Man sieht „hier geht es bergab, Träger langsamer“ ohne Text. Bei Nacht dieselben Striche in `#e8efe9` @ 0,18.
- **Grenze Q3:** Eine Karte zeigt höchstens 6 Bodenfarben (Boden, Pfad, Wald, Wasser, ein Vorkommen, Szenerie). Bergstriche ≤ 25 % der Hang-Fläche (darüber wird der Hang ein graues Band).

**Prüfung Q:** `node tests/shot-day.mjs` je Biom (Kohlental, Salzküste, Bergpass, Frostsee; W3, gleicher Bau): Pixel-Test erweitert `day-plate.test.js` um alle Zeilen der Tabelle Q2. Bild: kein Fleck um das HQ (Boden 1 Feld neben dem HQ ≤ 3 % heller als Q3-Boden), außen heller als innen, keine graue Scheibe ohne Symbol. Ein Tester zeigt ohne Text auf „hier reicht mein Netz“ und „hier geht es bergab“.
**Reihenfolge für den Lead:** Q1 + Q2 auf Kohlental (nur Werte in `theme.js`, kein System – vor dem Abendbericht, damit Mauritz die bessere Probe sieht) → bei „Tag“: Q3 je Biom, Kapitel I zuerst → Bergstriche. Bei „heute“: nur die Bergstriche (Nacht-Werte) und die Flieger-Kontur.


### Z. Schilder auf der Platte: ein Platz, eine Sprache (Art, 13.12., 07:37)
**Befund:** Seit v0.311 kommen jede Woche neue Text-Schilder auf die Karte (Brand-Schild, „14 s leer“, „Geätzt: +40 %“, „+ Depot“, Kettenplan-Nummern, Tor-Schilder, Warnkarten). Vorposten W20 (v0.315.0): Das Brand-Schild „🔥 5 zugleich · Armbrust war 54 % leer – erst Bolzen“ liegt 9 s quer über HQ, Werkstatt und 2 Türmen; QA (13.12.) fand „44 s leer“ und „95 s leer“ 8 px hoch und übereinander. Jedes Schild für sich ist gut, zusammen verdecken sie das Netz – die Mini-Metro-Lesbarkeit kippt.
**Leitsatz: Die Platte zeigt, das Schild zeigt hin.** Ein Schild steht neben seinem Ding, nie darauf; es spricht in einer Form für alle Arten.
**Z1 Eine Form für alle Text-Schilder** (Bildschirm-Raum, Ebene 12): Pille, Füllung `#1a1f1c` @ 0,9, Rand 1,5 px in der Farbe der Bedeutung, Text `#f1ede4` 13 px fett, Innenabstand 8 × 4 px, Radius = halbe Höhe. Bedeutung → Rand: ♥-Verlust und Tor `#e5604f` · Rat und Mangel (leer, Brand, Kette) `#f08a3c` · gut (gehalten, Lohn) `#7fbf9a` · Info `#d4a24c`. Ein Zeichen vorn (🔥, ♥, ⚠, ✓), dann höchstens 7 Wörter. Gleich bei Tag und Nacht.
**Z2 Platz:** Das Schild steht **außen** am Ding: Mitte 1,2 Felder vom Ding-Mittelpunkt, auf der Seite weg vom HQ (Richtung HQ → Ding verlängert). Eine Linie 1 px in der Rand-Farbe @ 0,6 führt vom Schild zum Ding-Rand. **Nie über HQ, Turm, Werk oder Tor**: Überlappt das Schild deren Kasten, rückt es in 0,5-Feld-Schritten weiter nach außen (höchstens 3 Schritte), sonst an den nächsten freien Rand der Ansicht mit Pfeil zum Ding.
**Z3 Zoom:** Text 13 px bleibt bei jedem Zoom gleich groß (nie unter 12 px, QA „8 px“). Unter Zoom 0,7 wird ein Text-Schild zum runden Chip Ø 28 px mit nur dem Zeichen; Tipp auf den Chip zeigt den Text 3 s.
**Z4 Budget und Rang:** Höchstens **3 Text-Schilder** zugleich auf dem Bildschirm (Feld-Schilder und Kettenplan-Nummern zählen nicht). Rang: ♥/Tor > Mangel (leer, ⚠) > Rat (Brand) > gut. Kommt ein viertes, wird das rangniedrigste ein Chip (Z3). Zwei Schilder überlappen nie: das jüngere rückt nach Z2 weiter.
**Z5 Bewegung** (Skill `game-feel`): Erscheinen 180 ms, `opacity` 0 → 1 und `scale` 0,92 → 1, ease-out; Gehen 600 ms `opacity` → 0 (`fireTag.fade` bleibt). Ein Finger auf der Karte (Pan, Bau-Geist) blendet alle Rat-Schilder auf @ 0,25 – bis der Finger loslässt. Kein Pulsieren an Text-Schildern (Pulsieren gehört den leeren Türmen, `drymarks.js`).
**Grenze Z:** Text-Schilder decken zusammen ≤ 6 % der Karten-Fläche im Bild. Ein Schild länger als 9 s ohne Tipp ist ein Fehler (Ausnahme Tor-Schilder).
**Prüfung Z:** `node tests/shot-fire.mjs` (Vorposten W19): Das Brand-Schild liegt neben dem Flammenwerfer, HQ-Zeichen und alle Türme sind frei. Vorposten W16 nach „Zeigen ›“, Zoom weit: Leer-Schilder als Chips, keine zwei übereinander. Ein Tester zeigt zu jedem Schild ohne Zögern das Ding.

### AF. Gebirge bei Tag: eine Stufe im Land, Fels auf den Kuppen, Latschen dazwischen (Art, 15.12., 07:37) – nur `mountainDay` (AF1 + AF4 Bergpass; AF2 + AF3 auch Ausgeschöpft, dort trägt der Tagebau den Rest); ersetzt bei Tag die Keile aus U2 und die Bergstriche aus Q3; die Nacht-Werte (U2) bleiben
**Befund (Bergpass W10 bei Tag, Bot `FOOT_P`, v0.352.2, 1180 × 820, Start-Zoom und kleinster Zoom):** Der „Bergpass“ zeigt keinen Berg. (1) Die Platte ist eine Fläche `#b4bba6` ohne Flecken, ≈ 65 % des Lands sind leer. (2) Der Hang (Spalten 15–18, Zeilen 0–15, fällt nach Westen) ist ein Band aus grauen Keilen in 3 Reihen: Er liest sich als Reißverschluss oder Sägeblatt. Das regelmäßige Muster ist das unruhigste Teil der Karte, obwohl dort nichts geschieht. (3) Die 3 Kuppen sind blasse Ringe, nur bei genauem Hinsehen zu finden. (4) Das Massiv oben links ist dunkelgrau (L* ≈ 35) und klebt allein auf der hellen Platte wie ein Aufkleber – dunkler als jedes Gebäude (bricht A, Regel 1).
**Leitsatz: „Der Pass ist eine Stufe im Land: oben die Kante aus Fels, darunter Geröll, im Tal Latschen. Man sieht die Kante, kein Muster.“** Alles ist Gelände-Cache (`terrainview.js`, `slopeview.js`, `biomeview.js`), 0 Kosten pro Frame, keine Bewegung, kein Spielstand-Wechsel. Lage aller Teile per `tileHash`, nie im Raster.

**AF1 Der Hang als Felskante mit Geröll** (Bergpass; Werte in `THEME.slopeArtDay`; die Keile fallen bei Tag weg):
- **Hangfläche** `#a9b19b` (Boden −4 L*), Rand weich über 0,3 Felder; Pfad-Felder bleiben ausgespart.
- **Felskante** an der Oberkante (Seite gegen `slopeFall`, Bergpass: Ostrand der Spalte 18): eine Kette aus Felsblöcken, 1 Block je 0,4 Felder entlang der Kante, je 0,30–0,45 Felder lang und 0,22–0,30 Felder tief, unregelmäßiges Fünfeck. Fläche `#8a928a` (kühl, ohne Ocker – Ocker heißt Erz), Lichtkante oben links 1 px `#d2d6c8`, Schlagschatten Q3 (+0,08 | +0,10). Die Blöcke ragen 0,1 Felder über die Kante auf die Hochfläche.
- **Geröll-Fächer:** in den obersten 1,5 Feldern talwärts Steine Ø 2–5 px `#7e7a6e` @ 0,7; oben 6 je Feld, unten 1 je Feld, talwärts kleiner.
- **Rinnen:** je 1,2 Felder entlang der Kante eine leicht gebogene Linie 1 px `#5e6a62` @ 0,30, 0,6–1,0 Felder lang, talwärts. Mehr Striche gibt es nicht.
- **Grenze AF1:** kein sichtbares Raster (keine zwei Teile im gleichen Abstand über mehr als 3 Felder); Hangfläche im Mittel Boden −3 bis −6 L*; Felskante L* 55–62 (dunkler als der Boden, heller als der Pfad L* 30); Steine decken ≤ 15 % der Hangfläche; ein Läufer auf dem Hang hat ≥ 2,5 : 1 Kontrast zu jedem Stein.
**AF2 Kuppen mit Felskopf** (U1-Kuppen auf `mountainDay`): Ringe bleiben. `feature.light` 0,12 → 0,16 und `feature.shade` 0,10 → 0,18 (die Kuppe bekommt Rundung, heute unsichtbar). In der Mitte ein Felskopf aus 3–4 Blöcken wie AF1, zusammen Ø ≤ 0,8 Felder (größer liest sich als Vorkommen). Am unteren rechten Ring 2–3 Latschen (AF3).
**AF3 Latschen-Gruppen und Findlinge** (freie Flächen wie AE2: ≥ 0,5 Felder zum Pfad, nicht auf Rohstoff, ≥ 1,5 Felder zu jedem Wald-Feld, außerhalb 3 Feldern um das HQ; ein Gebäude blendet sie aus):
- **Latsche** (Bergkiefer, Draufsicht): Krone Ø 0,26–0,38 Felder `#5f7a64`, Lichtfleck oben links (40 % Ø) `#7f9a82`, Schlagschatten Q3. Eine Gruppe hat 4–9 Kronen, eng (Abstand 0,2–0,35 Felder), organischer Umriss, **ohne Bodenfläche und ohne Schild** (der Wald-Rohstoff hat beides und Kronen ≥ 0,45).
- Höchstens 7 Gruppen je Karte, ≥ 3 Felder voneinander, bevorzugt 1–4 Felder vor dem Fuß des Hangs und an den Kuppen; zusammen ≤ 10 % der freien Fläche.
- **Findling** Ø 0,3–0,5 Felder, Farben wie AF1, einzeln oder zu zweit, höchstens 8 je Karte.
**AF4 Das Massiv bei Tag** (Bergpass `peak`, U3): Flanke im Licht `#c9cdbf`, Mitte `#9aa194`, Schattenflanke `#6e776f`, Schnee `#f1f4f6`. Am Fuß ein Geröll-Fächer (1 Feld, Werte AF1) und davor 1 Latschen-Gruppe – so steht das Massiv im Land. **Grenze:** dunkelste Flanke L* ≥ 45.
**Grenze AF:** höchstens 6 Bodenfarben (Q3; Fels, Geröll und Latschen zählen als Szenerie); Szenerie : Boden 1,8–2,4 : 1 (Q2); nichts Neues ist heller als der Boden außer Lichtkanten und Schnee.
**Prüfung AF:** `node tests/shot-day.mjs berg de 10 bergpass` und `… ausg de 10 ausgeschoepft`: (1) Pixel-Test in `day-plate.test.js`: Hang Boden −3 … −6 L*, Felskante L* 55–62, Massiv L* ≥ 45. (2) Kein Keil, keine Reihe. (3) Ein Tester zeigt bei kleinstem Zoom ohne Text auf „hier geht es bergab“ und nennt die Karte „Berg“ oder „Pass“; auf „Wo ist Holz?“ zeigt er nur auf Wald-Felder.
**Reihenfolge für den Lead:** AF1 (größter Gewinn, ersetzt das unruhigste Teil) → AF4 (nur Werte und ein Fächer) → AF2 (Werte und Felskopf) → AF3. Keine Bilder.
**AF gebaut in v0.353.0–v0.354.0. Prüfung 15.12., 13:37 (Bergpass W10, Bot `FOOT_P`): bestanden mit Rest.** Kein Keil mehr, das Massiv steht hell im Land (Schnee, Fächer, Latschen), Latschen ohne Bodenfläche lesen sich nicht als Holz. Hangfläche −3 L* (Grenze erfüllt). **Rest:** Die Felskante misst L* 65 (Ziel 55–62) und steht als eine gerade Spalte gleich großer Blöcke – auf Start-Zoom liest sie sich als Zaun, nicht als Stufe. Fix in `POLISH.md` (Werte, kein System).

### AG. Schnee bei Tag: ein Zeichen, eine Bedeutung – der Netzrand ist eine Schneekante, die Stange gehört dem Weg (Art, 15.12., 13:37) – nur `winterDay` (Frostsee, Eisgang, Gletscher, Nordlager); ersetzt `light.stakes` (QA-Spaß 12.12.); die Nacht bleibt
**Befund (v0.356.1, 1180 × 820, Tag; Gletscher W8 Bot `CORNER_G`, Eisgang W10 Bot `BRIDGE_E`):** (1) Gletscher: Rund 30 Netzrand-Stangen (`light.stakes`, alle 1,5 Felder, Körper `#3a4049`, Messing-Spitze) stehen auf demselben Eis wie die Markierstangen mit rotem Wimpel (P3.W). Seit v0.355.0 ist die Wimpel-Stange ein **Knopf** („tippe auf eine Stange“). Nur der kleine Wimpel unterscheidet Knopf und Deko – das Auge findet den Knopf nicht (QA 15.12.: „Ich fand den Weg nur, weil ich die Stange vom Start kannte“). (2) Eisgang: ≈ 45 Stangen, die dunkelsten kleinen Teile auf dem Schnee, gleichmäßig über das Bild gestreut. Sie lesen sich als Nägel oder Stoppeln und sind das unruhigste Teil der Platte, obwohl dort nichts geschieht. Die Grenze selbst sieht man trotzdem schlecht: Punkte ergeben keine Linie.
**Leitsatz: „Eine Stange heißt: hier geht ein Weg. Der Netzrand ist eine Kante im Schnee, kein Zaun.“** Wie eine frisch gespurte Piste: Der versorgte Schnee liegt eine Stufe höher und sauberer.
**AG1 Netzrand als Schneekante** (Ebene 3, im Dunst-Cache von `netlight.js`, 0 Kosten pro Frame; Werte in `THEME.biomes.winterDay.light.rim`; `stakes` fällt weg):
- Linie entlang der Netzgrenze (dieselbe Grenze wie `edgePoints`, Abstand der Punkte ≤ 0,25 Felder, als ein geschlossener Pfad je Netz-Insel).
- **Lichtsaum innen:** 2 px `#ffffff` @ 0,55, 1 px nach innen versetzt.
- **Schattensaum außen:** Band 0,15 Felder, `rgba(40,55,90,0.16)` (Q3-Schatten, halbe Deckkraft), nach außen weich auf 0.
- Ausgespart: Pfad-Felder und Tore (wie `pathShare`). Über Eis und Wasser gilt die Kante wie auf Schnee.
- Neues Depot: Die Kante wandert mit dem weichenden Dunst (0,6 s, Q1) – kein eigener Effekt.
- **Grenze AG1:** Kontrast Kante : Boden ≤ 1,3 : 1 (schwächer als jede Szenerie, Q2 1,8); keine Lücke > 0,5 Felder außer am Pfad; keine Punkte, keine Striche quer zur Kante. Wird die Kante bei vielen Depots ein Netz aus Linien (Inseln überlappen), zeichne nur die Außenkontur der Vereinigung.
**AG2 Die Stange gehört dem Weg** (Gletscher `trail`; die einzige senkrechte Form auf Schnee und Eis):
- Wimpel `flag` 0,28 × 0,18 Felder (heute kleiner), Tag `#b4533c`; Schlagschatten der Stange 0,30 Felder lang nach unten rechts (tiefe Sonne, Q3 `rgba(40,55,90,0.28)`); am Fuß ein Schneehügel Ø 0,3 Felder `#f1f4f6` mit Schatten.
- **Freie Stange (Knopf):** Der Wimpel weht alle 6 s einmal: `scaleX` 1 → 0,8 → 1 in 0,8 s, ease-in-out (Skill `game-feel`; Bewegung = „hier tippen“, A Regel 3). Steht ein Depot darauf, ist die Stange weg (wie heute). Höchstens 6 wehende Wimpel; sie zählen im Unruhe-Budget (A, Regel 4) wie Rauch.
- Tipp-Ziel ≥ 44 px im Bildschirm bei jedem Zoom (unter Zoom 1 wächst die Trefferfläche, nicht die Zeichnung).
- Die QA-Idee „Zeile *Erz fehlt* mit *Zeigen ›* zur nächsten freien Stange“ nutzt dasselbe Wehen einmal sofort – kein zweiter Effekt.
**Prüfung AG:** `node tests/shot-day.mjs glet de 8 gletscher` und `… eisg de 10 eisgang`: (1) Ein Tester zeigt auf dem Gletscher in ≤ 3 s auf „hier kann ich tippen“ und trifft eine Wimpel-Stange. (2) Pixel-Test in `day-plate.test.js`: auf Winter-Tagkarten kein Pixel mit L* < 40 außerhalb von Pfad, Gebäude, Turm, Wald, Szenerie und Gegner (keine dunklen Punkte auf dem Schnee). (3) Ein Tester fährt den Netzrand ohne Netz-Ansicht mit dem Finger nach.
**Reihenfolge für den Lead:** AG1 (nur `netlight.js` und Werte; größter Gewinn: Eisgang wird ruhig) → AG2 (Gletscher). Keine Bilder, kein Spielstand-Wechsel.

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

**Probe „Tag“ (v0.248.0):** Die gültigen Tag-Werte stehen in Art Bible Q (08.12., 13:37); die vorläufigen Werte aus v0.248.0 gelten nur noch für Wald, Wasser, Erz und Kohle (in Q3 übernommen).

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
- Tagebau (Ausgeschöpft, v0.262.0): je Stufe ein Band über die ganze Breite, je Stufe tiefer 11 % dunkler (`THEME.terrace`). Unter jedem Pfad-Absatz eine helle Kante (2,5 px, Sand 50 %) und darunter ein schmaler Schatten (0,16 Feld). Die Gegner laufen auf der Kante und nehmen die Rampe zur nächsten Stufe.
- Eisbruch (Eisgang, v0.261.0): Das blasse Eis reißt in den zwei Bauphasen vor dem Tauwetter. Stufe 1 feine lange Risse, Stufe 2 breite Risse in der Farbe des offenen Wassers mit heller Kante (`THEME.winterArt.ice.stages`). Danach offenes Wasser mit Schollen.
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
- Front bricht (v0.78.3): Rot zeigt nur Gegner und die Stelle, an der du handeln musst. Ein Turm ohne Munition hat genau ein rotes Zeichen: das Warnschild. Kein Leer-Ring, kein Reichweiten-Ring. Der rote Pfad-Abschnitt hat höchstens 0,25 Deckkraft.
- Depot und HQ (v0.78.6): Kopf wie beim Turm → Balken „Auslastung“ mit einem Wort (frei, knapp, voll; voll: roter Rat darunter) → beim HQ das Lager → Ausbau-Karte wie ein Turm-Pfad (Stufen-Kreise, Knopf mit Preis-Chip, „Netzradius 3 → 4 Felder“, „Durchsatz 4 → 8 Güter/s“). Fehlt Forschung: „🔒 Depot II · 80 Gold“ auf dem Knopf. Höchste Stufe: Leiste mit den Werten in einer Zeile.
- Bauphase (v0.78.5): Nach einer Welle bleibt die Bilanz zu. Der Chip oben links zeigt ihre Kopfzeile (rot bei Verlust, grün bei Serie) und öffnet die Zahlen auf Antippen. Der Rat für die nächste Welle steht nur in der Wellen-Vorschau.
- Bauphase-Karten (v0.78.8): Höchstens eine Karte zur Zeit. Eine offene Lernkarte klappt die Wellen-Vorschau zu ihrer Zeile (wie ein offenes Panel). Ein neuer Gegner hat keine eigene Tipp-Karte: Eigenschaften und Rat stehen als eine goldene Zeile (13 px) unter seiner Zeile in der Vorschau.
- Wellen-Vorschau (v0.78.9): höchstens 300 px breit. Kopf „Welle N · M Gegner“ → Gegner-Zeilen (Boss als rotes Abzeichen wie „neu“) → Prognose mit Balken (eine Zahl „hergestellt von Bedarf“, Legende „mit Bau“ ohne Zahl) und ein Rat → „In Reichweite“ nur mit Schritt → Knopf „Details“ (gleich wie im Turm-Panel) für Stärke, Gegner-Zuwachs und gute Reichweite. Farben: grün hält, Bernstein unter 5 % leer, Rot ab 5 % oder bei Verlust von ♥.
- Rand-Schilder (v0.78.9): Breite aus dem Text plus 10 px Innenabstand je Seite. Ein Zeichen je Bedeutung: Pfeil = Richtung, ♥ = hier gehen Leben verloren. Kein „»“.
- Kampagne (v0.78.1): Der Kopf erklärt die Sterne einmal. Jede Karte zeigt oben rechts eine Zeile mit 3 Stern-Chips („★ Sieg“, „★ 15 ♥“, „★ Herausforderung“): gefüllt in Messing = geholt, Umriss = offen. Darunter rechts der Rekord.
- Einstellungen (v0.78.12): Jeder Schalter ist eine Zeile: Name links (Kleinschrift wie „Schwierigkeit“), „An | Aus“ rechts (aktiver Teil in Messing). Kein Knopf mit „ein/aus“, kein Toast nach dem Umschalten. Export und Import stehen nebeneinander unter der Zwischenzeile „Spielstand“. Entwickler-Optionen nur mit `?dev` in der Adresse.
- Fabrik-Panel (v0.78.14): Kopf wie beim Turm → eine Rezept-Zeile als Bild: je Gut ein Platz (76 px: Icon 22 px + „4/4“, darunter Balken 8 px), „+“ zwischen Eingängen, Pfeil mit der Rate darunter, dann der Ausgang. Wartet die Fabrik, ist der fehlende Eingang rot (Balken und Zahl); ein volles Ausgangslager ist Bernstein. Rezept-Mengen und Zeit je Stück nur hinter „Details“. Keine Rate doppelt.
- Forschung (v0.78.15): Knoten = Kreis 52 px + Name + eine Preis-Zeile (Messing = bezahlbar, grau = noch nicht; erforscht ohne Preis). Erforscht: Patinagrün mit Häkchen. Gesperrt: blasser Kreis mit Schloss, durchgezogener Rand. Gewählt: nur ein Messing-Ring. Linien immer durchgezogen 2 px (grau offen, grün erforscht). Der Knopf der Detail-Karte trägt den Zustand („Erforschen · 120 FP“ oder grau „Noch 108 FP“); kein Zustands-Chip.
- Hauptmenü (v0.78.17): Jeder Knopf = Name (19 px) + eine Zeile (15 px, grau). Kein Symbol im Knopf. Hauptknopf (Weiterspielen, sonst Neues Spiel) in Messing. Die Schwierigkeit steht nur am Schalter darunter; eine laufende oder beendete Partie nennt ihre eigene.
- Hauptmenü-Schaubild (v0.89.4): Titel und Knöpfe stehen auf ruhiger, dunkler Fläche (Verlauf deckend bis 40 %, offen ab 75 %). Das Schaubild beginnt rechts der Knopf-Spalte: HQ bei 69,5 % der Breite (x ≈ 820 px bei 1180), Gegner erst ab x = 480 px, der Eingangspfeil liegt unter dem Verlauf.
- Marke (v0.78.13): Ein Zeichen überall – Messing-Linie wie ein Metro-Plan, Kupfer-Zahnrad, 3 Güter. Quelle `assets/app-icon-b-v2.png` (gpt-image-2, 1024 px, deckend, zugleich App-Store-Symbol). Daraus verkleinert: `icon-512.png`, `icon-180.png`; Startbilder `splash/*.png` (Zeichen ca. 300 px bei 2360 px Breite), Ladebild und Hauptmenü (120 px). Außerhalb des App-Symbols immer mit 22 % Eckradius (`CONFIG.brand.radius`). Neues Symbol = nur die Quelldatei tauschen und die Bilder neu verkleinern.

## Typografie

System-Schrift (`-apple-system`), Zahlen tabellarisch (`font-variant-numeric: tabular-nums`). Überschriften 600, Fließtext 400.
Mindestgrößen im Panel: Werte 13 px, Preise 12 px. Ausbau-Karte: eine Hauptzeile mit Icon, 17 px (Vorher grau, Nachher Patinagrün `#7fbf9a`), darunter ein Balken „Wirkung“ Vorher/Nachher (Art, 2026-11-30). Kosten-Zeile: Gut-Icon + „Bolzen pro Minute“ (grau), darunter „▲ mehr“ orange oder „▼ weniger“ grün mit Vorher → Nachher (v0.50.1).
