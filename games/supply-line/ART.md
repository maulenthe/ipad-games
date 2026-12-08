# Supply Line – Gestaltung (Art Direction)

**Leitbild (ab 2026-12-03): „Lebendiges Netz – eine Modellbahn in Messing. Das Netz bringt das Licht.“** Details und Regeln für die Karte: „Art Bible 2.0“ (direkt unten).
Altes Leitbild „Industrie-Blaupause bei Nacht“ bleibt die Grundlage für HUD und Panels (Abschnitte ab „Palette“). Auf der Karte gilt bei Widerspruch die Art Bible 2.0.

## Art Bible 2.0 – „Lebendiges Netz“ (Art-Director, ab 2026-12-03)

Stand 08.12., 06:37: **Hier stehen nur die gültigen Regeln (A, B) und die offenen Kapitel (L, M2, P).** Die gebauten Kapitel stehen in `ART_ARCHIV.md` (Liste unten; Ziel ≤ 300 Zeilen, CSO 06.12.).
**Wetter und Biome „raus“ (Gesellschafter 07.12.) – Auslegung Art:** Raus ist das Wetter (`weatherview.js`, Schalter „Wetter“, B „Wetter“) und jede Biom-*Regel*. Die Biom-*Farben* (B-Tabelle ohne Zeile „Wetter“) bleiben als Kartenfarben: kein System, kein Schalter, aber sie tragen „Jede Karte ein eigenes Gesicht“ (SL 1.1, Punkt 7). Fällt „Wetter Aus“ weg, gilt in M2 nur noch die Zoom-Grenze.
Nächster Lauf: Prüfung P1, sobald gebaut (Video Kohlental Zoom 1,4); sonst Kapitel Q „Die Welle ist gehalten“ (sichtbarer Lohn am Wellenende: was das Netz zeigt, wenn eine Welle 0 ♥ kostet).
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
B2 Küste und Gebirge · B3 Winterfront, Eis, Luftkampf · B4 Kohlerevier im Abendlicht · B5 Felder als Gelände, Modellplatte · B6 Wasser, Eis, Gletscher · C Wege, Träger, Fabriken · D Türme, Veteranen, Verbund · E1–E3 Gegner-Silhouetten, Boss-Auftritt · F Effekte und Treffer · H1–H4 Kapitel, Feldzug-Karte, Hauptmenü, Ende-Bühne, Tutorial · I Gebäude je Rolle und Kette · J Endlos und Meisterstück · K Werk-Vorrang und Frost (v0.221.0) · M1 Läufer als Aufzieh-Automat (v0.220.0) · N Detailstufen auf Abstand (v0.224.0) · Audio und alter Tutorial-Ablauf.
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

### O. Erste Minute: Das Licht geht an (Art, 07.12., 19:37) – gebaut in v0.231.0, Text zieht beim nächsten Aufräumen ins Archiv

Befund v0.229.1, iPad 1366 × 1024, neuer Spieler (leerer Speicher, Touch): Das Hauptmenü ist das schönste Bild des Spiels – Lok, Lampen, Rauch, warmes Licht auf 20 % der Bildfläche (Pixel R − B ≥ 12 und L* ≥ 18). Ein Tipp auf „Spielen“ öffnet Kohlental mit Tutorial, und das Bild fällt ins Dunkel: warme Fläche 3 % der Platte, Boden L* 4,7–5,5, Pfad L* 15, HQ ≈ 55 px. Ursache 1: Der Tutorial-Sucher legt `--spot-dim` = Schwarz @ 0,38 über alles außer dem Ziel – 10 Schritte lang, also die ganze erste Partie bis Welle 2. Ohne Tutorial (Normal, Zoom 1,5) liegt derselbe Boden bei L* 8,6–12 (A2: 8–12). Ursache 2: Das HQ ist nur schwach eine Lampe: Boden 1,2 Felder neben dem HQ L* 9,6 gegen 8,6 außen, R − B −3 (kalt). Das Leitbild „Das Netz bringt das Licht“ fehlt genau im ersten Bild nach dem Menü.
**Leitsatz: „Die erste Lampe brennt, bevor du baust.“** Werte in `THEME.tutorial` und `THEME.biomes.<b>.light` (`hqPool`).

**O1 Schleier ohne Nacht** (ersetzt in H4.1 „die Dämmerung darum“): `--spot-dim` wird die Dämmer-Farbe des Bioms statt Schwarz: Kapitel I `#0c0f0d` @ 0,20, II `#0a0e12` @ 0,16, III `#06080c` @ 0,24. Schritte mit Ziel im HUD (Bauleiste, Wellen-Knopf) gleich. Sucher-Ecken und Licht-Pfütze bleiben wie H4.1.
- **Grenze:** Boden außerhalb des Suchers ≥ L* 7, Pfad ≥ L* 20, HQ-Pfütze bleibt sichtbar (≥ Boden + 3). Ist der Schleier schwächer, verliert der Sucher seine Wirkung: Ziel im Sucher ≥ Umgebung + 10 L*.

**O2 Licht an** (ein Moment je Partie, nur Zeichnung): Beim ersten Bild einer neuen Partie (nicht beim Laden) ist das Netzlicht aus (nur Dämmerung). 0,3 s nach dem ersten Bild wächst der Lichtkreis des HQ wie bei einem neuen Depot (B „Netzlicht“: 0,6 s, ease-out). Gleichzeitig: Kantenlicht des HQ 0,5 → 0,14 in 0,6 s, erste Rauchwolke aus dem Schornstein (F1), die Fahne schwingt einmal. Erst danach gleitet der Tutorial-Sucher ein (+0,3 s). Auf jeder Karte, in jedem Kapitel; Tagesbefehl und Endlos ebenso.
- **Grenze:** zusammen ≤ 1,2 s, keine Teilchen außer der einen Rauchwolke, kein Text, kein Ton. Kamera bewegt sich dafür nicht. „Wetter Aus“ ändert nichts (das ist Licht, kein Wetter).

**O3 Das HQ ist die hellste Lampe:** Lampen-Pfütze am HQ (B4) als vorgerendertes Bild im Netzlicht-Cache: Kreis r 1,8 Felder, Biom-Lichtfarbe (I `#ffd9a0`, II `#e6f0ff`, III `#ffc87a`), Mischmodus `lighter`, Mitte @ 0,07 (I), 0,05 (II), 0,09 (III) → 0 am Rand, Pfad-Felder ausgespart (A2). Depots behalten ihre Pfütze (r 1,0).
- **Grenze:** A2 bleibt: Boden im Licht höchstens Biom-Boden + 6 L*. Ziel: Boden 1 Feld neben dem HQ = Boden außen + 4…6 L* und R − B ≥ +4 (Kapitel I und III; Kapitel II neutral).

**Prüfung O:** Neuer Speicher, 1366 × 1024, Touch, „Spielen“ → Tutorial Schritt 1, Bild nach 2 s: Boden außerhalb des Suchers ≥ L* 7, warme Fläche der Platte ≥ 6 % (heute 3,2 %). Kohlental Normal ohne Tutorial, Bild nach 2 s: Boden 1 Feld neben HQ ≥ außen + 4 L*, R − B ≥ +4. Video der ersten 2 s (Playwright, 10 Bilder): Lichtkreis wächst sichtbar, bevor der Sucher kommt. Ein Tester sagt zum Wechsel Menü → Karte „das Licht geht an“, nicht „es wird dunkel“.
**Reihenfolge für den Lead:** O1 (eine Zeile CSS + Theme, größter Gewinn) → O3 → O2. Kein System, keine Bilder – passt in die Ernte.

### P. Bauen hat Wirkung, das Land lebt im Licht (Art, 08.12., 06:37) – Antwort auf Optik D
Befund: Mauritz (07.12.): „Ich finde es noch sehr hässlich. Auch das Aufbauen hat kaum Effekt … viel schöner und liebevoller mit Details.“ v0.243.0, 1180 × 820: Ein neues Gebäude wächst 0,25 s von 85 auf 100 % (`anim.buildGrow`) – 15 Bilder, im Spiel kaum zu sehen; die neue Verbindung ist sofort da, ohne Moment. Ausbau: 8 % Wachsen und 4 Funken (`fx.upgrade`). Hafenfestung W18 Zoom 1: rund zwei Drittel der Platte sind leeres Dunkel ohne ein Detail; Licht und Leben nur im Kreis um das HQ.
**Leitsatz: „Jeder Bau ist ein Modellstück, das du auf die Platte setzt – und das Land antwortet mit Licht.“** Werte in `CONFIG.anim.build` und `THEME.scenery`. Optik läuft in Echtzeit (auch bei Tempo 3× gleich lang).

**P1 Aufsetzen** (ersetzt `buildGrow`; jedes Gebäude, jeder Turm, Zeit 0 = Bau bestätigt):
1. 0–0,12 s **Bauplatz:** 4 Messing-Ecken `#d4a24c` (Schenkel 0,25 Felder, 2 px) ziehen sich von Fußabdruck + 0,3 Felder auf die Kante zusammen und bleiben bis 0,5 s.
2. 0,05–0,40 s **Absenken:** Das Stück kommt mit y −0,35 Felder und Maßstab 1,10 herunter (ease-out-back, 4 % Überschwung). Der Schatten (Ebene 6) bleibt am Boden: Versatz ×2 → ×1, Deckkraft ×0,5 → ×1 – man sieht das Stück über seinem Platz schweben.
3. 0,40 s **Aufsetzen:** Staubring aus 8 Wölkchen (r 0,10 Felder, Rauchfarbe des Bioms @ 0,30 → 0) läuft von der Kante 0,45 Felder nach außen, 0,45 s. Kantenlicht (A2) 0,55 → 0,14 in 0,3 s.
4. 0,45–0,85 s **Anschluss:** Ein Lichtpunkt `#ffd36b` Ø 0,12 Felder läuft vom versorgenden Depot oder HQ die neue Verbindung entlang (8 Felder/s, höchstens 0,4 s); die Linie entsteht hinter dem Punkt. Am Ziel geht die Lampe oder das Status-Zeichen an.
5. bis 1,2 s **ein Rollen-Detail:** Fabrik = erste Rauchwolke, Rad dreht ¼; Turm = Lauf schwenkt einmal zum nächsten Pfad-Feld; Förderer = Rahmen senkt sich einmal; Depot = Lichtkreis wächst (B, gebaut).
- **Grenze:** ≤ 1,2 s, ≤ 10 Teilchen je Bau, kein Kamerawackeln, kein Text. Mehrere Bauten in 0,3 s: Staubring nur für die letzten 3. Unter Zoom 0,6 nur Schritt 2 und 4. Zählt nicht ins Unruhe-Budget (eigene Aktion = Information, A Regel 4).

**P2 Ausbau und Abriss:**
- **Ausbau Sockel (Stufe):** Der neue Sockel-Teil (D: Ring, Zahnkranz, Lampe) erscheint 0,3 Felder über dem Stück und fällt in 0,22 s (ease-in) auf den Sockel. Beim Aufsetzen 6 Funken `#ffd36b` (bisher 4) und ein Ring-Puls Messing r 0,6 → 1,0 Felder @ 0,40 → 0, 0,35 s. Ersetzt `fx.upgrade.from/grow`.
- **Ausbau Pfad (Waffe):** Die Waffe dreht einmal 360° in 0,4 s (ease-in-out), dann zeigt sie wieder zum Ziel.
- **Abriss:** Das Stück hebt sich 0,25 Felder und blendet in 0,3 s aus, danach Staubring wie P1.3. Die Verbindung verlischt vom Stück zum Depot (umgekehrt zu P1.4).
- **Grenze:** wie P1. Die Drehung der Waffe nur in der Bauphase; in der Welle entfällt sie (der Lauf zeigt immer sein Ziel).

**P3 Das Land lebt im Netzlicht** (Modellbahn-Szenerie gegen die leere Fläche):
- **Stücke je Kapitel** (Canvas, Kontur 1,5 px in der Boden-Fleckenfarbe, Körper L* 16–22, also dunkler als jedes Gebäude): I = Arbeiterhaus (0,6 × 0,4 Felder, Satteldach, 1 Fenster), Lattenzaun (3 Pfosten, 1,2 Felder), Kohlelore auf Stumpfgleis; II = Fischerhütte (0,5 × 0,4, Pultdach, 1 Fenster), Trockenmauer (Bogen aus 5 Steinen), Boot am Ufer (nur an Wasser); III = Hütte mit Schneedach `#c9d3dc` @ 0,5 (1 Fenster), Holzstapel, Zaun halb im Schnee.
- **Lage:** Gruppen aus 2–3 Stücken auf freien Feldern, ≥ 2 Felder vom Pfad und von jedem Tor, nicht auf Rohstoff-Feldern. 1 Gruppe je 40 freie Felder, höchstens 8 je Karte. Lage fest aus der Karten-ID (Ansicht, nicht `rng.js`). Ein Gebäude deckt ein Stück zu (Stück nicht zeichnen, solange etwas darauf steht). Ebene 1 (Terrain-Cache), Fenster in Ebene 3 (Netzlicht-Cache).
- **Licht:** Außerhalb des Netzlichts ist das Fenster dunkel `#2a2f2c`. Im Netzlicht: Fenster 0,08 × 0,08 Felder in der Biom-Lichtfarbe (I `#ffd9a0`, II `#e6f0ff`, III `#ffc87a`) @ 0,9, Schein r 0,25 Felder @ 0,10. Wächst ein Lichtkreis (neues Depot), gehen die Fenster darin nacheinander an, 80 ms je Fenster, von innen nach außen – das Netz bringt das Licht auf die ganze Platte. Saboteur kappt (A, Grund 3): Fenster im verlorenen Kreis gehen aus.
- **Grenze:** Szenerie nie in Messing, nie rund wie ein Depot (nie für Baubares gehalten). Körper L* ≤ 22 (Fenster ausgenommen), Abstand zum Pfad ≥ 2 Felder (Gegner bleiben lesbar). Kein Rauch, keine Bewegung (still = kostet kein Budget). Ab 10 Gruppen wirkt die Platte voll – darum höchstens 8.

**Prüfung P:** Kohlental Normal, Zoom 1,4, Video 1,5 s nach dem Bau eines Sägewerks (Playwright, 15 Bilder à 100 ms): In ≥ 6 Bildern sieht das Stück anders aus als im Endzustand (heute 2–3). Ein Tester sagt „das Teil wird hingestellt“. Hafenfestung W18 Zoom 1: jede Kartenhälfte hat ≥ 2 Szenerie-Gruppen; im Netzlicht ≥ 4 Fenster an, außerhalb alle dunkel. Pixel: Szenerie-Körper L* ≤ 22. `perf-sl.mjs`: p95 Eisenkessel W18 steigt um höchstens 1 ms (P3 liegt im Cache).
**Reihenfolge für den Lead:** P1 (größter Gewinn, nur Zeichnung) → P2 → P3. Kein Spielstand-Wechsel, keine Bilder.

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

**Probe „Tag“ (SL-Lead, v0.248.0, vorläufig – der Art-Director legt die Werte fest):** nur Karten in `CONFIG.dayPlate` (heute Kohlental), Biom `day` in `theme.js`. Boden Wiese `#a9b57c`, Pfad Erde `#54402b` (Rand `#6e5638`, Kontrast Boden : Pfad 4,5 : 1), Wald `#6f8c4c`, Erz `#b3a184`, Kohle `#6c6a66`, Raster dunkel `#2c3320`, Netzlicht `#ffc06a` @ 0,16 (blend `color`), außen `#3a4656` @ 0,14, Szenerie `#6a5a48` mit Schatten (0,06 | 0,08 Felder). Offen: Flieger über der Wiese (Kontrast 1,1 : 1, nur Umriss und Schatten). Bilder: `node tests/shot-day.mjs`.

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
