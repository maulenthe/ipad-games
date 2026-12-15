# Supply Line – Art-Bible-Archiv

Gebaute Kapitel der Art Bible 2.0, Text unverändert aus `ART.md` (verschoben am 2026-12-06, 19:37, Ziel `ART.md` ≤ 300 Zeilen).
Bei Widerspruch gilt `ART.md`. Verweise wie „ART D2“ oder „ART B5.4“ findest du hier.

**B2 Küste und Gebirge erkennbar (Art, 04.12., 14:00).** Befund Hafenfestung W11: Der Hafen ist ein dunkles Rechteck mit hellen Strichen, sonst sagt nichts „Küste“. Ein Biom braucht neben der Palette **drei Merkmale am Rand des Spielfelds**, die man in 1 s erkennt. Alle liegen in Ebene 1 (Cache), nur Brandung und Lampe sind live.
| Merkmal | Küste (`coast`) | Gebirge (`mountain`) |
|---|---|---|
| 1. Übergang | **Strand und Brandung:** an jeder Wasserkante zum Land ein Kiesband 0,25 Felder `#3a3a36`; davor 2 Gischt-Linien parallel zur Kante, `#f1ede4` @ 0,28 und @ 0,14, Abstand 0,12 Felder. Die Linien wandern in 4 s 0,08 Felder auf das Land und zurück (Sinus). | **Felsgrat:** wo die Steigung (Höhenlinien eng) an flaches Land grenzt, eine Kante aus 3–5 flachen Dreiecken je Feld `#2f3438`, Lichtseite oben links `#3a4148` (1 px). |
| 2. Bauwerk | **Kaimauer:** wo Wasser an bebaubares Land grenzt, statt Kies eine Steinkante 0,14 Felder `#5a5f66` mit Fugen alle 0,5 Felder (`#1a1f1c` 1 px) und Pollern (Kreis Ø 0,08 `#1a1f1c`, Messingkappe) alle 2 Felder. Saline und Hafenkanal liegen daran. | **Seilbahn-Masten und Lawinenzaun:** auf ungenutzten Steigungsfeldern Zaunreihen, je 4 kurze Striche `#5a5f66` 1,5 px quer zur Steigung, höchstens 1 Reihe je 3 × 3 Felder. |
| 3. Landmarke (1 je Karte, am Kartenrand, nie auf Pfad oder Baufeld) | **Leuchtturm** von oben: Kreis Ø 0,7 Felder, Ring rot-weiß (4 Segmente `#e5604f` / `#f1ede4` @ 0,8), Laterne Ø 0,22 Messing. Lichtkegel 40°, Länge 4 Felder, `#e6f0ff` @ 0,06 → 0, dreht in 10 s. | **Gipfel:** 2–3 Felder großes Felsmassiv aus 3 Flächen (`#2a3036`, `#323a41`, Lichtseite `#3a4148`), Schneekappe `#dfe6ee` @ 0,55 auf dem obersten Drittel. Kein Effekt. |
- Wasser lebt leise: Je 4 × 4 Wasserfelder eine kurze Welle (Bogen 0,3 Felder, `#f1ede4` @ 0,10), die in 3 s auftaucht und verschwindet; höchstens 12 gleichzeitig. Zählt **nicht** ins Unruhe-Budget (A 4), solange sie unter 0,12 Deckkraft bleibt.
- **Grenze:** Merkmale nehmen höchstens 8 % der Felder; der Leuchtturm-Kegel ist das einzige drehende Licht der Karte und streift nie ein Tor-Schild. Brandung und Wellen fallen mit „Wetter Aus“ weg.
- **Prüfung:** Screenshot Karte 7 oder 10 neben Karte 1, beide W5: Ein Tester sagt ohne Kartennamen „Küste“ bzw. „Kohle“. Zielbilder `ref-coast-harbour.png` und `ref-mountain-pass.png` (04.12., nach dem Bau am 05.12. entfernt; gut getroffen: Kies und Gischt, Kaimauer mit Pollern, Leuchtturm mit Kegel, Felsgrat, Lawinenzaun, Gipfel mit Schneekappe, dunkle matte Pfade). Die Felsbrocken und Büsche dort sind zu viel Deko – höchstens 8 % der Felder. Bei Widerspruch gilt der Text.

**B3 Winterfront – Kapitel III (Art, 04.12., 18:40).** Leitsatz: **„Kalte Nacht, warme Lampen.“** Außerhalb des Netzes ist alles kalt und blau. Im Netz ist der Schnee warm beleuchtet. Der Spieler fühlt: Das Netz ist die Sicherheit.
Befund Frostsee W9 (v0.139.1, Zoom 1, Pixel gemessen): (1) Netzlicht ist grau, nicht warm: Schnee im Licht `rgb(61,62,61)`, R − B = 0. (2) Der See ist ein Rechteck mit Wellen-Bögen und liest sich wie Wasser, nicht wie Eis. (3) Der Boden hat große dunkle Flecken (2–4 Felder) und liest sich wie Tarnmuster, nicht wie Schnee. Gleicher Fehler schwächer auf der Hafenfestung. (4) Wald-Felder sind grüne Quadrate. (5) Kein Schneefall.
Ebenen wie A (Boden-Cache → Merkmale → Licht → Wege → Gebäude …). Alle Werte in `THEME.biomes.winter`, Zeiten in `CONFIG.anim`.

**B3.1 Boden und Schnee (Ebene 1, Cache).**
- **Keine Flecken.** `patchAlpha` 0 im Winter. Gilt auch für `coast` und `mountain`: Flecken höchstens ±3 % Helligkeit (Tabelle B) und höchstens 1 Feld groß, sonst weglassen.
- **Schneewehen statt Flecken:** lange flache Bögen, 1,5–3 Felder lang, 2 px, Farbe `#46505e` @ 0,6, darunter 1 px Lee-Schatten `#1e242c` @ 0,5 im Abstand 2 px. Alle Bögen öffnen sich nach Ost-Südost (Wind aus West-Nordwest, gleiche Richtung wie Schneefall). Höchstens 6 % der leeren Felder, nie auf Pfad, Baufeld-Markierung oder Eis.
- **Wald im Schnee:** Kein farbiges Quadrat unter dem Wald. Feld-Fläche `#2a3436` (Boden + 2 %). Darauf 2–3 Kiefern je Feld: Dreieck 0,34 Felder `#2c3a3a`, oberes Drittel Schneekappe `#dfe6ee` @ 0,55, Schatten nach A. Erze und Kohle wie bisher, aber die Punkte mit 1 px Schneerand oben `#dfe6ee` @ 0,3.
- **Pfad = gefrorener Lehm:** Fläche `#403b38` (bleibt, A2). Neu: 2 Fahrspuren `#2f2b29` @ 0,6, 1,5 px, je 0,18 Felder neben der Mitte, unter den Winkel-Pfeilen. Schneerand je Seite 0,10 Felder `#8a96a3` @ 0,35 mit unruhiger Außenkante (2 Ausbuchtungen je Feld, ±0,03 Felder).

**B3.2 Eis statt Wasser (Ebene 1, Cache; Merkmal 1 „Übergang“).** Im Winter ist jedes Wasser Eis. Keine Wellen, keine Brandung.
- Fläche `#2f3c48`. Ufer: Schneeband 0,15 Felder `#8a96a3` @ 0,35, Außenkante unruhig wie der Pfadrand. Keine gerade Rechteck-Kante, keine Rahmenlinie.
- **Risse:** je 3 × 3 Eisfelder 1 Riss aus 3–4 Segmenten (Winkel ±35°), 0,8–1,4 Felder lang, `#8a96a3` @ 0,4, 1 px; daneben 1 px versetzt eine Lichtkante `#dfe6ee` @ 0,15.
- **Schnee auf dem Eis:** weiche Ellipsen `#3a4452` @ 0,5, zusammen 10 % der Eisfläche. **Glanz:** je 6 × 6 Eisfelder 1 diagonaler Streifen `#dfe6ee` @ 0,06, 0,3 Felder breit, still.
- **Eisloch an der Gasbohrung:** Kreis Ø 0,5 `#132a33`, Rand 2 px `#dfe6ee` @ 0,5. Darin eine kleine Gasflamme `#8fc3e0` @ 0,6, Ø 0,12, flackert 3× je s – nur solange die Bohrung fördert (sonst ruhig: man sieht Stillstand).

**B3.3 Licht – warm im Netz, kalt außerhalb (Ebene 3).**
- **Netzlicht als Farbton, nicht als Helligkeit:** Innen `#ffc87a` mit Mischmodus `soft-light` @ 0,20 (statt additiv @ 0,018). Das färbt den Schnee warm und hebt ihn nur ≈ 2–3 L*. Dazu Abdunkeln außen wie Tabelle B (`#06080c` @ 0,45).
- **Lampen-Pfützen:** unter jedem Depot ein weicher Kreis Ø 1,6 Felder, unter dem HQ Ø 2,4 Felder, `#ffc87a` @ 0,10 → 0 (additiv, unter den Gebäuden). Der Sockel bleibt ≥ 8 L* über der Pfütze (A2) – wenn nicht, Pfütze kleiner machen, nicht heller.
- **Fabrik-Fenster** im Winter `#ffc87a`, Schein-Ø × 1,25 (C3). Rauch `#dfe6ee`, Lebensdauer × 1,3 (kalte Luft trägt ihn höher).
- **Schnee-Kante an Gebäuden:** Die helle Kante oben links (A) ist im Winter Schnee: 2 px `#dfe6ee` @ 0,45, nur Oberkante (eckig) bzw. Bogen 200°–340° (rund). Nicht an Gegnern. Nie über Stufen-Schild oder Munitionsbalken.
- **Prüfung (Pixel bei Zoom 1):** Schnee im Netzlicht R − B ≥ +6 (warm). Schnee außerhalb B − R ≥ +8 (kalt; heute +11). Sockel-Kontrast nach A2 bleibt.

**B3.4 Landmarke und Wetter.**
- **Landmarke (Merkmal 3, 1 je Karte, am Kartenrand, nie auf Pfad oder Baufeld): die eingeschneite Lok.** Von oben: Lok 1,6 × 0,6 Felder `#3a3330`, Kessel vorn Kreis Ø 0,45, Schornstein Ø 0,14; 2 Wagen 0,6 × 0,5 dahinter; obere Hälfte von allen mit Schnee `#dfe6ee` @ 0,5. Sie steht schräg (15°) auf einem Gleisstück `#5a5f66` ohne Messing. Kein Licht, kein Rauch. Bedeutung: Hier ist die Front erfroren, das Netz reicht nicht bis hierher.
- **Merkmal 2 „Bauwerk“: Schneezaun.** Auf leeren Feldern am Pfad (Abstand ≥ 1 Feld) Reihen aus 5 kurzen Pfählen `#5a5f66` 1,5 px, quer zum Wind, mit Schneewehe dahinter (B3.1). Höchstens 1 Reihe je 4 × 4 Felder.
- **Schneefall (G, Bildschirm-Raum, über Ebene 10, unter Feld-Schildern und Warnungen):** 2 Schichten. Fern: 30 Flocken Ø 1,5 px @ 0,25, 25 px/s. Nah: 20 Flocken Ø 2,5 px @ 0,40, 45 px/s. Richtung 20° aus der Senkrechten nach rechts unten; jede Flocke pendelt ±6 px mit 3 s. Pause: Flocken stehen still. Tempo 2×/3×: Flocken nicht schneller (nur Optik). Sturm (nur Bosswellen) nach B.
- **Grenze:** 80 Flocken, Deckkraft 0,45. Mit „Wetter Aus“ fallen Schneefall und Gasflamme weg, Eis und Wehen bleiben (sind Boden).

**B3.5 Luftkampf (Frostsee, Kette F) – Ebene 10.**
| Teil | Aussehen | Zeit | Grenze |
|---|---|---|---|
| Luftschiff (Silhouette) | **Zigarre** 1,2 × 0,5 Felder, `THEME.enemies.airship.body`, Bug rund vorn, 3 Längs-Plattenlinien `plate` 1 px, Heck-Kreuz aus 4 Flossen `fin` 0,18. Schatten (+0,40 \| +0,50) @ 0,25 – der weiteste Schatten im Spiel = fliegt am höchsten. | schaukelt ±3° mit 0,5 Hz | Größen-Leiter: zwischen Panzerkäfer und Koloss. Lebensbalken 0,8 Felder. Treffer = Panzer-Funken (F3). |
| Flak-Mündung | 2 Blitze `#ffd36b` Ø 0,12 an den Rohrenden (Zwilling: abwechselnd), Rohr 0,05 Felder Rückstoß | 60 ms | – |
| Flak-Geschoss | Granate Ø 0,08 `#9aa35e`, Leuchtspur 0,3 Felder `#ffd36b` @ 0,4 → 0, **kein Bodenschatten** (fliegt hoch) | – | zählt zu den 60 Geschossen (F5) |
| Sprengpunkt | **Ring = Wirkradius** `#9aa35e` 1,5 px @ 0,5 → 0 (zeigt: jeder Flieger im Ring wird getroffen) + dunkles Wölkchen `#3a3a36` Ø 0,25 → 0,6 Felder, @ 0,55 → 0, weicher Rand (F1) + 4 Funken `#ffd36b` | Ring 300 ms, Wölkchen 500 ms | höchstens 6 Wölkchen im Bild; ab 30 Fliegern im Bild nur der Ring |
| Flieger stürzt | Körper schrumpft 1 → 0,6 und gleitet in 300 ms auf seinen Schatten; erst dort Tod nach F3 (Zahnrad am Boden) | 300 ms + F3 | – |
| Luftschiff stürzt | dreht 90° und sinkt in 600 ms auf den Schatten; dann 2 Zahnräder + Ring `#d4a24c` Ø 0,5 → 1,5 @ 0,5 → 0 | 600 + 500 ms | – |
- **Regel:** Die Flak schießt nie auf Erdgegner. Ihre Rohre zeigen darum immer zum nächsten Flieger oder ruhen nach oben links. So sieht der Spieler ohne Text: „Die Flak ist nur für die Luft.“
### B4. Kohlerevier im Abendlicht (Art, 05.12., 13:37)

Befund (Hauptmenü und Kohlental-Start, v0.163.0, 1180 × 820, Zoom 1): Boden im Netzlicht neben dem HQ misst `rgb(25,29,25)`, also R − B = 0 – grau-grün, kein Abend. Das Raster (`THEME.grid` @ 0,06) ist die auffälligste Struktur der leeren Karte. `coal.light.glowA` ist 0,03 statt 0,07 (Tabelle B), `coal.feature` ist `null` (Halden fehlen). Kohlental ist Karte 1 und die erste Partie: Das erste Bild des Spiels ist das schwächste. Polarnacht ist das stärkste (CEO 05.12.) – darum übernimmt Kapitel I das Rezept aus B3.3.
- **Netzlicht als Farbton:** innen `#ffd9a0`, Mischmodus `soft-light` @ 0,16 (statt additiv @ 0,03). Ziel: Boden im Licht R − B ≥ +6, Helligkeit höchstens +4 L* (A2 bleibt).
- **Lampen-Pfützen** wie B3.3: unter jedem Depot Ø 1,6 Felder, unter dem HQ Ø 2,4 Felder, `#ffb870` @ 0,08 → 0, additiv, unter den Gebäuden. Sockel ≥ 8 L* über der Pfütze.
- **Abend außen:** Abdunkeln `#0c0f0d` @ 0,30 bleibt. Neu: kühler Ton außen `#1c2a33` mit `soft-light` @ 0,10. So steht warm (Netz) gegen kühl (Dämmerung) wie im Titelbild `chapter-1-kohlerevier.png`.
- **Raster nur im Licht:** im Netzlicht `THEME.grid` @ 0,05, außerhalb @ 0,02. Beim Bauen (Werkzeug aktiv) überall @ 0,06 wie heute. Gilt für alle Biome.
- **Halden** (Merkmal aus Tabelle B) einschalten: flache Hügel Ø 0,8–1,2 Felder `#23262a`, 3 Kohle-Punkte Ø 0,08 `#3a3a3f`, nur auf leeren Feldern ≥ 2 Felder vom Pfad, höchstens 6 % der Felder. Auf Kohlental höchstens 4 Halden (erste Partie, ruhig).
- **Grenze:** kein Teil heller als Gebäudekörper (L* 27–35). Wird der Pfad im Licht heller als L* 30, Pfütze nicht über den Pfad legen (Maske). Kein Flackern der Pfützen.
- **Prüfung B4:** Screenshot Kohlental Start und W5, Zoom 1. Pixel Boden im Licht: R − B ≥ +6. Pixel Boden außen: B − R ≥ +2. Kohlental wirkt wie das Titelbild: warmes Licht am Netz, kühle Dämmerung außen.

- **Prüfung B3:** Screenshot Frostsee W8 neben Kohlental W8. Ein Tester sagt ohne Kartennamen „Winter, Nacht“. Pixel nach B3.3. In einer Luftwelle zählt man die Ringe der Flak und sieht Flieger auf ihren Schatten fallen. Zielbild (nach dem Bau am 05.12. entfernt): `ref-winter-frostsee.png` (04.12., nur Referenz). Gut getroffen: warmes Licht gegen kalte Nacht, unruhiges Eisufer mit Schneeband, Kiefern mit Schneekappe, Eisloch mit blauer Flamme, eingeschneite Lok, Sprengring um den Flieger, Zigarre mit Heck-Kreuz. Zu viel: Das Licht ist dort viel heller und gelber als B3.3 erlaubt, Türme und Luftschiff stehen schräg, der Pfad sieht aus wie ein Gleis. Im Spiel gelten die Werte im Text.

### C. Lebendiges Netz – Wege, Träger, Fabriken

**C1 Wege je Durchsatz-Stufe.** Ein Weg ist eine Strecke, auf der Träger fahren (Gebäude ↔ Depot, Depot ↔ Depot, Depot ↔ HQ; die Punkte aus `k.pts`).
Jede Strecke wird einmal gezeichnet, als gerade Linie zwischen den Gebäudemitten; die Enden verschwinden unter den Gebäuden.
Durchsatz = Güter je Minute auf dieser Strecke, gleitender Mittelwert über 30 s. **Die Stufe ist der höchste Durchsatz, den die Strecke je erreicht hat – sie wächst und schrumpft nie**
(nur Abriss löscht sie). So fühlt sich das Netz wie gebaut an, nichts flackert in der Bauphase. Die Stufe gehört in den State (bleibt beim Laden); Migration: alte Spielstände Stufe 0.
Schwellen als Startwerte in `CONFIG.anim.ways` (Sägewerk 20/min → Karrenweg, eine volle Werkstatt im Kampf 90/min → Gleis). Prüfung: Kohlental Welle 5 zeigt alle drei Stufen.

| Stufe | Name | ab | Linie (unten → oben) | Träger |
|---|---|---|---|---|
| 0 | Pfad | 0 | gestrichelt `#f1ede4` @ 0,20, 1,5 px, Strich 5 / Lücke 7 px | Kiepe |
| 1 | Karrenweg | 15/min | Kante `#000000` @ 0,35, 5 px; darauf Kupfer `#c8743c` @ 0,75, 3 px, runde Enden | Lore |
| 2 | Gleis | 60/min | Bettung `#000000` @ 0,25, 0,26 Felder breit; Schwellen `#3a2d20`, 2 px, 0,24 Felder lang, alle 0,25 Felder; zwei Schienen Messing `#d4a24c`, je 1,5 px, Abstand 0,14 Felder | Zug |

- **Wachsen:** Bei einem Stufen-Wechsel zieht sich die neue Linie in 1,2 s (ease-in-out) von der Quelle zum Ziel, am Kopf ein Funke `#ffd36b` (Kreis 0,08 Felder). Höchstens 3 gleichzeitig, weitere wechseln sofort.
- **Gesperrt (SL-050, Spieler):** Linie bleibt in ihrer Stufe, aber mit 35 % Deckkraft. In der Mitte ein Chip 0,5 Felder (mindestens 24 px auf dem Bildschirm, Tap-Fläche 44 px), Füllung `#161b18`, Messingrand, Symbol Schranke (Balken `#f1ede4` mit 2 Feldern `#e5604f`). Die Linie selbst ist nie rot: Rot heißt „ein Gegner war das“.
- **Fließt gerade (Netz-Ansicht, SL-050):** Auf Strecken mit Verkehr wandern Pfeile ›, `#f1ede4` @ 0,5, alle 0,8 Felder, 0,6 Felder/s in Flussrichtung. Nur in der Netz-Ansicht.
- **Gekappt (Saboteur, SL-052):** Linie gestrichelt 4/4 in `#e5604f` @ 0,8, in der Mitte eine Lücke von 0,4 Felder mit 3 Funken `#ffd36b` (0,4 s, alle 2 s). Das abgetrennte Netzlicht flackert 2× in 0,5 s und dunkelt dann ab. Wieder verbunden: Das Licht läuft in 0,6 s die Linie entlang zurück.
- **Grenze:** Wege sind nie heller als Gebäude. Liegen mehr als 3 Wege parallel im Abstand unter 0,3 Felder, zeichne nur den mit der höchsten Stufe.

**C2 Träger.** Das Gut-Icon ist immer das hellste Teil am Träger und mindestens 11 px groß auf dem Bildschirm. Unter Zoom 0,7 sind alle Träger Kiepen.
- **Kiepe (Stufe 0):** die heutige runde Gut-Marke (0,30 Felder, Rand in Güterfarbe, kurzer Schweif) – unverändert.
- **Lore (Stufe 1):** abgerundetes Rechteck 0,40 × 0,28 Felder, Radius 0,05, in Fahrtrichtung gedreht. Körper `#3e434b`, Rand Messing `#d4a24c` 1,5 px. Ladung: Gut-Icon 0,22 Felder in der Mitte, nicht gedreht. Ab Zoom 1,5 zwei Räder je Seite (Punkte `#1a1a1a`). Kein Schweif.
- **Zug (Stufe 2):** Lok plus 1–3 Wagen (Wagen = zusammengefasste Träger, heute die Zahl am Token; mehr als 3 → Zahl am letzten Wagen). Lok 0,36 × 0,26 Felder, Kupfer `#c8743c`, vorn ein Messing-Kessel (Kreis 0,14 Felder), Schornstein-Punkt `#1a1a1a`, alle 1,2 s ein Dampfwölkchen (0,06 → 0,16 Felder, 0,8 s, `#f1ede4` @ 0,3 → 0). Wagen wie die Lore, 0,06 Felder Abstand, folgen auf der Strecke (Abstand entlang der Linie, nicht starr).
- **Störsender (SL-052):** gebremste Träger haben einen violetten Rand `#a27bc9` statt Messing.

**C3 Fabriken im Takt.**
- **Licht:** Jede Fabrik hat genau eine Lichtquelle an ihrem Merkmal (Sägewerk = Fenster, Werkstatt = Esse am Amboss, Schmelze = Glut am Schornstein-Fuß, Gießerei = Gussform, Raffinerie = Ventil am Tank, Labor = Glaskolben in `#7fd1c4`). Arbeitet sie: `#f08a3c` mit Deckkraft 0,55 ↔ 0,9, ein Puls je Stück (Höhepunkt beim Fertigwerden), dazu ein Schein mit Radius 0,6 Felder @ 0,12. Wartet oder pausiert sie: Licht aus (`#3a2d20`). Eine dunkle Fabrik steht still – lesbar ohne Chip.
- **Rauch:** Je fertigem Stück ein Wölkchen aus Schornstein oder Esse: Kreis 0,08 → 0,30 Felder, steigt 0,6 Felder und treibt 0,15 Felder nach rechts, 1,6 s, Deckkraft 0,35 → 0, Farbe Biom-Rauch. Rohstoffbetriebe (Sägewerk, Mine, Zeche, Pumpe, Kupfermine) rauchen nicht; Säge und Förderrad drehen nur, wenn sie arbeiten.
- **HQ:** raucht immer langsam (ein Wölkchen alle 2,5 s) – es ist das Herz des Netzes.
- **Grenze:** höchstens 24 Rauchwolken gleichzeitig im Bild; darüber bekommt nur jedes zweite Stück eine Wolke. Rauch nie dichter als 0,35 und nie über einem Warnschild (Warnschilder liegen in Ebene 12).

### D. Türme – Ausbaustufen, Veteranen-Rang, Verbund (Art, 04.12., für SL-053)

**Lesart in einem Blick:** Der **Sockel** zeigt, *wie weit* ein Turm ausgebaut ist. Die **Waffe** obendrauf zeigt, *welchen Pfad* er hat (Pfad A macht sie größer oder länger, Pfad B gibt ihr mehr Teile).
Die **Winkel** links am Sockel zeigen den Veteranen-Rang. Befund 04.12. (Kohlental W10, Zoom 2,2): Alle Armbrüste sehen gleich aus, ob 0/0 oder II/II – das ändert dieses Kapitel.
**Prüfung:** Screenshot bei Zoom 1 mit 8 Türmen in verschiedenen Stufen. Ein Tester nennt Stufe und Pfad jedes Turms ohne Panel richtig. Testszene: `?dev` mit allen 4 Türmen × (0 · A I · A II · A III · B I · B II · B III · A III + B II) in einer Reihe.
Maße in Feldern ab der Turmmitte, „vorn“ = zum Ziel. Sockel dreht nie, Waffe dreht weich (wie heute).

**D1 Sockel (Ebene 7, unter der Waffe).** Die Stufe ist die höchste der beiden Pfade.

| Stufe | Form | Maße | Farben |
|---|---|---|---|
| 0 | Kreis (wie heute) | Ø 0,80 | Füllung `#3a4049`, Kontur `#1a1f1c` 2 px |
| I | Kreis + Messing-Ring | Ring 2 px, 0,04 innen vom Rand | Ring `#d4a24c` |
| II | Zahnkranz: 8 Zähne | Ø 0,84 mit Zähnen; Zahn 0,10 breit, 0,06 tief | Zähne `#d4a24c`, Füllung `#424955` |
| III (Meister) | Zahnkranz + Signallampe | Ø 0,90; Lampe Kreis Ø 0,10 vorn rechts am Rand (bei 4 Uhr, Licht kommt von oben links) | Lampe = Netzlicht-Farbe des Bioms (B) @ 0,9, Schein Ø 0,5 @ 0,10, kein Puls |

- Schlagschatten wie A. Die Waffe hat einen eigenen Schatten mit halbem Versatz (+0,03 | +0,04) und halber Deckkraft – so steht sie sichtbar *auf* dem Sockel.
- Ausbau-Moment: Der Sockel springt in 250 ms von Skala 0,92 auf 1 (ease-out), die neuen Messing-Teile blitzen einmal `#ffd36b` (150 ms). Kein Ring, kein Text.
- Leistung: Sockel je (Turmart, Stufe, Biom) einmal vorrendern (Offscreen, 2× Auflösung). Die Waffe wird live gezeichnet.

**D2 Waffe je Turm und Pfad.** Die Teile der Pfade A und B kommen zusammen (ein Turm II/I zeigt A II *und* B I). Eine höhere Stufe ersetzt das Teil der niedrigeren.

| Turm | 0 (wie heute) | Pfad A I · II · III | Pfad B I · II · III |
|---|---|---|---|
| Armbrust (A Präzision, B Kadenz) | Stahlplatte, Bogen Messing 0,3 vor der Mitte, Schaft bis 0,30 | I Langer Lauf: Schaft bis 0,40, Bogen 0,10 breiter · II Durchschlag: Bolzenspitze als Kupfer-Keil 0,10, Bogen doppelt (2 Linien, Abstand 0,04) · III Scharfschütze: Schaft bis 0,48, Zielrohr Messing 0,20 × 0,05 rechts parallel zum Schaft | I Doppelmagazin: Kasten 0,14 × 0,10 `#5b6068` hinter der Sehne · II Dreifachlauf: 3 Bolzen im Fächer ±14° · III Bolzenhagel: Trommel Ø 0,20 mit 6 Kammer-Punkten statt Kasten, dreht je Schuss um 60° |
| Dampfmörser (A Sprengkraft, B Taktik) | von oben: Kupferring, Loch `THEME.ink`, Mündung 0,12 | I Große Ladung: Loch Ø +20 % · II Splitter: 4 Messing-Bänder quer über den Ring (45°, 2 px) · III Großkaliber: Ring Ø 0,56, Messing-Kranz 3 px an der Mündung, Rückstoß: Ring Skala 0,94 für 120 ms je Schuss | I Rauch: Kessel Ø 0,14 `#5b6068` hinten links, je Schuss ein Wölkchen (C3-Regeln) · II Haftminen: 3 Minen Ø 0,08 auf dem Sockelrand, Messing mit dunklem Kern · III Sperrfeuer: Zwilling (wie heute) |
| Flammenwerfer (A Glut, B Druck) | kurze Düse, Tank hinten Ø 0,16 Kupfer | I Langes Brennen: Tank Ø 0,20 · II Brandpfütze: zweiter Tank daneben · III Inferno: Tanks glühen `#f08a3c` (0,5 ↔ 0,8 in 1,2 s, nur wenn Munition da ist), dauernde Zündflamme Ø 0,06 `#ffd36b` an der Düse | I Hochdruck: Manometer Ø 0,10 `#f1ede4` mit Zeiger am Tank · II Panzerbrecher: Düse 0,40 lang, 0,06 schmal, Messing-Spitze · III Feuerwalze: Doppeldüse (2 parallel, Abstand 0,10) |
| Tesla-Spule (A Kette, B Überladung; dreht nicht) | Spule Ø 0,30 mit 3 Windungen Kupfer, Kugel Messing Ø 0,14 in der Mitte | I Weiter Sprung: Kugel Ø 0,18 · II Kettenreaktion: 2 Neben-Kugeln Ø 0,08 auf dem Spulenrand · III Gewitterturm: 3 Neben-Kugeln im Dreieck, alle 2,5 s ein Funkenbogen zwischen zweien, `#e6f0ff` 1,5 px, 150 ms | I Betäubung: Ring-Kondensator 2 px Eisen `#b8bcc4` um die Spule · II Schildbrecher: Gabel aus 2 Zinken 0,14 zum nächsten Gegner · III Überlast-Puls: Kondensator-Ring wächst je Puls von Ø 0,40 auf 0,50 (300 ms) |

- **Grenze:** Keine Waffe ragt mehr als 0,50 Felder über die Turmmitte hinaus (Nachbarfelder bleiben lesbar). Kein Teil in Rot oder Violett (Rot = Gefahr, Violett = Netz-Gegner).
- Mündungsblitz und Treffer folgen in Kapitel F. Bis dahin gilt „Bewegung (dezent)“ unten.

**D3 Neue Türme E und F (SL-053).** Die **Sockelform** unterscheidet die Turmart auf einen Blick, nicht die Farbe: rund = die vier Türme aus Kapitel I, **Sechseck** = Turm E (Kapitel II), **Quadrat mit Radius 0,12** = Turm F (Kapitel III).
Gleiche Stufen-Regel wie D1 (Ring, dann Zähne an den Kanten, dann Signallampe). Waffe: eine Grundform und ein Detail; Pfad A = größer oder länger, Pfad B = mehr Teile.
Die Farbe des Guts, das der Turm verschießt, erscheint als ein Akzent an der Waffe (Lesbarkeit der Kette: Spulen `#e0a06a` → Turm mit Spulen-Akzent).

**D4 Veteranen-Rang.** **Schärfung (Art):** Winkel statt Stern. Grund: Sterne bewerten in der Kampagne die Karte (★ Sieg, ★ 15 ♥, ★ Herausforderung) – ein Stern am Turm wäre ein zweiter Sinn für dasselbe Zeichen.
- Rang 1–3 = 1–3 Winkel (Chevron, Spitze nach oben) links am Sockel, Mitte 0,46 links der Turmmitte, von unten nach oben gestapelt. Winkel 0,16 breit, 0,06 hoch, Abstand 0,05, Linie 2,5 px Messing `#d4a24c`, Kontur 1 px `#1a1f1c`. Rang 3: der oberste Winkel in Hellmessing `#ffd36b`.
- Mindestens 10 px auf dem Bildschirm; unter Zoom 0,7 keine Winkel. Der Fortschritt zum nächsten Rang steht nur im Turm-Panel (Balken), nie auf der Karte.
- Rang-Aufstieg: Ring `#d4a24c` von Ø 0,5 auf 0,9 Felder in 0,8 s, Deckkraft 0,6 → 0, dazu das Wort „Rang II“ wie „bereit“ (gleiche Größe und Dauer). Höchstens ein Aufstieg-Effekt gleichzeitig je Bildschirm, weitere ohne Effekt.
- Abriss eines Veteranen: Die Abriss-Bestätigung zeigt die Winkel und „Rang geht verloren“ (Abriss tut sichtbar weh).

**D5 Verbund-Bonus.** Zwei benachbarte Türme derselben Kette (auch diagonal) mit aktivem Bonus: eine **Messing-Klammer** von Sockelrand zu Sockelrand, Linie 3 px `#d4a24c` @ 0,55, zwei Nieten Ø 0,05 `#f1ede4` @ 0,6. Ebene 6 (unter den Sockeln, über den Wegen). Kein Puls, kein Leuchten.
- Vorher sichtbar: Der Bau-Geist zeigt die Klammern, die entstehen würden, gestrichelt (4/4 px), dazu die Zahl des Bonus im Bestätigungs-Chip.
- **Grenze:** höchstens eine Klammer je Paar, höchstens 4 Klammern je Turm. Bei mehr als 12 Klammern im Bild: Deckkraft 0,35.

**Zielbild:** `ref-tower-crossbow-tiers.png` (04.12., nach dem Bau am 05.12. entfernt). Bei Widerspruch gilt der Text.

### E1. Netz-Gegner (vorgezogen für SL-052)

**Regel: Violett greift das Netz an.** Körper `#8e6bb8`, Kern `#e2d1f2`, Kontur `#2a1f38`. Kein anderer Gegner und kein HUD-Element nutzt Violett.
Jeder Netz-Gegner zeigt sein Ziel, bevor er es erreicht (die Gegenmaßnahme ist sichtbar).
- **Saboteur:** spitzes Dreieck, Spitze in Laufrichtung, 0,56 × 0,44 Felder; vorn eine Zange aus 2 Haken (2 px, Kern-Farbe). Verlässt er den Pfad, zeigt eine gepunktete Linie `#a27bc9` @ 0,5 zu seiner Ziel-Strecke. Am Ziel: Zange schließt 4× je Sekunde, Funken `#ffd36b`; danach „Gekappt“ (C1).
- **Sappeur:** flacher Halbkreis 0,72 Felder breit (breiter als der Panzerkäfer, gerade Seite vorn), vorn ein Bohrkegel (Dreieck 0,2 Felder) mit 3 Rillen, die 3× je Sekunde durchlaufen. Ziel-Depot: gestrichelter violetter Ring um das Depot, solange er unterwegs ist. Am Depot: Lichtkreis des Depots auf 50 %, Lastbalken grau.
- **Störsender:** Kreis 0,56 Felder mit senkrechter Antenne (0,3 Felder, Kugel in Kern-Farbe oben). Sendet einen Ring `#a27bc9` von 0 bis zum Wirkradius in 1,4 s, Deckkraft 0,30 → 0; immer nur ein Ring je Sender. **Grenze:** mehr als 4 Störsender im Bild → nur die 4 nächsten zum HQ senden sichtbare Ringe.

### E2. Alle Gegner – Silhouetten (Art, 04.12., 07:40)

**Regel: Die Umrisslinie allein nennt den Gegner.** Farbe ist nur die zweite Hilfe (iPad im Sonnenlicht, Farbschwäche).
**Prüfung:** Screenshot bei Zoom 1 mit allen Gegnern nebeneinander (`?dev`-Szene), dann alle Formen schwarz füllen. Ein Tester nennt jeden Gegner richtig.
Befund 04.12. (Kohlental W8, Vorposten W9): Die Läufer-Kolonne ist gut lesbar. Läufer, Schildträger und Heiler sind aber alle „Kreis mit Detail“ – bei Zoom 1 (Körper ≈ 26 px) trennt nur die Farbe.
**Familien:** Erdgegner warm (Rot, Rost, Bernstein). Netz-Gegner violett (E1). Bosse dunkles Metall mit rotem Auge. Gegner ändern ihre Farbe in keinem Biom (Wiedererkennung).
Alle Gegner: Kontur `#1a1f1c` 1,5 px (trennt sie auch vom hellen Schneerand in Kapitel III). Schatten wie A, aber nur bei Bossen und Fliegern (sonst zu unruhig in Kolonnen).
Maße = Außenmaß in Feldern. Farben = bestehende Werte in `THEME.enemies` (bleiben). „Vorn“ = Laufrichtung; der Körper dreht mit der Laufrichtung, das Detail bleibt vorn.

| Gegner | Grundform (eindeutig) | Ein Detail | Bewegung | Grenze |
|---|---|---|---|---|
| Läufer | **Kreis** Ø 0,56 | 2 Beinchen hinten (Striche 0,12 lang, 2 px), Kern Ø 0,22 leicht vorn | Beine wechseln 4× je s | – |
| Schwarm | **Tropfen** 0,34 × 0,26, Spitze hinten | 2 Flügel-Ellipsen 0,14 × 0,08 (`wing`) | Flügel 10× je s | ab 30 Schwärmen im Bild Flügel ruhig |
| Panzerkäfer | **Halbkreis**, 0,66 breit, Rundung vorn, gerade Seite hinten | 3 Panzerlinien quer (`plate`, 1,5 px), 6 Beinchen | Beine 3× je s | – |
| Flieger | **Raute** 0,54 × 0,40 | Propeller-Scheibe Ø 0,30 @ 0,3 über dem Körper | Scheibe dreht; Bodenschatten (+0,25 \| +0,30) @ 0,25 zeigt „fliegt über alles“ | – |
| Schildträger | **Kreis mit Bogen**: Läufer-Körper Ø 0,52 + Schild-Bogen vorn, 120°, 0,10 dick, Abstand 0,04 | Schild in `THEME.shieldRing`, Deckkraft = Anteil der Schild-LP (min. 0,3) | Schild bricht: 4 Splitter in Schildfarbe, 250 ms | – |
| Heiler | **Quadrat** 0,50 mit Radius 0,12 (neu: nicht mehr Kreis) | grünes Kreuz `#7fbf9a`, 0,26, 3 px | je Heilung ein Ring `#7fbf9a` 0 → Heilradius, 0,6 s, Deckkraft 0,3 → 0 | höchstens 3 Heil-Ringe zugleich im Bild |
| Koloss (Boss) | **Kuppel** Ø 1,24 | 6 Nieten am Rand, rotes Auge vorn Ø 0,18 mit Schein Ø 0,4 @ 0,2 | Schritt: Skala 1 ↔ 1,03 mit 1,2 Hz | – |
| Leviathan (Boss) | **Kuppel mit Kamm** Ø 1,56 | Messing-Kamm, 3 Zacken 0,16 hoch, quer zur Laufrichtung; Auge wie Koloss | wie Koloss, 0,9 Hz | – |
| Saboteur, Sappeur, Störsender | siehe E1 (Dreieck, flacher Halbkreis mit Bohrer, Kreis mit Antenne) | | | |

- **Größen-Leiter (immer gleich):** Schwarm < Läufer ≈ Schildträger ≈ Heiler ≈ Netz-Gegner < Panzerkäfer < Koloss < Leviathan. Größer heißt immer: mehr LP.
- **Mindestgröße:** Kein Gegner unter 12 px auf dem Bildschirm. Unter Zoom 0,6 entfallen Beine, Flügel und Nieten; Grundform und Farbe bleiben.
- **Treffer und Tod:** bis Kapitel F gilt „Bewegung (dezent)“ (Blitz 80 ms, 6–8 Zerfall-Teile, 300 ms). Zerfall-Teile zählen ins Unruhe-Budget (A 4).
- **Lebensbalken:** nur bei Schaden, 0,5 Felder breit, 3 px, 0,12 über dem Körper; Bosse 1,0 Felder breit, 4 px. Füllung `#e5604f`, Grund `#000000` @ 0,5.
- **Zielbild:** `ref-enemy-silhouettes.png` (04.12., nach dem Bau am 05.12. entfernt). Gut getroffen: Größen-Leiter, Farben, Netz-Gegner. Panzerkäfer, Flieger und Bosse stehen dort in Seitenansicht – im Spiel von oben nach der Tabelle; übernimm nur Umriss-Idee und Farben. Bei Widerspruch gilt der Text.

### H1. Kapitel in der Kampagne (Art, 04.12., 07:40)

Befund 04.12.: Die Kampagne ist eine schlichte Liste. Kapitel I hat keine Überschrift, Kapitel II nur eine Textzeile. Die drei Kapitel-Titelbilder (`assets/chapter-*.png`, 03.12.) sind fertig, aber nirgends im Spiel.
**Ziel:** Jedes Kapitel wirkt wie eine eigene Welt, bevor der Spieler die erste Karte antippt.

**Kapitel-Kopf** (DOM in `ui.js`, über den Karten-Karten jedes Kapitels, auch über Kapitel I):
- Fläche: volle Breite der Liste, **160 px hoch**, Radius wie die Karten-Karten, Rand 1 px `#2c342f`.
- Bild: das Kapitel-Titelbild als `background-image`, `background-size: cover`, `background-position: 72% 58%` (das Motiv liegt rechts; links ist das Bild leer). Darüber ein Verlauf von links: Panel-Farbe `#161b18` @ 0,95 bei 0 % → @ 0 bei 55 %.
- Text links, senkrecht mittig, 24 px Innenabstand: Zeile 1 „KAPITEL I“ 12 px, Versalien, Messing `#d4a24c`, Sperrung 0,08 em. Zeile 2 Name 24 px, fett, `#f1ede4` („Kohlerevier“, „Küste und Gebirge“, „Winterfront“). Zeile 3 „★ 4 / 15 · 5 Karten“ 14 px, `#f1ede4` @ 0,7.
- **Gesperrt:** Bild mit `filter: grayscale(0.6) brightness(0.55)`, Zeile 3 „🔒 Gewinne zuerst Eisenkessel“. Kapitel III ohne Karten: Kopf gesperrt, Zeile 3 „Kommt bald“, keine Karten-Karten darunter.
- **Laden:** Das Bild lädt erst, wenn die Kampagne öffnet (`loading="lazy"`, je Bild ≈ 2 MB). Fehlt es oder lädt es noch: Fläche in der Boden-Farbe des Bioms (B) mit dem gleichen Verlauf – nie ein leerer oder weißer Kasten.
- **Grenze:** Der Kopf ist nicht antippbar (keine Aktion, kein Hover). Keine Animation außer einem Einblenden des Bilds in 300 ms.

**Karten-Karte im Biom:** Der Karten-Plan (Vorschaubild links, `THEME.plan`) nimmt für Boden, Wald und Wasser die Biom-Werte (B) der Karte; Pfad, HQ und Tore bleiben wie heute. So sieht man schon in der Liste, dass Karte 7 an der Küste liegt.

**Prüfung:** Screenshot Kampagne 1180 × 820, Deutsch: Kapitel I mit Kopf und Bild ist ohne Scrollen sichtbar, der Kopf von Kapitel II erscheint nach einmal Wischen; kein Text liegt über dem hellen Teil des Bilds.

**Stand v0.162.0 (SL-Lead, SLC-022 Scheibe 2):** Die Liste ist durch das Feldzug-Netz ersetzt (Art-Vorschlag 05.12., 07:40 in `CO_CEO.md`): drei Kapitel-Felder nebeneinander mit dem Titelbild (Deckkraft 0,55, Schleier `#0c0f0d` @ 0,55), Name oben links im Feld, jede Karte ein Messing-Ring aus I3 (gewonnen = Lampe an im Netzlicht des Kapitels, offen = Lampe aus, gesperrt = Schloss, Deckkraft 0,5). Lieferwege durchgehend, Wege ohne Lieferung gestrichelt, Lieferung zur gewählten Karte in Kettenfarbe mit Pfeil, die gewählte mit drei Frachtpunkten. Alle Werte in `THEME.campaignNet` – **H2 darf sie frei ändern.** Für die Felder liegen die Titelbilder verkleinert im Repo: `assets/chapter-*-net.webp` (768 × 512, WebP 72 %, je 10–23 kB, aus den PNGs vom 03.12. skaliert); die PNGs bleiben die Quelle.

### H2. Feldzug-Karte und Hauptmenü (Art, 05.12., 13:37)

Befund v0.163.0 (Kampagne mit 7 gewonnenen Karten, 1180 × 820, Deutsch): Das Netz ist 932 × 292 px groß – 28 % des Bildschirms. Das Fenster hat je 100 px Rand, Detail, Schwierigkeit und Knöpfe nehmen den Rest. Gewonnene und offene Wege sind beide dünne Linien; in Kapitel II und III ist alles gestrichelt, Fortschritt sieht man nur an den Sternen. Die Lampen der gewonnenen Karten sind 8 px klein, ihr Schein ist kaum sichtbar. Im Kapitel-I-Bild liegen Schornstein und Lok hinter Eisenkessel und Rostfluss. Das Hauptmenü zeigt die Partie im Hintergrund – meist Kohlental, dunkel und grau (B4).
**Ziel:** Der Feldzug ist eine Modellbahn-Platte. Jeder Sieg baut ein Stück Gleis. Der Spieler sieht auf einen Blick: fertig (Gleis und Lampe), als Nächstes (Fahne), gesperrt (Schloss). Werte in `THEME.campaignNet`.

**H2.1 Vollbild.** Die Kampagne öffnet als Vollbild, nicht als Fenster.
- Kopf 56 px: links „‹ Menü“ (Tap-Ziel 44 px), Mitte „Feldzug“ 20 px fett `#f1ede4`, rechts „★ 17 / 45“ 16 px Messing `#d4a24c`.
- Netz-Bühne: volle Breite, Höhe = Bildschirm − Kopf − Startleiste (1180 × 820: 1180 × 520 px; 1366 × 1024: 1366 × 724 px). Drei Felder je ⅓, Naht wie heute.
- Startleiste unten, höchstens 244 px, `#161b18` @ 0,96, Rand oben 1 px `#2c342f`, Radius oben 16 px. Zeile 1 (96 px): Plan 150 × 90 px, Name 22 px fett + „Karte 8“, Beschreibung höchstens 2 Zeilen 14 px, rechts Sterne und Herausforderung. Zeile 2 (56 px): links Schwierigkeit als Segment (3 × 140 px), dann Chip „Lieferung“ und Chip „Erschwernisse“ (öffnen die heutigen Fenster), rechts „Start“ ≥ 300 px, primär.
- Ring-Größe bleibt 52 px. Die Knoten-Lagen (`CONFIG.campaignNet.view`) skalieren mit der Bühne.

**H2.2 Bild und Namen.**
- Titelbild im Feld @ 0,40 (heute 0,55); gesperrt @ 0,22 mit `grayscale(0.6)` wie heute. Neu je Feld eine Vignette: radial, Rand `#0c0f0d` @ 0,5, Mitte @ 0.
- Namen 14 px fett `#f1ede4` (gewählt 15 px Messing) mit Kontur `#0c0f0d` @ 0,85, 4 px, `lineJoin: round` (erst `strokeText`, dann `fillText`). Sterne 11 px darunter. Löst auch den POLISH-Befund „Lieferpfeil auf dem Namen“.
- **Grenze:** Unter einem Ring oder Namen liegt kein Bild-Detail heller als L* 60. Ist es heller: Bild dunkler, Knoten nicht verschieben.

**H2.3 Wege wachsen auch im Feldzug** (wie C: Pfad → Gleis). Linien enden am Ringrand (I3), nie in der Mitte, nie über einem Namen.
| Zustand | Aussehen |
|---|---|
| gesperrt (kein Ende gewonnen) | Punktlinie `#f1ede4` @ 0,18, Punkt 2 px, Abstand 8 px |
| offen (ein Ende gewonnen) | Pfad gestrichelt wie heute: `#f1ede4` @ 0,28, 2 px, Strich 6 / Lücke 7 |
| gewonnen (beide Enden gewonnen) | **Gleis:** 2 Schienen Messing `#d4a24c` @ 0,85, je 1,5 px, Abstand 5 px. Schwellen `#5a4632` 7 × 2 px quer, alle 9 px, unter den Schienen |
| Lieferung zur gewählten Karte | dazu ein Band in Gutfarbe 3 px zwischen den Schienen @ 0,85, Pfeil 9 px am Zielring |
| gewählte Lieferung | dazu **ein Zug** statt der 3 Frachtpunkte: Lok Kupfer `#c8743c` 12 × 8 px, Radius 2, Schornstein-Punkt Ø 3 px `#1a1f1c`; 2 Wagen 9 × 7 px in Gutfarbe, Lücke 2 px. Fährt in 3,0 s vom Quell- zum Zielring (ease-in-out), hält 0,8 s (Zielring: Schein @ 0,26 wie I3), dann von vorn |
- **Kapitelgrenze:** Der Weg über die Naht (Eisenkessel → Bergpass, Hafenfestung → Frostsee) läuft durch ein **Tunnelportal** auf der Naht: Halbbogen 14 × 10 px `#3a4049`, Kontur Messing 1,5 px; 6 px links und rechts davon keine Schienen.
- **Gleis wächst:** Nach einem Sieg zeichnet das nächste Öffnen den neuen Weg in 0,8 s vom gewonnenen Ring aus zum Gleis (einmal, dann statisch).
- Gleise gelten in allen drei Kapiteln, auch ohne Lieferung – sie zeigen Fortschritt.
- **Bausätze (v0.164.0):** Ist die Lieferung ein Gebäude oder eine Forschung, tragen Band und Wagen die Kettenfarbe des Gebäudes (I2), Forschung `THEME.research`, sonst Messing.
- **Grenze:** höchstens 1 Zug gleichzeitig; Gleise nie heller als die Ringe; reduzierte Bewegung (`prefers-reduced-motion` oder Einstellung): Zug steht bei 60 % des Weges, Gleis erscheint ohne Wachsen.

**H2.4 Ringe** (wie I3, größer, weil statisch):
- Gewonnen: Lampe Ø 16 px im Biom-Licht (I `#ffd9a0` · II `#e6f0ff` · III `#ffc87a`), Schein Ø 96 px @ 0,32, radial. Scheine addieren sich höchstens bis @ 0,40.
- **3 Sterne:** zweiter Ring Ø 62 px, 1,5 px Messing @ 0,7 (wie Depot II). Fertige Karten erkennt man ohne die Sterne zu lesen.
- Frei, nicht gewonnen: Lampe aus `#3a2d20`. Die **nächste Karte** (wie „Nächste Karte“ im Menü) trägt die Messing-Fahne des HQ, 10 × 7 px an einem Mast 14 px, oben rechts am Ring.
- Gesperrt: wie heute (Schloss, @ 0,5). Gewählt: Ring 1,15×, Name Messing, kein Pulsieren.

**H2.5 Hauptmenü-Bühne.**
- Hintergrund: das Titelbild des Kapitels der nächsten Karte (läuft eine Partie: ihr Kapitel), volle Fläche, `cover`, `background-position: 70% 55%`. Die Menü-Spalte links liegt auf einem Verlauf `#0c0f0d` @ 0,92 bei 0 → @ 0 bei 58 % der Breite. Die Bilder sind links zu 40 % ruhig – das passt.
- Datei: `assets/chapter-*-menu.webp`, 1536 × 1024, WebP 75 %, je ≤ 150 kB, aus den PNGs skaliert (wie `-net.webp`). Nie das 2-MB-PNG im Menü laden.
- Bewegung: Einblenden 400 ms, danach langsame Fahrt Skalierung 1,00 → 1,04 in 40 s, hin und zurück. Reduzierte Bewegung: keine Fahrt.
- Die laufende Partie zeigt der Knopf „Weiterspielen“: Plan der Karte 72 × 44 px links im Knopf + „Welle 9 / 15“.
- Ersetzt die Kamera-Fahrt über die Partie (SL-020) – auch weniger Last im Menü.
- **Grenze:** Menütext auf dem Verlauf hat Kontrast ≥ 7 : 1; das Bild hat keine Schrift und kein Logo.

**Stand v0.167.0 (SL-Lead):** H2.1–H2.5 gebaut. Werte in `THEME.campaignNet` (H2.1–H2.4) und CSS `.title-stage`/`.title-shade` (H2.5). Menübilder `assets/chapter-*-menu.webp` (1536 × 1024, WebP 75 %, 30–67 kB) aus den PNGs vom 03.12. skaliert; die PNGs bleiben die Quelle. Abweichung: Startleiste 189 px statt 244 px (Netz damit 590 px hoch); Verlauf 0,92 → 0,80 bei 32 % → 0 bei 58 %, damit die Knöpfe rechts noch Kontrast haben. Prüfbild: `tests/shot-campaign.mjs`.
**Prüfung H2:** Screenshot Kampagne 1180 × 820 mit 7 gewonnenen Karten: Netz ≥ 60 % der Höhe. Ein Tester zeigt ohne Text: fertig (Gleis, Lampe, 3 Sterne = Doppelring), nächste Karte (Fahne), gesperrt. Kein Name wird von einer Linie gekreuzt. Hauptmenü: Kapitelbild rechts, Menütext lesbar, kein Ruckeln.
**Reihenfolge für den Lead:** H2.1 Vollbild → H2.3 Gleise und Zug → H2.4 Ringe → H2.2 Namen → H2.5 Menü. Je Schritt ein Screenshot.

### H3. Ende-Bildschirm: Sieg, Niederlage und Sterne (Art, 05.12., 19:37)

Befund v0.174.0 (Eisenkessel Sieg, Normal, 2 Sterne, 1180 × 820): Das Fenster (940 × 670 px) ist ein Bericht – 4 Kacheln, Balken, Diagramm, 5 Knöpfe. Die Sterne stehen als 16-px-Zeichen in einer Textzeile; ein verfehlter Stern ist grauer Text. Sieg und Niederlage sehen bis auf die Titelfarbe gleich aus. Der Sieg im Eisenkessel beendet Kapitel I, aber das Fenster sieht aus wie nach jeder Karte. Die Karte dahinter ist schwarz verschwommen – vom eigenen Netz sieht man nichts.
**Ziel:** Erst das Gefühl (≤ 2 s), dann der Bericht. **Sieg = das Netz leuchtet, die Sterne rasten ein. Niederlage = das Licht geht aus.** Werte in `THEME.endScreen`, Zeiten in `CONFIG.anim.end`.

**H3.1 Bühne oben im Fenster** (ersetzt Kopfzeile, Sterne-Zeile und „Sterne auf dieser Karte“ – spart ≈ 90 px):
- Band 150 px hoch, volle Fensterbreite, Radius oben wie das Fenster. Bild: `assets/chapter-N-*-menu.webp` des Kapitels der Karte, `cover`, `background-position: 70% 55%`, Deckkraft 0,55. Darüber Verlauf `#161b18` @ 0,95 links → @ 0 bei 55 % der Breite.
- Links auf dem Verlauf: Titel wie heute („Sieg!“ 34 px fett Messing `#d4a24c`, Niederlage 34 px fett `#e5604f`), darunter Karte · Schwierigkeit · Welle 14 px `#f1ede4` @ 0,75, darunter der Satz zur Karte (heute unter den Sternen).
- Rechts: **3 Stern-Plätze** je 44 px, Abstand 18 px, darunter je 11 px „Sieg“ · „Leben“ · „Herausforderung“ (Herausforderung mit Ring wie in der Kampagne). Gewonnen: gefüllt Messing `#d4a24c`, Kontur `#1a1f1c` 1,5 px, Schein Ø 72 px `#ffd9a0` @ 0,25. Neu gewonnen: „neu“-Chip wie heute, unter der Unterschrift. Verfehlt: nur Kontur 2 px `#f1ede4` @ 0,25, Unterschrift durchgestrichen. Der Grund des Fehlens („Höchstens 8 Türme“) steht beim Tippen auf den Stern als Zeile darunter.
- TP-Knopf („+2 TP verteilen ›“) rechts unter den Sternen, nicht mehr in eigener Zeile.
- **Niederlage:** Bild `grayscale(0.75) brightness(0.65)`; unten am Band eine Linie 2 px `#e5604f` @ 0,6. Die Stern-Plätze zeigen leer, welche Sterne die Karte hat (Spieler sieht, was offen bleibt). Darunter direkt „Wo es brach“ (heute `.end-breach`).

**H3.2 Ablauf (Bewegung, einmal je Fenster):**
| Zeit | Sieg | Niederlage |
|---|---|---|
| 0–250 ms | Fenster: Einblenden + Skala 0,96 → 1 | gleich |
| 250–600 ms | Bild der Bühne blendet von @ 0 auf 0,55 | Bild blendet auf 0,55 und wird dabei grau (`grayscale` 0 → 0,75) |
| ab 400 ms, je Stern +350 ms | Stern rastet ein: Skala 0,6 → 1,12 → 1,0 (300 ms, ease-out), beim Einrasten 6 Funken `#ffd36b` (wie F, 250 ms, Weg 0,5 × Sterngröße) | – |
| verfehlter Stern | Kontur blendet ein (200 ms), kein Funke | alle Plätze: Kontur blendet ein |
| danach | Bericht darunter blendet ein (200 ms) | gleich |
- **Grenze:** Alle Bewegung endet nach 2,0 s; danach steht das Fenster still. Höchstens 18 Funken. Kein Pulsieren, kein Glitzern in Schleife. Reduzierte Bewegung: alles sofort im Endzustand. Ein Tap irgendwo im Fenster überspringt den Ablauf.

**H3.3 Kapitel gewonnen** (letzte Karte eines Kapitels zum ersten Mal gewonnen – Eisenkessel, Hafenfestung, Polarnacht):
- Bühne 240 px statt 150 px. Bild `assets/chapter-N-won.webp` (aus `chapter-1-won.png` usw., bestellt 05.12., 1536 × 1024 → WebP 75 %, ≤ 150 kB wie `-menu.webp`). Fehlt das Bild: Menübild. **Bilder geprüft (05.12., 19:50):** alle drei gut – Netz voll beleuchtet, Fahne am HQ, linke Hälfte ruhig; Kapitel III hat das stärkste Licht. Etwas mehr Gebäude als die Titelbilder – auf der Bühne mit Verlauf unkritisch.
- Titel „Kapitel I gewonnen“ 30 px Messing, darunter „Sieg! Eisenkessel · Normal“ 14 px. Sterne wie H3.1.
- Zusätzlich zum Ablauf H3.2: Bild fährt Skala 1,06 → 1,00 in 1,6 s (ease-out). Nur beim ersten Sieg; danach normales Band.
- **Grenze:** Text auf dem Bild hat Kontrast ≥ 4,5 : 1 (Verlauf links verstärken, nicht das Bild aufhellen).

**H3.4 Bericht** (Inhalt bleibt wie v0.174.0): Leben-Diagramm bei Sieg in Messing `#d4a24c` statt grün (grün = Netz/Labor in der Gold-Leiste daneben – zwei Bedeutungen). Fenster ≤ 92 % der Bildschirmhöhe, kein Scrollen bei 1180 × 820 (die Bühne bezahlt sich durch die entfallene Sterne-Zeile).

**Prüfung H3:** Screenshots 1180 × 820 nach 2,5 s: Eisenkessel Sieg mit 2 Sternen, Kohlental Niederlage W8. Ein Tester sagt ohne Text in 1 s „gewonnen“ bzw. „verloren“ und zählt die Sterne richtig. Fenster scrollt nicht. Text auf der Bühne ≥ 4,5 : 1.
**Reihenfolge für den Lead:** H3.1 Bühne + Stern-Plätze → H3.2 Ablauf → H3.3 Kapitel gewonnen (sobald die Bilder da sind) → H3.4. Je Schritt ein Screenshot.

### E3. Boss-Auftritt (Art, 05.12., 19:37)

Befund v0.174.0 (Eisenkessel W15, Zoom 1 und 1,8): Der Leviathan ist eine flache graue Scheibe (`#4f5560`) mit Messing-Nieten und **einem** Dreieck vorn – er liest sich wie ein Knopf, nicht wie eine Gefahr. Auf dem dunklen Pfad trennt ihn nur die Kontur; ein Schatten ist kaum zu sehen. Der Kamm hat nicht die 3 Zacken aus E2. Der Koloss (`#8c4a3c` mit weißen Bögen) sieht aus wie ein großer Läufer. Der Auftritt ist nur die Textkarte oben; auf der Karte passiert nichts. Bei Zoom 1 im Gewimmel von 20 Läufern findet man den Boss nicht schnell, und seine LP sieht man erst bei Schaden.
**Ziel:** Der Boss ist ein Ereignis. Man **spürt sein Kommen, findet ihn sofort und sieht seine LP ohne Tippen.** Gilt für Koloss und Leviathan in Kampagne, Tagesbefehl und Endlos. Werte in `THEME.boss`, Zeiten in `CONFIG.anim.boss`.

**E3.1 Boss-Leiste im HUD** (Ebene HUD, oben Mitte unter der Wellen-Leiste, 8 px Abstand):
- Solange ein Boss auf der Karte lebt: Leiste 360 × 32 px, `#161b18` @ 0,92, Rand 1 px `#e5604f` @ 0,6, Radius 10 px. Links Kuppel-Icon 22 px (wie `enemyIcon`), Name 13 px fett `#f1ede4`, rechts Chip „Panzerung 4“. Darunter LP-Balken 330 × 6 px, Füllung `#e5604f`, Grund `#000000` @ 0,5; Schaden der letzten 0,6 s als heller Rest `#f2a08f`, der dann nachläuft.
- Mehrere Bosse: je Boss ein Balken, höchstens 3, gestapelt mit 4 px Abstand (die Leiste wächst nach unten).
- Tap auf die Leiste: Kamera fährt in 400 ms zum Boss (wie „Vordersten zeigen“).
- Die Boss-Karte (4 s, SL-025) steht an derselben Stelle und **schrumpft in 300 ms zur Leiste** – Karte und Leiste sind ein Element.
- Fällt der Boss: Balken leert sich, Leiste blendet in 400 ms aus, dabei Name durchgestrichen. Tap-Ziel ≥ 44 px (ganze Leiste).

**E3.2 Ankündigung und Eintritt** (auf der Karte):
- **Welle mit Boss startet:** Das Tor-Schild der Front, an der er kommt, trägt rechts ein Kuppel-Icon 16 px und pulst 2× (Rand `#e5604f` 2 → 4 px, je 600 ms). Gilt auch in der Wellen-Vorschau.
- **Boss betritt die Karte:** Staubring am Tor: Ring 0,6 → 2,2 Felder, 600 ms, Pfadfarbe des Bioms aufgehellt (+12 L*) @ 0,5 → 0, 4 px (Ring-Helfer aus `fxview.js`). Dazu einmal eine Rand-Vignette `#e5604f` @ 0,10, 80 px breit, 1,2 s ein und aus.
- **Boss außerhalb des Bildes:** Am Bildschirmrand ein Zeiger: Kreis 32 px `#161b18` mit Rand 2 px `#e5604f`, Kuppel-Icon 18 px, kleiner Pfeil 8 px zum Boss. Tap = Kamera fährt hin. Höchstens 1 Zeiger je Boss.
- **Grenze:** Kein Kamera-Wackeln, kein automatisches Kamera-Fahren. Vignette höchstens 1× je Welle, Deckkraft ≤ 0,12.

**E3.3 Körper** (ergänzt E2, Ebene 10; Grundformen bleiben):
- **Schwerer Schatten:** Ellipse +0,10 | +0,16 Felder, 1,1 × Körper, `#000000` @ 0,35 (stärker als Gebäude-Schatten, A). Er macht den Boss „schwer“.
- **Metall-Rand:** Koloss 2 px Kupfer `#c8743c`, Leviathan 3 px Messing `#d4a24c`, außen an der Kontur `#1a1f1c`. Nur Bosse haben einen Metall-Rand – daran findet man sie im Gewimmel.
- **Leviathan-Kamm wie E2:** 3 Zacken je 0,16 Felder hoch, quer zur Laufrichtung, Messing, mittig auf der Kuppel (heute ein Dreieck vorn). Das Auge bleibt vorn.
- **Koloss:** Körper bleibt warm (Familie Erdgegner); die weißen Bögen werden 3 Panzerplatten `#c9cdd2` 1,5 px quer wie beim Panzerkäfer, nur größer – so liest er sich als „großer Käfer“, nicht als „großer Läufer“.
- **Auge:** Schein Ø 0,4 pulst mit dem Schritt (E2): @ 0,20 ↔ 0,35.
- **Dampf:** Koloss alle 0,8 s ein Wölkchen hinten (F1, weiß, 0,25 Felder, @ 0,30, 0,9 s). Leviathan alle 0,6 s abwechselnd links und rechts hinten, Rauch `#2a2a2a` @ 0,35, 1,1 s.
- **Spur:** alle 0,5 Felder ein Paar Abdrücke (Ellipsen 0,14 × 0,08 Felder, Abstand 0,5 × Körper quer), `#000000` @ 0,18 → 0 in 4 s, unter den Gegnern (Ebene 2½, nicht im Cache). Höchstens 24 Abdrücke je Boss.
- **Grenze:** Je Boss höchstens 2 Dampfwölkchen gleichzeitig (zählen ins Unruhe-Budget A 4, fallen aber vor anderem Rauch nie weg). Abdrücke zählen nicht (Boden). Unter Zoom 0,6: keine Abdrücke, kein Dampf; Rand und Schatten bleiben.

**E3.4 Tod** (F3 bleibt: 3 Zahnräder, Messing-Ring): Dazu ein Brandfleck Ø 1,2 Felder für 6 s (zählt in die 8 Brandflecken aus F). Die freigelassenen Schwärme erscheinen aus der Kuppel heraus (Start im Körperradius verteilt, nicht alle auf einem Punkt). Die Leiste (E3.1) zeigt „besiegt“.

**Prüfung E3:** Screenshot Eisenkessel W15, Zoom 1, mit Koloss und Leviathan im Bild: Ein Tester zeigt beide Bosse in < 1 s; die Leiste zeigt beide LP ohne Tippen. Alle Formen schwarz gefüllt: Koloss (Kuppel mit Platten) und Leviathan (Kuppel mit Kamm) sind trennbar. Kein Effekt verdeckt ein Tor-Schild.
**Reihenfolge für den Lead:** E3.1 Leiste → E3.3 Schatten, Rand, Kamm → E3.2 Ankündigung und Zeiger → E3.3 Dampf und Spur → E3.4. Je Schritt ein Screenshot.

### F. Effekte, Geschosse und Treffer (Art, 04.12., 14:00)

**Regel: Jeder Effekt verbindet Ursache und Wirkung** – Mündung → Geschoss → Treffer am Gegner. Der Spieler sieht, *welcher* Turm *wen* trifft. Ersetzt „Bewegung (dezent)“ unten bei Treffer und Tod.
**Die Gegner sind Uhrwerk-Automaten:** Treffer geben Funken, nicht Blut; beim Tod springt ein Zahnrad heraus. Das ist das Wiedererkennungs-Bild der Kämpfe.
Befund 04.12. (Hafenfestung W12, Zoom 2,2): Rauch erscheint als graue Scheiben mit harter Kante (≈ 0,45 Felder) und liest sich wie Kugeln. Ein Ausbau zeigt nur den „Pop“.
Ebene 9 (Rauch, Funken) und 10 (Geschosse, Treffer). Alle Werte in `CONFIG.anim.fx`. Alle Teile zählen ins Unruhe-Budget (A 4), außer Geschossen.

**F1 Rauch und Dampf (alle Quellen: Fabrik, HQ, Lok, Mörser).** Jedes Wölkchen ist ein Kreis mit **weichem Rand** (radialer Verlauf: Mitte voll, ab 60 % des Radius auf 0), nie eine harte Scheibe. Größe und Deckkraft wie C3 (0,08 → 0,30 Felder, 0,35 → 0). Leistung: ein vorgerenderter weicher Kreis (64 px) je Biom-Rauchfarbe, gezeichnet mit `drawImage` + `globalAlpha`.

**F2 Mündung je Turm** (am Ende der Waffe, „vorn“ wie D):
| Turm | Mündung | Geschoss (Ebene 10) |
|---|---|---|
| Armbrust | Bogen schnappt: Bogenarme 60 ms um 0,04 Felder nach vorn, kein Blitz | Bolzen: Strich 0,24 Felder, 2 px, `#ffd36b`, Schweif 0,30 Felder `#ffd36b` @ 0,35 → 0. Fliegt gerade. |
| Dampfmörser | Ring-Dampf: Ring 0,20 → 0,45 Felder, 300 ms, `#f1ede4` @ 0,35 → 0 + Rückstoß (D2) | Granate: Kreis Ø 0,12 `#1a1a1a`, Kupferrand 1,5 px. **Flughöhe zeigt der Schatten:** Bodenschatten Ø 0,10 @ 0,3 auf der geraden Linie, die Granate selbst bis 0,6 Felder darüber (Bogen), sie wird zum Scheitel 20 % größer. |
| Flammenwerfer | Zündflamme an der Düse wird für die Dauer des Strahls Ø 0,10 | Kegel aus 8–12 Flammen-Teilen: Kreis 0,08 → 0,22 Felder, Farbe `#ffd36b` → `#f08a3c` → `#e5604f` @ 0,7 → 0, 350 ms. Höchstens 12 Teile je Turm. |
| Tesla-Spule | Kugel blitzt `#e6f0ff` 80 ms | Bogen: Zickzack aus 5 Segmenten (Versatz ±0,08 Felder, neu je Frame), `#e6f0ff` 2 px + Schein 5 px @ 0,2, 120 ms. Kette: je Sprung ein Bogen, 40 ms versetzt. |
| Säurewerfer | Sprühkopf tropft einmal (Tropfen Ø 0,06 `THEME.goods.acid`) | Sprühnebel: 8 Tropfen Ø 0,05–0,09 im Kegel, `#b5cf3c` @ 0,6 → 0, 400 ms; am Boden eine Lache (wie Brandpfütze) `#b5cf3c` @ 0,15, Rand @ 0,3. |
| Turm F (Kapitel III) | Flak (v0.139.0, Probe Frostsee): quadratischer Sockel, Rohre zeigen Lafette (I länger, II lang, III Zwilling), Trommel in Schrapnell-Oliv `#9aa35e` zeigt Zünder | Leuchtspur und Sprengring nach B3.5 |

**F3 Treffer und Zustände (am Gegner).**
- **Treffer:** Körper 80 ms aufgehellt (Mischung 50 % mit `#f1ede4`, nicht reines Weiß). Gepanzerte Gegner (Panzerkäfer, Bosse, Tross): zusätzlich 3 Funken `#ffd36b`, Strich 0,10 Felder, fliegen 0,25 Felder vom Treffpunkt weg, 200 ms – zeigt „Panzer schluckt Schaden“.
- **Mörser-Einschlag:** Ring 0 → Splash-Radius in 250 ms, `#f08a3c` 3 px @ 0,5 → 0; 6 Splitter `#5b6068`; danach ein Brandfleck auf dem Pfad `#000000` @ 0,15, Ø 0,5 Felder, blendet in 4 s aus (höchstens 8 Flecken).
- **Zustände** (sitzen über dem Körper, drehen nicht mit): Brennen = 2 Flämmchen 0,10 Felder `#f08a3c`, flackern 6× je s · Ätzen = 3 Blasen Ø 0,05 `#b5cf3c` steigen in 0,8 s · Betäubt = 2 Funken `#e6f0ff` kreisen auf Ø 0,5 in 0,6 s. Höchstens 2 Zustands-Zeichen je Gegner, Rang: Betäubt > Brennen > Ätzen.
- **Tod (Uhrwerk):** 6 Teile in Körperfarbe (Dreiecke 0,08 Felder), fliegen 0,3 Felder, 300 ms, **plus 1 Zahnrad** (Messing `#d4a24c`, Ø 0,14 Felder, 6 Zähne), das 0,4 Felder wegrollt, sich dabei 1 Umdrehung dreht und in 600 ms ausblendet. Bosse: 3 Zahnräder, ein Ring `#d4a24c` Ø 0,5 → 2,0 Felder in 500 ms @ 0,5 → 0 und das Auge erlischt zuletzt (150 ms).
- **Netz-Gegner (violett) sterben ohne Zahnrad**, dafür mit einem kurzen violetten Kurzschluss-Funken `#a27bc9` (Zickzack 0,3 Felder, 120 ms) – so bleibt die Familie (E1) auch im Tod erkennbar.

**F4 Momente des Spielers.**
- **Bauen:** wie heute (250 ms Skala 0,85 → 1), dazu ein Staubring `#f1ede4` @ 0,25 → 0, Ø 0,8 → 1,3 Felder, 300 ms.
- **Ausbau (D1):** Sockel 0,92 → 1 in 250 ms, die neuen Messing-Teile blitzen einmal `#ffd36b` (150 ms), danach 4 Funken `#ffd36b` vom Sockelrand nach außen (0,2 Felder, 250 ms). Stufe III zusätzlich: die Signallampe geht mit einem Schein Ø 0,5 → 1,0 @ 0,3 → 0,10 an (400 ms) und bleibt.
- **Nachschub kommt an:** wie heute („bereit“-Ring). Neu: Jede einzelne Lieferung am Turm lässt den Munitionsbalken an seiner neuen Spitze 120 ms `#ffd36b` aufleuchten – man sieht das Netz arbeiten.
- **Abriss:** Gebäude sinkt in 200 ms auf Skala 0,8 und blendet aus, Staubring wie Bauen, kein Funke.

**F5 Grenzen und Leistung.**
- Gleichzeitig im Bild höchstens: 60 Geschosse (Bolzen und Granaten fallen nie weg), 40 Effekt-Teile (A 4: zuerst Wetter, dann Rauch, dann Tod-Teile kürzen, Zahnräder bleiben), 8 Brandflecken, 6 Lachen.
- Unter Zoom 0,7: keine Funken, keine Schweife, Tod nur mit Zahnrad. Bei Tempo 3×: Tod-Teile halbiert.
- Kein Bildschirm-Wackeln, kein Vollbild-Blitz, nichts über 0,7 Deckkraft größer als 1 Feld – sonst wird die Karte unruhig.
- Partikel aus einem festen Pool (keine Allokation je Frame); Effekte nutzen `Math.random` nur in der Ansicht, nie im Sim-State.
- **Prüfung:** Kohlental W10 mit 6 Türmen, 3× Tempo, 10 s Video oder 3 Screenshots: (1) jede Kugel des Mörsers hat einen Bodenschatten, (2) man zählt beim Tod Zahnräder, (3) die Dev-Anzeige meldet ≤ 40 Effekte und 60 FPS. Im Spiel gilt die Draufsicht nach der Tabelle.

### I. Gebäude je Rolle und Kette – Depot als Lampe (Art, 05.12., 07:40)

Befund Polarnacht W12 (v0.155.0, Hauptbot, 36 Gebäude, Zoom 1 und 2,2): Alle Gebäude außer HQ und Türmen sind gleich große dunkle Kacheln mit einem Icon. Am Nordufer stehen 7 Kacheln in einer Reihe (Gasbohrung, Schmelze, Gießerei, Depot, Flakwerk, Mörser, Depot). Welche Fabrik welchen Turm beliefert, liest man nur aus kleinen Icons. 10 der 36 Gebäude sind Depots. Ihr Kupfer-Speichenrad ist das farbigste Motiv der Karte und sieht aus wie ein Steuerrad, nicht wie ein Netz-Knoten. Das Leitbild „Jedes Depot ist eine Lampe“ (A) ist noch nicht sichtbar.
**Ziel:** Der Spieler beantwortet drei Fragen in einer Sekunde: (1) Was ist Netz, was fördert, was verarbeitet, was schießt? → **Silhouette je Rolle** (I1). (2) Was gehört zusammen? → **Kettenfarbe** (I2). (3) Was arbeitet? → Licht und Rauch (C3, unverändert).
Ebenen wie A (6 Schatten, 7 Gebäude). Kantenlicht A2 gilt für jede neue Kontur. Alle Werte in `THEME.chain` und `THEME.role`, nicht im Code.

**I1 Silhouette je Rolle** (Maße in Feldern, Gebäude 1 × 1, unten bündig auf der Feldkante):
| Rolle | Gebäude | Silhouette | Maße und Teile |
|---|---|---|---|
| Netz-Knoten | Depot, Seilbahn, Signalturm, Wartungshalle | **Haltestelle:** Messing-Ring, keine Kachel | Ring Ø 0,62, Kontur Messing `#d4a24c` 4 px, Füllung `#1f2522`. Depot: Lampe in der Mitte (I3). Andere Knoten: ihr heutiges Symbol in der Mitte, Ø höchstens 0,30, Messing; eine Lampe Ø 0,10 oben auf dem Ring. |
| Rohstoff | Sägewerk, Mine, Zeche, Pumpe, Saline, Gasbohrung, Kupfermine | **offener Betrieb:** flache Platte, darauf das Gerüst | Platte 0,80 × 0,80, Radius 0,08, Füllung Biom-Boden + 8 L*, Kontur 1,5 px `#1a1f1c`. Am Rand 0,10 frei: Das Feld-Muster (Bäume, Erzpunkte) bleibt sichtbar. Merkmal wie heute (Säge, A-Bock, Förderrad, Pumpenkopf, Pfannen, Bohrturm). Schatten-Versatz nur 0,04 (niedrig). |
| Verarbeitung | Bolzenwerkstatt, Schmelze, Gießerei, Raffinerie, Säurewerk, Flakwerk, Wickelei | **Werkhalle mit Sheddach** | Körper 0,84 breit × 0,64 hoch, unten bündig. Darauf das Sheddach: 3 Zähne je 0,28 breit, 0,12 hoch, steile Seite rechts. Die steilen Flächen tragen die Kettenfarbe (I2). Schornstein 0,10 × 0,22 an der rechten Ecke, Rauch nach C3 kommt hier heraus. Merkmal (Amboss, Glut, Gussform, Tank, Kolben, Granatring, Spule) auf der Front, Ø höchstens 0,34. Schatten wie heute (+0,06 · +0,08). |
| Turm | alle | bleibt nach D und D3 (rund · Sechseck · Quadrat) | dazu nur der Kettenpunkt (I2) |
| HQ, Vorposten, Labor | – | bleiben wie heute | HQ ist das größte und hellste Gebäude. Das Labor gehört keiner Kette. |

- **Grenze:** Die Werkhalle ist nie höher als 0,76 Felder (mit Dach), damit Status-Chip (oben rechts) und Munitionsbalken frei bleiben. Kein Detail kleiner als 0,06 Felder (bei Zoom 1 unter 3 px wird es Rauschen).
- **Prüfung I1:** Screenshot Polarnacht W12, Zoom 1, in Graustufen (Sättigung 0). 10 zufällige Gebäude: Ein Tester nennt bei jedem die Rolle (Netz, Rohstoff, Verarbeitung, Turm) nur am Umriss.

**I2 Kettenfarbe** (`THEME.chain`). Eine Kette = eine Farbe, wie eine Linie bei Mini Metro. Die Farbe kommt vom Gut der Kette; wo dieses Gut zu dunkel oder zu nah an Messing ist, gilt der Ersatz.
| Kette | Turm | Farbe | Herkunft |
|---|---|---|---|
| A | Armbrust | `#d9b98a` | Bolzen |
| B | Dampfmörser | `#b8bcc4` | Eisen (Granaten `#5b6068` sind zu dunkel) |
| C | Flammenwerfer | `#f08a3c` | Brandöl |
| D | Tesla-Spule | `#5fb0f0` | Funke (Spulen `#e0a06a` liegen zu nah an Bolzen und Messing, ΔE 17 und 16) |
| E | Säurewerfer | `#b5cf3c` | Säure (wie D3) |
| F | Flak | `#9aa35e` | Schrapnell (wie D3) |
- **Abstand (gemessen, CIELAB ΔE):** jede Kettenfarbe zu jeder anderen und zu Messing ≥ 20. Kleinste Werte: A–F 23, A–Messing 24, C–Messing 24, D–Gas 21. Eine neue Kette braucht dieselbe Messung.
- **Wo:** Verarbeitung = die 3 steilen Sheddach-Flächen @ 0,85. Rohstoff = Unterkante der Platte, Band 0,06 hoch @ 0,70. Dient ein Gebäude mehreren Ketten, teilt sich die Farbe in gleiche Teile, höchstens 3: Zeche (Kohle für B, D, E) = Band in Dritteln, Schmelze (Eisen für B und F) = Sheddach-Zähne 1–2 in B, Zahn 3 in F. Es zählen nur Ketten, die die Karte anbietet. Turm = **Kettenpunkt** Ø 0,12 auf dem Sockelrand unten links, Kontur 1 px `#1a1f1c` (unten rechts sitzt die Lampe der Stufe III, D). Bauleiste und Panel: dieselbe Farbe als Strich 3 px unter dem Gebäude-Icon (CSS-Variable `--chain-a` … `--chain-f`).
- **Nie:** Kettenfarbe auf Wegen, Trägern, Netz-Knoten oder dem HQ (sie gehören allen Ketten). Wege bleiben Metall (C1), Güter bleiben in ihrer Gutfarbe.
- **Zustand:** Steht eine Fabrik still (C3 „Licht aus“), sinkt ihre Kettenfarbe auf @ 0,45. So sieht man eine ganze ruhende Kette auf einen Blick.
- **Grenze (Unruhe):** Kettenfarbe höchstens 15 % der Gebäudefläche, nie flächig, nie pulsierend, nie heller als die Güter auf den Wegen.
- **Revision D3:** Die Tesla-Spule behält ihre Kupferwindungen (Material). Ihre Kette erkennt man am blauen Punkt und an den blauen Sheddächern der Wickelei.

**I3 Depot als Lampe** (der wichtigste Teil, 10 von 36 Gebäuden auf Polarnacht):
- **Form:** Ring nach I1, ohne Kachel und ohne Speichenrad. In der Mitte die **Lampe** Ø 0,20 in der Biom-Lichtfarbe: I `#ffd9a0` · II `#e6f0ff` · III `#ffc87a`. Um sie ein Schein Ø 0,70 @ 0,18 (radialer Verlauf, vorgerendert je Biom).
- **Zustand:** im Netz = Lampe an. Nicht mit dem HQ verbunden oder gekappt (C1) = Lampe aus `#3a2d20`, kein Schein, Ring @ 0,6. Ein Träger fährt ab oder kommt an: Schein 2 s lang @ 0,26, dann zurück. Kein Blinken.
- **Ausbau (Depot II):** zweiter Ring Ø 0,76, 1,5 px Messing @ 0,7, Schein Ø 0,85. Weitere Stufen: je Stufe 2 Nieten Ø 0,05 `#f1ede4` auf dem äußeren Ring.
- **Wege docken am Ring an:** Jede Linie (C1) endet am Ringrand, nicht in der Mitte. So liest sich das Netz wie ein Linienplan mit Haltestellen.
- **Eis-Depot (B3):** derselbe Ring auf 4 Holzpfählen (Punkte Ø 0,06 `#5a4632` an den Diagonalen außen).
- **Grenze:** Liegen Scheine übereinander, addieren sie sich höchstens bis @ 0,30 (sonst wird ein dichter Knoten zur Lichtfläche). Die Lampe ist nie heller als Güter und Gegner (A1: L* höchstens 85 bei Zoom 1).
- **Prüfung I3:** Polarnacht W12 Zoom 1: Man zählt die Depots in 3 s, ohne die Netz-Ansicht zu öffnen. Nach dem Eisbruch sieht man ohne Hinweis, welche Depots ausgegangen sind.

**Reihenfolge für den Lead:** I3 (Depot als Lampe) → I2 (Kettenfarbe, zuerst nur Sheddach und Kettenpunkt) → I1 (Rohstoff-Platte, Werkhalle). Je Schritt ein Screenshot Polarnacht W12. Zielbild: `ref-buildings-roles.png` (05.12., nach dem Bau v0.156–v0.158 entfernt). Gut getroffen: Lampe an und aus, Gleis endet am Ring, Sheddach in Kettenfarbe, Rohstoff-Band. Abweichend: Hallen und Türme in Schrägansicht (im Spiel Draufsicht nach Tabelle), Kettenpunkt mittig statt unten links, Blau dunkler als `#5fb0f0`, Depot II fehlt. Bei Widerspruch gilt der Text.

### J. Endlos: „Die lange Schicht“ und das Meisterstück (Art, 06.12., 07:40)

Befund v0.190.1 (Eisenkessel Endlos W18, Zoom 1,6, `tests/shot-master.mjs`): Das Endlos sieht aus wie Welle 1–15. Nichts im Bild sagt „du bist weit gekommen“; nur der Text „Neuer Rekord“. Das Meisterstück (SLC-017) trennt sich vom Turm III nur durch einen dünnen Ring mit 4 Spitzen – bei Zoom 1 im Pulk nicht zu finden. Der Endlos-Ende-Bildschirm zeigt das Menübild des Kapitels wie jede Niederlage.
**Leitsatz: „Die Nacht wird länger, die Lampen halten.“** Das Endlos ist eine Nachtschicht. Je 10 Endlos-Wellen (= je Meilenstein, SLC-019) wechselt das Licht. Der Spieler sieht ohne Text, wie weit er ist. Werte in `THEME.endlessShift`, Zeiten in `CONFIG.anim.shift`.

**J1.1 Licht je Schicht** (Faktoren auf die Biom-Werte aus B; Ebene 3 und 11, der Cache bleibt – die Faktoren wirken als Deckkraft beim Zeichnen):
| Schicht | Endlos-Wellen | Abdunkeln außen | Netzlicht innen | Zusatz (Bildschirm-Raum, Ebene 11) |
|---|---|---|---|---|
| 1 Abend | 1–10 | × 1,0 | × 1,0 | – (wie Kampagne) |
| 2 Nacht | 11–20 | × 1,35 | × 1,25 | Rand-Vignette `#000000` @ 0,12, 100 px |
| 3 Tiefe Nacht | 21–30 | × 1,6, höchstens @ 0,60 | × 1,4 | Vignette @ 0,18, 120 px; I3-Scheine bis @ 0,34 statt 0,30 |
| 4 Morgengrauen | 31–40 | × 0,75 | × 0,85 | Band am oberen Bildrand, 25 % der Höhe: I und III `#e8a08a` @ 0,07 → 0, II `#f4d9b0` @ 0,06 → 0 |
Ab Welle 41 beginnt der Kreis neu bei Schicht 1 („Tag 2“). Wetter: Morgengrauen = Dunst und Nebel aus B × 1,5 (Grenzen aus B bleiben); Tiefe Nacht in III = 70 Flocken (Grenze 80).
- **Wechsel:** wenn das Meilenstein-Fenster schließt. Die Faktoren gleiten in 6 s (ease-in-out). Dazu einmal ein Chip unter der Wellen-Leiste: Phasen-Zeichen + „Schicht 3 · Tiefe Nacht“, 13 px `#f1ede4`, 2,5 s, dann ausblenden. Kein Effekt auf der Karte.
- **Grenze (Lesbarkeit):** Boden außen nie unter L* 5. Pfad und Tore außen weiter nur mit halbem Abdunkeln (B) – Gegner sieht man immer kommen. Gegner, Güter, Tor-Schilder, Warnungen bekommen nie einen Faktor (A1-Leiter bleibt). Netz-Ansicht an: Faktor 1,0.

**J1.2 Zeichen und Ende-Bildschirm:**
- **Phasen-Zeichen** 16 px Messing `#d4a24c` in der Wellen-Leiste hinter „Endlos“: Abend = Halbkreis auf Linie · Nacht = Sichel · Tiefe Nacht = Ring 2 px mit Punkt Ø 3 px · Morgengrauen = Halbkreis mit 3 Strahlen. Tap auf die Leiste: Zeile „Schicht 3 · Tiefe Nacht · Wechsel nach Welle 30“.
- **Ende-Bildschirm Endlos** (H3.1-Bühne): Bild bleibt das Menübild des Kapitels, Filter je erreichter Schicht: Abend keiner · Nacht `brightness(0.75) saturate(0.85)` · Tiefe Nacht `brightness(0.6) saturate(0.7)` · Morgengrauen `brightness(0.95) sepia(0.15)`. Unter dem Titel „Endlos bis Welle 34“ das Phasen-Zeichen 20 px + „Tiefe Nacht erreicht“. Keine neuen Bilder.

**J2 Meisterstück** (ergänzt D1/D2, Ebene 6 und 7; Werte in `THEME.socket.master`):
- **Messing-Waffe:** Alle Stahl- und Eisenteile der Waffe (`#5b6068`, `#b8bcc4`, Stahlplatte) werden Messing `#d4a24c` mit 1 px Kantenlicht `#ffd36b` @ 0,6 oben links. Kupfer bleibt Kupfer. Was schon Messing war (Bogen, Kugel), wird Hellmessing `#ffd36b`. Das ist das Merkmal auf den ersten Blick: **nur das Meisterstück hat eine goldene Waffe.**
- **Kranz:** Ring wie heute (`#f2c14e`), aber 0,06 Felder breit, Ø 1,02, dazu 8 Spitzen statt 4 (je 0,08 lang, 0,045 breit). Liegt unter der Waffe, über dem Zahnkranz.
- **Schein (nur mit Munition):** Ebene 6, Ø 1,3 Felder `#ffd36b` @ 0,10, vorgerendert, kein Puls. **Ohne Munition:** Schein aus, Kranz @ 0,5, Waffe Messing ohne Kantenlicht – das hungrige Meisterstück sieht matt aus (Munition × 2 wird sichtbar).
- **Kauf-Moment:** F4 Stufe III, dazu Ring `#f2c14e` Ø 0,6 → 1,4 Felder, 500 ms, @ 0,6 → 0, und 8 Funken `#ffd36b`. Einmal.
- **Grenze:** Überlappende Scheine addieren sich höchstens bis @ 0,18. Unter Zoom 0,7 kein Schein; Kranz und Messing-Waffe bleiben. Keine Waffe ragt über 0,50 Felder (D2).

**J3 Tagesbefehl (Codex-Spur, `daily-ui.js`)** – nur das Fenster, nicht die Karte: Karte als Telegramm auf Papier `#f1ede4`, Text `#1a1f1c`, oben rechts ein Stempel-Kreis 56 px `#e5604f` @ 0,85 mit dem Datum, die Modifikatoren als Messing-Medaillons 40 px in einer Reihe. Die Karte selbst bleibt im Biom-Licht der Kampagne. (Vorschlag in `CO_CEO.md`.)

**Prüfung J:** `tests/shot-master.mjs` bei Zoom 1 in Graustufen: Ein Tester zeigt das Meisterstück unter 20 Türmen in < 1 s. Zwei Screenshots derselben Karte bei Endlos-Welle 5 und 25 nebeneinander: Ein Tester sagt ohne Text, welches „später“ ist. Alle Werte in der A2-Leiter.
**Reihenfolge für den Lead:** J1.1 Licht + Wechsel → J1.2 Zeichen und Ende-Bildschirm → J2. Je Schritt ein Screenshot.

### B5. Felder als Gelände und die Modellplatte (Art, 06.12., 13:37)

Befund v0.201.0 (Kohlental Start mit Tutorial, 1180 × 820, Zoom 0,6 und 1; Frostsee W7, Zoom 1): Jedes Rohstoff-Feld ist ein farbiges Quadrat mit harter Kante (`render.js` Feld-Fläche je Feld als `fillRect`). Wald hat auf 42 % der Felder einen Baum, der Rest ist leeres Grün. Auf Karte 1 sieht der Spieler bei Zoom 1 vor allem: dunkles Feld, 2–3 grüne Quadrate, einen Pfad. Am Kartenrand endet die Welt als Rechteck vor Schwarz. Das ist das erste Bild des Spiels und das schwächste Stück Leitbild.
**Leitsatz: „Felder sind Gelände, die Karte ist eine Modellplatte.“** Ein Feld liest sich als Wald, Geröll oder Kohle, nicht als Kachel. Die ganze Karte liegt als Platte auf einem dunklen Tisch – wie die Feldzug-Karte (H2). Werte in `THEME.fieldArt` und `THEME.board`. Alles statisch im Gelände-Cache (Ebene 1), 0 Kosten pro Frame.

**B5.1 Weiche Kante für alle Felder** (alle Biome, ersetzt das Quadrat):
- Je Feld-Feld 3 überlappende Kreise statt `fillRect`: Ø 0,78–0,92 Felder, Mitte um ±0,10 Felder versetzt (`tileHash`). Zusammenhängende Felder verschmelzen zu einer Fläche; die Innenfläche ist voll gedeckt (zusätzlich ein Rechteck auf 0,15–0,85 je Feld).
- Die Außenkante liegt höchstens 0,12 Felder innerhalb oder außerhalb der Feldgrenze. Darum bleibt klar, welches Feld baubar ist. Beim Bauen (Werkzeug aktiv) zeigt das Raster wie heute die Felder; das Feld-Schild (Ebene 4) bleibt unverändert.
- Kein Rand-Strich. Statt dessen ein weicher Saum 0,08 Felder in der Flächenfarbe @ 0,5 (zweiter Kreis-Durchgang, Ø + 0,16).
- **Grenze:** Fläche L* = Boden + 3 bis + 8 (A2: immer dunkler als Gebäudekörper). Kein Feld zeigt eine gerade Kante länger als 0,5 Felder.

**B5.2 Wald im Kohlerevier und an der Küste** (Winter bleibt B3.1):
| Teil | Kohlerevier (I) | Küste und Gebirge (II) |
|---|---|---|
| Boden unter dem Wald | `#223027` | `#21302d` |
| Krone (Kreis) | Laubbaum: Ø 0,30–0,42 Felder `#2f4a39` | Kiefer: Dreieck wie heute, 0,34 Felder `#263a35` |
| Licht auf der Krone | Kreis Ø 0,6 × Krone, um (−0,04 | −0,04) versetzt, `#3b5a45` | linke Dreieckshälfte `#35514a` |
| Schatten | Versatz (+0,05 | +0,07), Biom-Schatten aus B | gleich |
| Bäume je Feld | Randfeld 2, Innenfeld 3–4 (Krone darf 0,1 ins Nachbarfeld ragen) | Randfeld 2, Innenfeld 3 |
- Reihenfolge im Cache: alle Schatten zuerst, dann Kronen von oben nach unten (die untere Krone deckt die obere). So entsteht ein Blätterdach statt einzelner Stempel.
- Ein Wald-Feld mit Sägewerk: Bäume unter dem Gebäude-Umriss fallen weg; 1 Baumstumpf Ø 0,10 `#6e4a2c` je freier Ecke. Ist das Feld leer (Endlos „Feld leer“): nur Stümpfe, keine Kronen.

**B5.3 Erz, Kohle, Kupfer, Öl als Gelände** (alle Biome; Winter: dazu der Schneerand aus B3.1):
- **Erz:** Geröll. Je Feld 4–5 Steine als unregelmäßige 5-Ecke Ø 0,14–0,22 Felder `#4a4640`, Kantenlicht oben links 1 px `#6a655c`, auf 2 Steinen ein Fleck Ø 0,05 `THEME.decor.oreFleck` `#d9a05a`. Fläche `#2a2924`.
- **Kohle:** glänzende Brocken. 4–5 Brocken Ø 0,12–0,18 `#141619`, je Brocken 1 Glanzpunkt 1,5 px `#8a8f98` @ 0,6 oben links. Fläche `#1e2022`. Unterschied zur Halde (B4, matt, ohne Glanz): Halden stehen nie näher als 2 Felder an einem Kohle-Feld.
- **Kupfer:** wie Erz, Fleck `#c8743c` statt Ocker, Steine `#4a4440`. **Öl:** Fläche `#191b1c`, 2 Lachen als flache Ellipsen 0,30 × 0,16 `#0e0f10` mit Glanzbogen 1 px `#5a6a7a` @ 0,4.
- **Grenze:** höchstens 5 Teile je Feld; kein Teil heller als L* 45 außer Glanzpunkt und Fleck (≤ 2 px bzw. Ø 0,05). Die Güterfarbe am Feld-Schild bleibt die lauteste Farbe des Feldes.

**B5.4 Die Modellplatte (Kartenrand):**
- **Tisch** (alles außerhalb der Karte, Welt-Raum, unter Ebene 1): `#14110d`. Maserung: je 3 Felder eine Linie 1 px `#1b1712`, leicht gewellt (±0,1 Felder auf 4 Felder Länge), waagrecht. Das Abdunkeln (B) wirkt nicht auf den Tisch.
- **Plattenkante:** 0,22 Felder breit, rund um die Karte, `#2a2118` (dunkles Holz). Oben und links 1 px Messing-Leiste `#d4a24c` @ 0,40, unten und rechts 1 px `#000000` @ 0,35.
- **Schatten der Platte** auf dem Tisch: Versatz (+0,14 | +0,18) Felder, `#000000` @ 0,45, weich 10 px (einmal in den Cache).
- **Eckbeschläge:** 4 Messing-Winkel, Schenkel 0,55 Felder lang, 0,09 breit, `#d4a24c`, Kantenlicht 1 px `#ffd36b` @ 0,5; je Winkel 2 Schrauben Ø 0,06 `#1a1f1c`.
- **Kapitel-Schild** (nur Kampagne): Messing-Plakette 2,4 × 0,5 Felder mittig an der unteren Plattenkante, Fläche `#d4a24c`, Text 0,26 Felder `#1a1f1c` Großbuchstaben „II · SALZKÜSTE“ (Kapitel · Karte). Statisch. Sie ist bei Zoom 1 nur am unteren Rand zu sehen, beim Herauszoomen sofort.
- **Grenze:** Platte und Tisch sind nie heller als der Boden außerhalb des Netzes, außer Messing-Leiste, Beschläge und Plakette. Beim Verschieben zeigt die Kamera höchstens 1,5 Felder über die Plattenkante hinaus. Passt die ganze Karte ins Bild (Zoom 0,6), ist der Rest Tisch – nie Schwarz.

**Prüfung B5:** Kohlental Start, Zoom 0,6 und Zoom 1, ein Screenshot je Zoom. Ein Tester sagt ohne Text „Wald“ und „Kohle“ und zeigt die Kartenkante als „Modellplatte“. Kein Feld hat eine gerade Kante > 0,5 Felder. Pixel: Waldboden − Boden ≤ 8 L*. Gegenprobe Frostsee W8 und Salzküste W5: Biome bleiben auf einen Blick getrennt.
**Reihenfolge für den Lead:** B5.1 → B5.2 → B5.4 → B5.3. Je Schritt ein Screenshot Kohlental.
**Gebaut in v0.202.0** (SL-Lead, `fieldart.js`, `boardview.js`): B5.1–B5.4. Abweichungen: Laubkronen Ø 0,42–0,56 (0,30–0,42 las sich als Punkte), Plakette 3 × 0,56 Felder. Offen in `POLISH.md`: Baumstümpfe am Sägewerk, Kamera-Grenze 1,5 Felder.

### H4. Tutorial und Lernkarten im Leitbild (Art, 06.12., 13:37)

Befund v0.201.0 (Kohlental, Tutorial 1/10, 1180 × 820): Der Fokus-Rahmen ist ein gestrichelter weißer Kasten (Art 30.11.) – er sieht aus wie eine Auswahl im Grafikprogramm, nicht wie ein Teil der Modellbahn. Der Kopf „TUTORIAL 1/10“ ist Text; Fortschritt fühlt man nicht. Ein erledigter Schritt verschwindet ohne Belohnung. Die Karte nennt das Ziel, zeigt aber nicht dorthin.
**Leitsatz: „Der Stellwerker zeigt mit der Lampe.“** Das Tutorial ist ein Licht, das über die Platte wandert, und eine Reihe Signallampen, die eine nach der anderen angehen. Werte in `THEME.tutorial`, Zeiten in `CONFIG.anim.tutorial`.

**H4.1 Sucher statt Strich-Rahmen** (`.spot`, `.spot-gate`):
- 4 Eckwinkel statt Rahmen: Schenkel 0,4 Felder (≥ 16 px), 3 px, `#ffd36b`, Ecken rund 2 px; 0,15 Felder Abstand ums Ziel. Kein Strich zwischen den Ecken. Unterschied zur Auswahl (durchgehender Gold-Rahmen): nur Ecken.
- Atmen: Skala 1,00 ↔ 1,04 in 1,6 s, ease-in-out. Das ist der einzige Puls in Schleife auf dem Bildschirm, solange das Tutorial läuft.
- **Licht statt Schleier:** Das Abdunkeln (`--spot-dim`) bleibt; im Sucher liegt zusätzlich eine Pfütze `#ffd9a0` @ 0,10 → 0 (radial, Ø = Sucher-Diagonale × 1,2). So sieht das Ziel „angeleuchtet“ aus, nicht ausgeschnitten.
- **Wandern:** Beim nächsten Schritt fährt der Sucher in 450 ms (ease-in-out) zum neuen Ziel, statt neu aufzutauchen. Liegt das Ziel außerhalb des Bildes: die Kamera fährt zuerst (wie heute), dann der Sucher.
- Tor-Sucher (`.spot-gate`): gleiche Ecken in Signalrot `#e5604f`, das Schild „♥ Tor“ bleibt.
- `.spot.tap` (Tipp-Ring) bleibt, aber in `#ffd36b` und 2 px.

**H4.2 Die Karte (Coach):**
- Kopf: statt „TUTORIAL 1/10“ eine Reihe Signallampen, je Schritt eine, Ø 9 px, Abstand 5 px. Erledigt: `#ffd36b` mit Schein 4 px @ 0,4. Aktuell: Ring 2 px `#ffd36b`, innen `#3a4049`. Offen: `#3a4049`. Rechts daneben „1 / 10“ 12 px `#9aa39c` (für Screenreader und Klarheit).
- Links vom Text ein Thema-Zeichen Ø 32 px aus `icons.js` auf Scheibe `#161b18` mit Messing-Rand 1,5 px: Pfad und Tor = Gegner-Raute rot, Bauen = Gebäude-Icon des Schritts, Turm = Armbrust, Netz = Depot-Ring, Welle = Leiste. Text 15 px `#f1ede4`, Schlüsselwort (z. B. „Tor“, „Sägewerk“) in `#ffd36b`.
- Karte: Fläche `#161b18` @ 0,96, Rand 1,5 px `#d4a24c` (statt Gelb), Radius 12 px. Haupt-Knopf „Los geht’s“ Messing gefüllt `#d4a24c`, Text `#1a1f1c` – nur ein gefüllter Knopf je Karte.
- **Grenze:** Karte höchstens 330 × 190 px; sie deckt nie den Sucher (liegt der Sucher links unten, wandert die Karte nach rechts unten).

**H4.3 Belohnung je Schritt:** Ist ein Schritt erledigt: Die Lampe rastet ein (Skala 0,6 → 1,15 → 1,0 in 250 ms), am Sucher-Ziel 6 Funken `#ffd36b` nach F (Dauer 400 ms). Nach Schritt 10: alle Lampen blinken einmal gemeinsam (150 ms an, 150 ms aus, an), dann schließt die Karte. Keine Schrift „Gut gemacht“ nötig.

**H4.4 Lernkarten (SL-022, Kampagne) und Kontext-Tipps:** gleicher Kopf ohne Lampen-Reihe, aber mit Thema-Zeichen und Messing-Rand. Zeigt eine Lernkarte auf einen Ort, nutzt sie den Sucher (H4.1), nicht einen eigenen Rahmen. Lernkarten im Winter: Rand und Lampen bleiben Messing (Wiedererkennung).
**Gebaut in v0.203.0** (SL-Lead): H4.1–H4.3. Offen in `POLISH.md`: Lampen-Blinken nach Schritt 10, Sucher für Lernkarten mit Ort, Kartenhöhe ≤ 190 px.

**Prüfung H4:** Kohlental Tutorial Schritt 1, 3 und 6, 1180 × 820: Ein Tester zeigt in < 1 s, wohin er schauen soll, und sagt ohne Text, wie weit er im Tutorial ist. Im Graustufen-Bild ist der Sucher das hellste Ding außerhalb des HUD.
**Reihenfolge für den Lead:** H4.1 → H4.2 → H4.3 → H4.4. Je Schritt ein Screenshot.

## Audio-Charakter (standardmäßig aus)

Effekte: Zischen beim Bauen, metallisches Klacken bei Armbrust, dumpfes Plopp beim Mörser, Knistern bei Tesla.
Musik: ruhiger Industrie-Ambient (tiefe Drones, leiser Rhythmus wie ferne Maschinen, langsam wechselnde Akkorde).

## Tutorial (geführte erste Partie)

1. Willkommen: Ziel erklären (Gegner dürfen das Tor nicht erreichen).
2. Sägewerk auf Wald bauen (Spotlight: Knopf → Waldfeld → ✓).
3. Werkstatt bauen.
4. Armbrust am Pfad bauen.
5. Zweite Armbrust an der Kurve unten bauen. Wer so baut, hält Welle 1 ohne Verlust.
6. Welle 1 rufen.
7. Zusehen: keine Aufgabe, bis Welle 1 vorbei ist (Träger und Bolzen erklären). Ab 3 besiegten Gegnern zeigt die Karte auf den Tempo-Knopf, bis er einmal getippt ist.
8. Lob als Titel „Welle 1 geschafft!“, dann Depot bauen.
9. Dritte Armbrust am Pfad bauen (Spotlight: Knopf → Feld → ✓).
10. Letzte Karte zeigt auf „Welle 2 rufen“. Danach frei spielen.

Ring und Text verlangen in jedem Schritt dasselbe (QA, 2026-12-03).

Fingerzeig (Erstspieler-Pass, 2026-12-03): Ein Spotlight, das der Spieler antippen soll, trägt in der Mitte einen goldenen Ring (44 px), der alle 1,4 s nach außen pulsiert. Rahmen ohne Tipp-Ziel (Schritt 1) haben keinen Ring. Lob steht als Titel in Gold (20 px) über dem Text der Karte.

Rahmen: Das Spotlight des Tutorials ist gestrichelt in Dampfweiß `#f1ede4` und pulsiert langsam (2,4 s). Der Auswahlrahmen eines Gebäudes ist durchgezogen in Gold. Beide sind nie gleich (Art, 2026-11-30).

## Gebaut, aus `ART.md` verschoben (Art, 07.12., 13:37)

### B6. Wasser, Eis und Gletscher als Gelände (Art, 06.12., 19:37)

Befund v0.208.0 (Rostfluss W9 Zoom 0,65; Gletscher W10 Zoom 0,8; Salzküste W12 Zoom 1): B5 hat die Felder weich gemacht, Wasser und Eis sind noch Kacheln. Der Rostfluss ist ein Kanal mit Lineal-Kanten. Der See auf dem Gletscher ist ein Rechteck mit hellem Rahmen. Der Gletscher (Karte 13, ohne Kapitel in der Art Bible gebaut) ist eine Hang-Tönung `#a9c4d6` @ 0,16 mit den waagrechten Hang-Strichen aus `slopeview.js`. Unter dem warmen Netzlicht wird er braungrau und liest sich wie ein Bretterboden, nicht wie Eis.
**Leitsatz: „Ufer sind gewachsen, nicht geschnitten.“** Wie B5.1, aber umgekehrt: Das Land beißt weich ins Wasser. Werte in `THEME.shoreArt`. Alles im Gelände-Cache (Ebene 1), 0 Kosten pro Frame.

**B6.1 Weiche Ufer** (alle Biome, Wasser und Eis; ersetzt das gerade Kiesband aus B2 und `raggedBand` am Eis aus B3.2):
- Reihenfolge im Cache: (1) Wasser- bzw. Eisfläche wie heute → (2) Uferband-Kreise → (3) Land-Kreise → (4) Gischt bzw. Schnee entlang der neuen Kante.
- **Land-Kreise:** je Kante Wasser ↔ Land 3 Kreise, Mitte auf der Kante bei 0,17 · 0,50 · 0,83 der Kantenlänge (je ±0,08, `tileHash`), Ø 0,30–0,46 Felder, um 0–0,06 Felder ins Land versetzt. Farbe = Fläche des Landfelds (Boden oder Feld-Fläche aus B5). Land ragt so höchstens 0,23 Felder ins Wasser; das Wasserfeld bleibt klar Wasser.
- **Uferband:** dieselben Kreise vorher mit Ø + 0,14 Felder in der Bandfarbe: I Schlamm `#2a2a22`, II Kies `#3a3a36`, III Schnee `#8a96a3` @ 0,35. Ergebnis: ein Saum 0,07 Felder breit, der der Kante folgt.
- **Ecken:** An jeder äußeren Wasser-Ecke (2 Landseiten) 1 Land-Kreis Ø 0,50 auf dem Eckpunkt → Rundung ≥ 0,25 Felder. An jeder inneren Ecke 1 Kreis Ø 0,36 in Wasserfarbe auf dem Eckpunkt, damit keine spitze Landzunge entsteht.
- **Gerade bleiben:** Kanten zu Brücke und Pfad (Brücke auf Pfeilern, Pfad als Furt), die Kaimauer aus B2 (Bauwerk) und der Plattenrand (B5.4).
- **Gischt (II) und Wellen (I)** folgen der neuen Kante: Bögen 1,5 px `#f1ede4` @ 0,28 auf den Land-Kreisen, nur auf der Wasserseite. Keine gerade Gischt-Linie mehr.
- **Grenze:** Kein Ufer hat eine gerade Kante > 0,5 Felder (außer den vier Ausnahmen oben). Höchstens 4 Kreise je Kante. Ufer und Band nie heller als der Boden im Netzlicht + 6 L* (A2).

**B6.2 Fluss mit Tiefe** (Rostfluss; Eisgang nach dem Eisbruch):
- Wasserfelder ohne Land-Nachbar sind die Fluss-Mitte: `#101f24` statt `#14262b`. Der Fluss hat so eine dunkle Rinne und hellere Ränder.
- Statt der Wellen-Zeichen „~“: je Wasserfeld 1 Strömungsstrich 0,35 Felder, 1 px `#2b4a52`, parallel zur langen Achse des Flusses, Lage per `tileHash`. Statisch.
- **Grenze:** höchstens 1 Strich je Feld; kein Strich näher als 0,15 Felder am Ufer oder an der Brücke.

**B6.3 Gefrorener See** (Frostsee, Gletscher, Polarnacht): B3.2 gilt weiter, dazu B6.1 mit Schneeband. Der helle Rahmen um den See auf dem Gletscher fällt weg.

**B6.4 Der Gletscher** (Karte 13; `drawGlacier`, ersetzt dort die Hang-Striche – die Aussage „steil“ tragen jetzt die Bögen):
| Teil | Aussehen | Grenze |
|---|---|---|
| Fläche | `#2c3a48` deckend (L* 24, so hell wie der Pfad, nie heller) | Netzlicht nur halb (soft-light @ 0,10): im Licht bleibt er blau, Pixel R − B ≤ −12 |
| Ogiven (Fließbögen) | je 1,2 Felder Länge 1 flacher Bogen über die ganze Breite, Scheitel 0,25 Felder talwärts; 1,5 px `#dfe6ee` @ 0,22, darunter 1 px `#1e242c` @ 0,4 um 2 px versetzt | talwärts = Richtung der Hang-Pfeile; statisch |
| Spalten | wie heute (`crevasseOf`), aber nur in den 2 Randspalten des Gletschers, quer zu den Bögen | höchstens 1 je 2 × 2 Felder |
| Seitenmoräne | an beiden Längsrändern ein Band 0,18 Felder aus 8 Geröll-Punkten je Feld, Ø 0,05–0,09, `#4a4640` mit Kantenlicht wie Erz (B5.3, ohne Fleck); ersetzt dort das Schneeband | nie auf Pfad oder Seilbahn-Station |
| Seilbahn (Netz-Weg) | unverändert, liegt immer darüber (Ebene 5) | – |

**Prüfung B6:** Rostfluss W5 Zoom 1, Gletscher W5 Zoom 0,8, Salzküste W5 Zoom 1, je ein Screenshot. Ein Tester sagt ohne Text „Fluss“, „Gletscher“, „Küste“. Kein Ufer hat eine gerade Kante > 0,5 Felder außer Brücke, Pfad, Kai und Plattenrand. Pixel: Gletscher im Netzlicht R − B ≤ −12.
**Reihenfolge für den Lead:** B6.1 → B6.4 → B6.2. Keine neuen Bilder.
→ gebaut in v0.209–v0.211.

### K. Werk-Zustände: Vorrang und Frost (Art, 06.12., 07:40)

Befund v0.190.1 (Frostsee W7, Zoom 1, `tests/shot-steer.mjs`; QA 06.12.): Der ★ für Werk-Vorrang ist ≈ 12 px an der Werk-Ecke, neben dem Güter-Zeichen – man sucht ihn. Die Schmelze im Frost braucht 2,5-mal so lange, sieht aber aus wie jede Schmelze; den Grund findet man nur im Panel.
**Ziel:** Vorrang und Frost sind Zustände **am Gebäude**, lesbar ohne Panel. Gilt, sobald die Probe „Frost + Werk-Vorrang“ ein Ja hat. Werte in `THEME.factory.prio` und `THEME.factory.frost`.

**K1 ★ Vorrang** (Ebene 7, über dem Gebäude):
- **Abzeichen:** Scheibe Ø 0,38 Felder (≥ 18 px bei Zoom 1) `#161b18`, Rand 1,5 px `#ffd36b`, darin 5-zackiger Stern Ø 0,24 `#ffd36b`. Mitte bei (−0,36 | −0,36) ab Gebäudemitte (obere linke Ecke; oben rechts bleibt der Status-Chip aus I1). Der ★ steht für Vorrang wie der Knopf im Panel; an Türmen gibt es keinen ★ (D4).
- **Rahmen:** 2 px `#ffd36b` @ 0,55 um den Hallenkörper, 0,04 Felder Abstand, Radius 0,08. Statisch.
- **Umschalten:** Abzeichen und Rahmen Skala 0,7 → 1,1 → 1,0 (250 ms). Dazu ein Lichtpunkt Ø 0,16 `#ffd36b` @ 0,8, der einmal den Weg vom Lieferanten (z. B. Schmelze) zum Werk fährt (0,8 s, auf der Weg-Linie aus C1). Das Werk, das den Vorrang verliert: Abzeichen schrumpft in 200 ms weg, seine Kettenfarbe sinkt nach I2 auf @ 0,45, solange es wartet.
- **Grenze:** kein Puls in Schleife; höchstens 1 Lichtpunkt gleichzeitig. Unter Zoom 0,7 nur der Rahmen.

**K2 Frost an der Schmelze** (nur wo die Karte die Frost-Regel hat; Ebene 7, im Gebäude-Vorrender je Biom + Frost):
- **Reif:** auf jedem der 3 Sheddach-Zähne oben eine Kappe 0,035 Felder `#dfe6ee` @ 0,6; an der Hallen-Unterkante ein Schneeband 0,05 `#dfe6ee` @ 0,35; an der Vorderkante 3 Eiszapfen (Dreiecke 0,05 breit, 0,08 lang, `#c9d3dc` @ 0,55).
- **Takt:** Das „Licht im Takt“ (C3) läuft 2,5-mal langsamer (aus dem Rezept, nicht fest). Rauch: Abstand der Wölkchen × 2,5, Steiggeschwindigkeit × 0,6 – der Rauch steht träge über dem Schornstein. So sieht man „langsam“, ohne zu lesen.
- **Grenze:** Reif ist statisch (keine Teilchen) und deckt höchstens 30 % einer Zahn-Fläche (die Kettenfarbe I2 bleibt lesbar).

**Prüfung K:** Frostsee W8, Zoom 1: Ein Tester zeigt in < 1 s das Werk mit Vorrang und sagt ohne Panel, welche Schmelze im Frost steht.
**Reihenfolge für den Lead:** K1 → K2. Ein Screenshot Frostsee W8.
→ gebaut in v0.221.0. Prüfung 07.12., 13:37 (Frostsee W7, `tests/shot-factory-state.mjs`, Zoom 1,4): bestanden – Abzeichen und Rahmen am Werk sofort zu finden, Reif und Eiszapfen an der Schmelze sichtbar, Kettenfarbe bleibt lesbar.

### M1 (aus Kapitel M, Art 07.12., 06:37)
**M1 Läufer als Aufzieh-Automat** (ersetzt die Läufer-Zeile aus E1; gilt auch für den Körper des Schildträgers mit dessen Farbe):
| Teil (Zeichen-Reihenfolge) | Aussehen | Bewegung |
|---|---|---|
| Beine | wie heute (2 Striche, 0,12 Felder) | wie heute |
| Gehäuse | Kreis Ø 0,56 `#d9604c`, Kontur `THEME.outline` wie heute | – |
| Gesicht | Kreis Ø 0,38 `#7a2f27`, Mitte 0,03 Felder über der Gehäuse-Mitte (ersetzt den rosa Kern) | – |
| Auge | Kreis Ø 0,11 `#d4a24c`, mittig im Gesicht; darin Lichtpunkt Ø 0,04 `#ffd36b` oben links | – |
| Aufziehschlüssel | oben auf dem Gehäuse: Stiel 0,08 Felder, 2 px `#d4a24c`; Griff = 2 Kreise Ø 0,09 `#d4a24c` nebeneinander (Breite 0,20) | Griff dreht sich: Breite × (0,3 + 0,7 · \|cos((t + id) · 2π · 1,5)\|) wie der Propeller des Fliegers; Phase je Gegner, damit die Kolonne nicht im Gleichtakt blinkt |
- **Lesbarkeit (A2 angepasst):** Für Gegner gilt L* ≥ 55 am **Rand** (Gehäusering ≥ 0,09 Felder breit sichtbar) und am Auge; die Gesichtsfläche darf L* 25–30 haben. Rote Fläche je Läufer −45 %.
- **Treffer-Blitz** (F) wirkt auf Gehäuse und Gesicht; Auge und Schlüssel bleiben Messing.
- **Grenze:** unter Zoom 0,7 kein Auge-Lichtpunkt und Schlüssel ohne Drehung (fester Griff, Breite 0,14). Keine neuen Teilchen, keine Bilder.
→ gebaut in v0.220.0.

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
→ gebaut in v0.224.0. Prüfung 07.12., 19:37 (`tests/shot-lod.mjs`, Endlos W40 Start-Ansicht 24 px je Feld): Gold-Anteil 3,0 % (Grenze 3 %), je Gruppe ein Dreieck, die anderen leeren Türme als Punkt, Zoom 1,4 unverändert – bestanden. Gold liegt genau an der Grenze: kein neues Messing-Zeichen auf „Fern“ ohne Ausgleich.

### O. Erste Minute: Das Licht geht an (Art, 07.12., 19:37)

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

→ gebaut in v0.231.0 (ins Archiv 08.12., 13:37).


### R. Die Welle ist gehalten: Schichtende auf der Platte (Art, 08.12., 19:37) – gilt bei Tag und bei Nacht
Befund v0.261.0 (Kohlental W8 Tag, Gletscher W12 Nacht, 1180 × 820): Am Wellenende passiert auf der Karte nichts. Der letzte Gegner verschwindet, das Gold springt still nach oben, der Lohn steht nur im DOM (Bericht, Chip „Welle N geschafft ›“, Wellen-Knopf). Der wichtigste Moment jeder Runde – 25-mal je Partie – hat kein Bild. Mauritz (07.12.): „Das Aufbauen hat kaum Effekt“ gilt hier genauso für das Halten.
**Leitsatz: „Die Schicht ist vorbei – das Netz meldet sich, das Land atmet auf.“** Zeit 0 = Welle als gehalten gewertet (letzter Gegner weg). Werte in `CONFIG.anim.held`. Echtzeit, auch bei Tempo 3×.

**R1 Signal „gehalten“** (≤ 1,6 s):
1. 0–0,3 s **Die Straße wird still:** Pfad-Pfeile @ 0,20 → 0,08 (bleiben so bis zum Start der nächsten Welle, dann in 0,3 s zurück). Rote Tor-Dreiecke bleiben (sie zeigen die nächste Welle).
2. 0,2–1,2 s **Feierabend-Welle:** Vom HQ laufen Lichtpunkte `#ffd36b` Ø 0,12 Felder (wie P1.4) über **jede** Verbindung nach außen, 10 Felder/s; an Depots teilen sie sich. Weiter als 1,0 s Laufzeit: Tempo so erhöhen, dass alle bei 1,2 s ankommen. Jedes erreichte Stück: Kantenlicht 0,14 → 0,45 → 0,14 in 0,25 s (bei Tag: Ring `#ffd36b` @ 0,5, 1 px, r Fußabdruck + 0,1 Felder, 0,25 s). Türme: Lauf schwenkt in 0,3 s zurück in die Ruhe-Richtung (zum nächsten Pfad-Feld) – „Gewehr ab“.
3. 0,6–1,0 s **Flagge am HQ** (heute in `render.js` am rechten Dachrand): steigt von ⅔ auf volle Höhe, weht 2-mal schneller, dann wieder ruhig. Bei Wellenstart sinkt sie in 0,4 s auf ⅔ (im Kampf hängt sie tiefer).
4. 0,8–1,6 s **Gold kommt an:** Vom HQ fliegen k Münzen (k = min(6, ⌈Gold/10⌉)), Ø 10 px Bildschirm, `#d4a24c` mit Rand 1 px `#8a6a2c`, im Bogen (Scheitel 60 px über der Geraden) zum Gold-Zähler im HUD, 0,5 s je Münze, 60 ms versetzt. Der Zähler zählt beim Eintreffen der ersten Münze in 0,6 s hoch; daneben „+N“ in Patina `#7fbf9a`, 1,2 s. Lohn aus „Welle früh rufen“ fliegt als eigene Münze mit Ring `#7fbf9a`.
- **Bericht und Chip** erscheinen erst nach Schritt 4 (1,6 s), nie über dem Moment. Ruft der Spieler die nächste Welle vor 1,6 s: R1 bricht ab, Zähler springt auf den Endwert, Pfeile zurück.

**R2 Das Land atmet auf** (Fortschritt über die Partie, nutzt P3):
- Nach jeder 3. gehaltenen Welle wird **eine** Szenerie-Gruppe „bewohnt“, Reihenfolge nach Abstand zum HQ (nah zuerst), auch außerhalb des Netzes: Fenster `#ffd36b` @ 0,6 (im Netz bleibt P3 bzw. Q1), dazu ein Beet aus 3 Linien `#6a8a4a` (Tag) / `#2b3f32` (Nacht), 0,4 Felder, vor dem Haus. Das Fenster geht im Moment R1.4 an (0,3 s Einblenden).
- Wirkung: Nach 15 Wellen sieht die Platte anders aus als bei Welle 1 – der Spieler sieht, wie weit er die Front gehalten hat, ohne Zahl.
- Verliert der Spieler Leben in einer Welle, wird in dieser Welle keine Gruppe bewohnt (kein Abzug, nur kein Zuwachs). Speichern: nur die Zahl `heldClean` im State (oder aus der Wellen-Historie gerechnet, dann kein `SAVE_VERSION`).
- Im Endlos: alle 5 Wellen eine Gruppe, danach nichts mehr (höchstens 8, P3).

- **Grenze R:** R1 ≤ 1,6 s, ≤ 6 Münzen, ≤ 1 Lichtpunkt je Verbindung, kein Kamerawackeln, kein Text auf der Karte (nur „+N“ am HUD). Zählt nicht ins Unruhe-Budget (Information, A Regel 4). Unter Zoom 0,6 nur Schritt 1, 3 und 4. R2 ist still (Cache neu einmal je Welle, kein Rauch).
**Prüfung R:** Kohlental W3 (Bot `SOLID`, Tag und Nacht), Video 2 s ab Wellenende, 20 Bilder à 100 ms: in ≥ 12 Bildern ändert sich die Karte (heute 0). Ein Tester sagt ohne Lesen „Welle geschafft“. Hafenfestung W15 gegen W3: ≥ 4 bewohnte Gruppen. `perf-sl.mjs`: p95 im Wellenende-Bild steigt um höchstens 1 ms.
**Reihenfolge für den Lead:** R1 (Schritt 2 und 4 zuerst: größter Gewinn) → R2. Nach der Optik-Wahl, vor oder mit Q3.

→ gebaut in v0.267.0–v0.270.0 (ins Archiv 09.12., 07:37). Prüfung durch QA-Spaß 09.12.: 6/10, Verständlichkeit 6/10; Zähler „⌂ N“ und Schild „Neu bewohnt“ in v0.273.0 nachgebaut.

### S. Die Weiche zeigt sich am Stück: Ausbaupfade auf der Platte (Art, 09.12., 07:37) – gilt bei Tag und bei Nacht
Befund v0.275.0 (Rostfluss W2, 1180 × 820, Nacht): Die Weiche ist der Kern von Paket E (Mauritz: „Ausbaupfade für alle Gebäude, viele Stufen, klare Logik, Abzweigungen“), aber auf der Karte sieht man sie kaum. Nach der Wahl trägt das Stück nur 1–3 Kisten (0,24 Felder) oder zwei Messing-Pfeile (0,14–0,20) – HQ I, Leitstelle III und Zeughaus III haben dieselbe Silhouette. Die Vorschau „Neues Land“ zeigt 18 grüne **Quadrate** in Feldgröße: hart, kantig, wie Kacheln (gegen `style.txt`: „never square tiles“), und bei Tag grün auf grüner Wiese.
**Leitsatz: „Weiter wächst nach außen, stärker wächst nach innen und oben.“** Jeder Ausbaupfad im Spiel folgt dieser einen Formregel – auch künftige Fabrik-Weichen. Der Spieler liest den Weg eines Stücks an seiner Silhouette, ohne das Fenster zu öffnen. Werte in `THEME.depotBranch` (wird `THEME.branch`).

**S1 HQ (2 × 2 Felder) je Weg und Stufe** (Stufe = Ausbau nach der Wahl; Ebene 7, im Sockel-Vorrender, kein Bild pro Frame):
- **Leitstelle (weiter):** II: Signalmast an der rechten oberen Ecke, 0,08 × 0,55 Felder, Messing `#d4a24c`, oben eine Lampe Ø 0,14 in der Biom-Lichtfarbe (B/Q1). III: zwei Signal-Arme am Mast, je 0,30 Felder schräg nach außen, 2 px Kupfer `#c8743c`. IV: um das HQ ein Schienen-Kranz (Ring r 1,25 Felder, 2 px Messing @ 0,55) mit 4 Weichenzungen nach außen (je 0,25 Felder, an den Diagonalen). **Bewegung:** Die Lampe kreist, solange Träger am HQ fahren: Lichtkegel 40°, Länge 0,8 Felder, `#ffd36b` @ 0,10, 4 s je Umlauf; Pause und leeres Netz = Lampe steht. Zählt 1 im Unruhe-Budget.
- **Zeughaus (stärker):** II: links und rechts am Dachfuß je ein Kistenstapel (2 Kisten à 0,20 Felder, `#d09a5c`, Kante `#3a2716`, ein Messing-Band 1 px). III: die Dachkante bekommt 5 Zinnen (je 0,14 × 0,10 Felder, Sockelfarbe, Kantenlicht A2) – das HQ wird eine Festung. IV: über dem Tor ein Schild Ø 0,30 Felder, Kupfer, mit zwei gekreuzten Läufen 2 px `#f1ede4`. Keine Bewegung.
- **Türme mit Zeughaus-Bonus:** je Stufe eine Kupfer-Kerbe (Winkel 0,10 Felder, 2 px `#c8743c`) vorn am Sockel, höchstens 3. Sie liegt unter den Stufen-Ringen (D), nie darüber.

**S2 Depot (1 Feld) je Weg** (ersetzt Pfeile und Kisten aus v0.251.0):
- **Umschlag (weiter):** I: 2 Weichenzungen gegenüber (Messing, 0,22 Felder lang, 3 px, vom Ring nach außen, Ende mit Prellbock 0,08 Felder). II: 4 Zungen (Kreuz). Der Lichtkreis (B) wächst wie bisher mit dem Radius.
- **Arsenal (stärker):** I: im Ring 4 Kisten (je 0,16 Felder) in den vier Vierteln, die Lampe bleibt frei in der Mitte. II: 8 Kisten, je 2 übereinander (obere 0,03 Felder versetzt, Kantenlicht). Das Lager-Balken-Zeichen (v0.241.0) bleibt darunter.
- **Grenze S1/S2:** Kein Teil ragt mehr als 0,30 Felder über den Fußabdruck (Nachbarfelder bleiben lesbar). Unter Zoom 0,6 nur Mast, Zinnen und Zungen (die Silhouette), keine Kisten und Kerben. Höchstens 1 bewegtes Teil je Stück. Farben nur aus Messing, Kupfer, Kisten-Holz und Biom-Licht – kein Grün, kein Rot (die bleiben Netz-Vorschau und Gefahr).

**S3 Vorschau vor der Wahl: Land statt Kacheln** (ersetzt die grünen Feld-Quadrate aus v0.275.0):
- **„Neues Land“ (weiter):** die neue Netzfläche als weiche Form, Rand weich über 0,5 Felder (gleiche Maske wie B „Netzlicht“), Nacht: Biom-Lichtfarbe @ 0,14, Tag: Dunst weicht dort auf 0,10 (Q1). Am neuen Rand eine gestrichelte Messing-Linie 2 px, Strich 6 / Lücke 6 px, @ 0,70, läuft langsam (12 px/s) im Uhrzeigersinn. Gewonnene Turmplätze: Messing-Punkt Ø 0,10 Felder je Feld, höchstens 10. Keine gefüllten Feld-Quadrate, keine geraden Kanten länger als 1 Feld.
- **„Trifft härter“ (stärker):** goldener Ring um die betroffenen Türme bleibt (v0.275.0); dazu je Turm die Kupfer-Kerbe aus S1 als Geist @ 0,5.
- **Wahl getroffen:** Die Vorschau des anderen Wegs blendet in 0,3 s aus; der gewählte Teil fällt wie P2 „Ausbau Sockel“ auf das Stück (0,22 s, 6 Funken, Ring-Puls).

**S4 Formregel für jede künftige Weiche** (Fabriken, Förderer – Vorgabe, bevor sie gebaut werden): Weg „mehr/weiter“ = das Stück wird **breiter** (Fabrik: Halle +0,35 Felder nach rechts, Sägezahn-Dach 3 → 4 → 5 Zähne; Förderer: zweiter Rahmen daneben). Weg „besser/stärker“ = das Stück wird **höher und dichter** (Fabrik: Schornstein +0,15 Felder je Stufe, je Stufe ein Kupfer-Band; Förderer: Rahmen mit Zahnkranz). Die Dach-Steilseite behält immer die Kettenfarbe (I). Mehr als 2 Wege je Stück nie – sonst ist die Silhouette nicht mehr eindeutig.

**Prüfung S:** Rostfluss W11 Zoom 1, zwei Spielstände (Leitstelle IV + Umschlag II; Zeughaus IV + Arsenal II), Tag und Nacht: Ein Tester nennt für HQ und Depot den Weg ohne Fenster (4 von 4). Zoom 0,6: Mast und Zinnen noch unterscheidbar. Vorschau-Bild: keine Kachel-Kante (Pixel-Test: kein gerader Farbsprung > 48 px in der Vorschau-Ebene). `perf-sl.mjs`: p95 steigt um höchstens 0,5 ms (alles außer der Lampe im Vorrender).
**Reihenfolge für den Lead:** S3 (größter Gewinn, die Probe läuft jetzt) → S1 → S2. S4 gilt, sobald Paket E Fabriken anfasst. Kein Spielstand-Wechsel, keine Bilder.

→ gebaut in v0.276.0 (ins Archiv 09.12., 13:37). Prüfung Art (Rostfluss W2, Zoom 1, Nacht): Zeughaus IV + Arsenal II bestanden – Kistenstapel, Zinnen und Schild machen das HQ zur Festung, die Kisten im Depot-Ring sind klar. Leitstelle, Zoom 0,6 und Tag: offen für QA. S4 gilt weiter für jede künftige Weiche.

### P. Bauen hat Wirkung, das Land lebt im Licht (Art, 08.12., 06:37) – Antwort auf Optik D – gebaut in v0.246.0–v0.247.0, Prüfung offen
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

→ gebaut in v0.246.0–v0.247.0 (ins Archiv 09.12., 19:37). Prüfung P offen (QA).

### T. Panzer spricht: Abprall oder Durchschlag (Art, 09.12., 13:37) – erweitert F3, gilt bei Tag und bei Nacht
Befund v0.282.0 (Polarnacht W25, Bot `BRIDGE_P`, 1180 × 820, Zoom 1,2): Zwei Dampfkolosse (Panzerung 4) laufen durch das Netz. Ein Bolzen mit 3 Schaden (es kommt 1 durch) und eine Granate mit 24 Schaden sehen **gleich** aus: F3 zeigt bei jedem Treffer auf Panzer dieselben 3 goldenen Funken. Die Lektion „harte Treffer schlagen durch, viele kleine prallen ab“ steht nur als Text: im Endfenster („Dampfkoloss fällt zu spät“) und als Ursache „Bolzen prallen ab“ – nach 40 Minuten (QA-Spaß 09.12., Punkte 2 und 3). Dasselbe gilt ab Kapitel I für Panzerkäfer gegen Armbrust und für Säure, die Panzer frisst: Die Wirkung sieht man nicht.
**Leitsatz: „Was abprallt, sieht man abprallen.“** Der Spieler sieht in der ersten Panzer-Welle, welcher Turm beißt – ohne Fenster. Das macht auch Säure (ätzt Panzer) und Durchschlag-Linien auf der Karte wertvoll (Kurs SL Punkt 3).

**T1 Treffer-Grad** (reine Funktion `hitGrade(type, amount, pierce)` in `fxview.js` oder `sim/combat.js`, mit Test; keine Änderung am Spielstand, `fx` ist flüchtig): `r = 1 − hitDamage(type, amount, pierce + etch) / amount` (Rang-Bonus kürzt sich weg). Nur Gegner mit `armor` > 0. `damageEnemy` und der Splash-Treffer geben den Grad an ihr `pushFx({ kind: 'hit', … grade })`.
| Grad | Bedingung | Bild am Treffpunkt (Rand des Gegners, zur Quelle hin) | Körper-Blitz (F3) |
|---|---|---|---|
| **Abprall** | r ≥ 0,5 | Querschläger: Strich 0,35 Felder, 1,5 px, im Winkel ±35° (Seite nach `seed`) von der Einschlag-Richtung weg, Nacht `#c9cdd2` / Tag `#4a5058`, @ 0,8 → 0 in 160 ms. Dazu Ping-Ring Ø 0,12 → 0,30 Felder, 1 px, gleiche Farbe, @ 0,6 → 0 in 180 ms. | **aus** – nichts kommt durch |
| **Kratzer** | 0,2 ≤ r < 0,5 | wie heute F3: 3 Funken `#ffd36b` (Tag `#e07a2c`, Q2), 0,10 Felder, 200 ms | wie heute (80 ms) |
| **Durchschlag** | r < 0,2 | 4 Funken `#f08a3c`, 0,14 Felder, fliegen auf der Einschlag-Richtung **durch** den Gegner weiter (hinten aus), 220 ms. Dazu 1 Plattensplitter: Dreieck 0,08 Felder `#5b6068`, fällt 0,20 Felder nach unten, dreht 90°, @ 1 → 0 in 400 ms. | wie heute, Bosse 120 ms |
- **Säure:** Kippt ein Grad durch `etch` von Abprall auf Kratzer oder Durchschlag, zeigt der Treffer zusätzlich 2 Ätzblasen `#b5cf3c` (F3) am Treffpunkt. So sieht man: „Säure öffnet den Panzer.“
- **Ebene:** über dem Gegner-Körper, unter Zustands-Zeichen (F3) und Boss-Leiste. Splitter fallen auf den Pfad, nicht auf Gebäude (unter Ebene Gebäude beschneiden ist nicht nötig: 400 ms).

**T2 Am Turm: „prallt ab“ ohne Text.** Ein Turm, dessen Treffer in den letzten 4 s zu ≥ 60 % Abprall waren (mindestens 5 Treffer), trägt rechts oben am Sockel das Abprall-Zeichen: zwei kurze Striche im Winkel (Querschläger-Form), 0,16 Felder, 2 px, Nacht `#c9cdd2` / Tag `#4a5058`, @ 0,85. Ein- und Ausblenden 0,3 s. Nur in der Kampfphase. Tippt man den Turm, steht im Fenster der vorhandene Satz „Bolzen prallen ab“ (`armorWord`) – Bild und Wort sind ein Paar.

**T3 Grenze (Unruhe):** je Gegner höchstens 1 Abprall-Bild je 0,12 s (Bolzenhagel feuert sehr oft); auf der Karte gleichzeitig höchstens 12 Querschläger und 8 Splitter (älteste zuerst weg). Unter Zoom 0,6 (N): nur Ping-Ring und Abprall-Zeichen am Turm, keine Striche und Splitter. Kein Querschläger länger als 0,35 Felder, keiner in Rot oder Violett. Darüber flimmert der Pfad an jedem Boss wie Regen – dann zuerst die Zahl 12 senken, nicht die Dauer.

**Prüfung T:** Polarnacht W25, zwei Spielstände mit Meisterstufe (harte Linie: Scharfschütze + Großkaliber; breite Linie: Bolzenhagel + Sperrfeuer), Zoom 1,2, je 3 s Kampf: Ein Tester sagt ohne Fenster, welche Linie den Koloss beißt (2 von 2). Dazu Kohlental, erste Panzerkäfer-Welle, Armbrust ohne Durchschlag: Abprall-Zeichen an der Armbrust sichtbar. Test: `hitGrade` für Läufer (immer kein Grad), Käfer mit Bolzen 3 (Abprall), Koloss mit 24 (Durchschlag), Käfer mit Säure (Grad kippt). `perf-sl.mjs` W25: p95 steigt um höchstens 0,3 ms.
**Reihenfolge für den Lead:** T1 Abprall + Durchschlag (größter Gewinn, passt zur Probe „Meisterstufe im Finale“) → T2 → Säure-Blasen. Keine Bilder, kein Spielstand-Wechsel.

→ gebaut in v0.284.0 (ins Archiv 09.12., 19:37). Prüfung T offen (QA, Polarnacht W25).

### V. Messing gehört dem Spieler: Flieger als Segler (Art, 09.12., 19:37) – gebaut (Flieger-Werte in `theme.js`), ersetzt in E die Farbe des Fliegers, gilt bei Tag und bei Nacht
Befund v0.290.0 Eisgang W12 (Probe „Sperrfeuer“, Nacht): Der Schwarm über dem Fluss ist eine Reihe Messing-Rauten `#c9a35a` mit dunklem Kreis – fast die Farbe meiner Verbindungen `#d4a24c`, der Rauten auf dem Luftweg und der Güter-Kisten. Er liest sich wie ein Förderband meines Netzes, nicht wie ein Angriff. Trudelnde Flieger erkennt man nur an der Neigung. Genau diese Probe fragt aber: „Wo trifft die Flak den Schwarm?“
**Leitsatz: „Messing gehört dem Spieler.“** Kein Gegner trägt Messing oder Gold als Fläche (Ausnahme: das Zahnrad, das ein zerstörter Gegner fallen lässt, und der Metallrand der Bosse, E3.3).

**V1 Der Flieger als Segler** (`THEME.enemies.flyer`; Form bleibt die Raute aus E, 0,54 × 0,40 Felder):
| Teil | Wert |
|---|---|
| Bespannung (Fläche) | Segeltuch `#e6e0d2`, Tag und Nacht gleich |
| Vorderkante (die 2 Rautenseiten in Flugrichtung) | Signalrot `#d9604c`, 2,5 px – wie beim Läufer: Rot ist der Rand (M) |
| Rumpf | Strich 0,30 × 0,06 Felder `#3a2a22` längs der Flugrichtung (statt Messing-Kreis) |
| Kontur, Schatten, Propeller | wie heute: `#1a1f1c` 1,5 px, Bodenschatten, Scheibe `#f1ede4` @ 0,3 |
- **Trudeln (Sperrfeuer):** zur Neigung dazu wird das Tuch `#9a948a` (angesengt), die Vorderkante blinkt @ 1 ↔ 0,4 alle 0,25 s, Rauch wie heute. Trudelnde erkennt man in einem Blick am grauen Tuch.
- **Luftweg** (Probe Luftweg, `theme.js`): Strichlinie und Rauten in `#d9604c` @ 0,45 statt Messing – der Weg der Gegner, nicht mein Weg.
- **Grenze:** Segeltuch nur für Flieger. Je Flieger genau ein rotes Element (die Vorderkante). Auf Schnee (III) ist Tuch : Boden nur ≈ 1,2 : 1 – dort tragen Kontur 1,5 px und Schatten @ 0,35 die Form, beides Pflicht.
**Prüfung V:** `node tests/shot-sperrfeuer.mjs` W12 und Frostsee W8: Ein Tester zeigt ohne Text auf „die Gegner in der Luft“ und „die getroffenen“ (2 von 2). Pixel: kein Flieger-Pixel mit Farbabstand < 40 zu `#d4a24c`.
**Reihenfolge für den Lead:** V1 Farbe und Rumpf → Trudeln → Luftweg. Keine Bilder, kein Spielstand-Wechsel.

### W. Winterfront: Wintertag, nur die Polarnacht ist Nacht (Art, 12.12., 07:37) – Kapitel III, ergänzt Q3 Spalte III und B3, Probe vor der Optik-Wahl
Befund v0.293.16 Polarnacht W12 (Bot, 1180 × 820, Nacht): Rund zwei Drittel der Platte sind fast schwarz (außen `#181c23`), Schnee sieht man nicht, die Wälder sind kleine dunkle Dreiecke, das Ganze liest sich wie ein Meer bei Nacht. Nur das Netzlicht um den Fluss ist schön. Kohlental W9 bei Tag (gleicher Lauf): Wiese, Pfad, Gebäude und Gegner trennt man sofort.
**Messung (WCAG, warum Aufhellen bei Nacht nicht reicht):** Boden heute `#262d36`: Pfad 1,26 : 1, Turmsockel `#3a4049` 1,33 : 1. Boden heller (`#343e4b`): Pfad 1,02, Sockel 1,04 – die Gebäude verschwinden. Ein mittelheller Boden ist eine Falle. Bei Tag (Q3, Schnee `#c3ccd6`): Pfad 6,1, Sockel 6,4. **Darum: Kapitel III bei Tag – Schnee ist hell, das Dunkle (Pfad, Gebäude, Gegner) steht darauf.**
**Schärfung des Leitbilds:** „Eine Modellbahn im Wintertag. Die Nacht ist ein Ort, kein Grundbild: nur die Polarnacht (Finale) bleibt Nacht.“ So bekommt das Finale ein eigenes Gesicht, und das Netzlicht wirkt dort stärker, weil man es vorher nicht sah.

**W1 Wintertag** (Biom `winterDay`, Werte Q3 Spalte III, Q1 und Q2 gelten): tiefe Sonne von oben links, Schlagschatten `rgba(40,55,90,0.28)` mit Versatz (+0,14 | +0,10) Felder (länger als in I, weich 4 px). Wald: Krone `#4d6660` mit Schneekappe `#f1f4f6` @ 0,8 oben links (0,5 der Krone). Eis `#a9c3d6`, Rand `#5d7487` 2 px. Die eingeschneite Lok (B3.4): Körper `#4a413b`, Schnee `#ffffff` @ 0,7.
**W2 Spur im Schnee – die Wege wachsen sichtbar** (nur `winterDay`, unter der Linie aus C, Ebene 2):
| Stufe (C) | Spur im Schnee (unter der Linie) | Linie |
|---|---|---|
| 0 Pfad | Fußspur: Punkte Ø 0,06 Felder `#8e9cab` @ 0,55, paarweise, alle 0,2 Felder | keine Strichlinie (weiß auf Schnee verschwindet) |
| 1 Karrenweg | Furche 0,22 Felder `#9aa6b3` @ 0,5, weicher Rand 2 px | Kupfer wie C |
| 2 Gleis | geräumtes Bett 0,34 Felder `#7e8a98` @ 0,55, Rand Schneewall `#ffffff` @ 0,6, 1,5 px je Seite | Gleis wie C |
- Ein Stufen-Wechsel räumt die Spur mit der Linie (C „Wachsen“, 1,2 s). **Grenze:** Spur ≤ 0,34 Felder breit und @ ≤ 0,6; die Spur ist nie dunkler als der Pfad der Gegner (`#4a413b`), sonst liest man sie als Weg der Gegner.
**W3 Gegner und Effekte auf Schnee:** Läufer, Panzerkäfer und Netz-Gegner (Violett) bleiben gleich (Kontrast ≥ 3 : 1). Flieger nach V mit Kontur 1,5 px und Schatten @ 0,35 (Pflicht). Treffer: statt goldener Funken ein Schnee-Hauch `#ffffff` @ 0,6 → 0 in 0,25 s, Ø ≤ 0,4 Felder; Rauch `#6a6660` @ 0,45 (Q2). **Grenze:** höchstens 12 Schnee-Hauche gleichzeitig, sonst flimmert die Platte.
**W4 Polarnacht bleibt Nacht, aber kühl statt schwarz** (gilt für jede Winter-Karte, die nachts gezeichnet wird): Abdunkeln `#06080c` @ 0,45 → `#0b1424` @ 0,30 (blau, nicht schwarz). Schneewehen als Mondkanten: Bogen 1,0–1,5 Felder, Oberkante `#c9d3dc` @ 0,18, 1,5 px, höchstens 6 % der freien Felder. Waldkappen `#c9d3dc` @ 0,6 (heute 0,5). Ziel: Boden außen ≥ `#1f2733` (heute `#181c23`), innen : außen bleibt ≥ 1,15 : 1. **Grenze:** Mondkante ≤ 0,22, sonst sieht der Schnee wie Wellen aus.
**Prüfung W:** `node tests/shot-frostsee.mjs` W8 bei Tag neben Nacht, `node tests/shot-polarnacht.mjs` W12. Pixel nach Q2 (Spalte III) und W4. Ein Tester sagt ohne Kartennamen „Winter“ und zeigt ohne Text auf „hier fährt viel“ (Gleisbett). Alles Werte in `THEME`, Gelände im Cache: kein Aufwand je Bild.
**Reihenfolge für den Lead:** W4 (nur Werte, gilt sofort) → W1 als Probe auf Frostsee (`CONFIG.dayPlate` + `winterDay`) → W2 → W3. Keine Bilder, kein Spielstand-Wechsel.

### U. Das Gebirge hat Relief (Art, 09.12., 19:37) – Kapitel II, gilt bei Tag und bei Nacht, ersetzt die Streu-Höhenlinien aus B2 – U1, U2, U4 gebaut in v0.293.0; offen nur U3 (Massiv, steht in `ART.md` unter Y)
Befund v0.290.0 Bergpass W10 (Bot `FOOT_P`, 1180 × 820, Nacht): Klar ist nur der Serpentinen-Pfad. Die Höhenlinien stehen als rund 40 einzelne Kringel über der ganzen Platte (`feature.share` 0,06 je freies Feld) – sie lesen sich wie Wasserringe oder Fingerabdrücke, nicht wie Berge. Der Hang ist ein senkrechtes Band aus Zäunen und Pfeilen und sieht aus wie ein Strichcode. Außerhalb des Netzlichts ist der Boden fast schwarz (`#1f2428` unter Dämmerung 0,18). Ein Gipfel steht allein oben links. Niemand sagt hier „Gebirge“. Die Küsten-Karten haben dieselben Streu-Kringel (`coast.feature`). Q3 hat das für den Tag schon geregelt; U gilt unabhängig von der Optik-Wahl.
**Leitsatz: „Ein Berg ist eine Form, kein Muster.“** Wenige große, geschlossene Formen mit Licht von oben links statt vieler kleiner Zeichen.

**U1 Kuppen statt Kringel** (`THEME.biomes.mountain/coast.feature`, im Gelände-Cache, `terrainview.js`):
- Je Karte 2–3 Kuppen (Küste 1–2). Ort: freie Fläche ≥ 3 × 3 Felder, Mitte ≥ 2 Felder von Pfad, Bauplatz und Wasser; Ort aus dem Karten-Seed (gleich bei jedem Laden).
- Je Kuppe 4 geschlossene Ringe (Küste 2), Abstand 0,35 Felder (Küste 0,5), äußerer Radius 1,4–2,0 Felder. Form: Kreis mit Radius-Rauschen ±12 % (6 Stützpunkte, weich verbunden), alle Ringe einer Kuppe gleich verformt. Strich 1 px; Nacht `#e8efe9` außen @ 0,08 → innen @ 0,16; Tag Q3 `#4a5a52` @ 0,22.
- **Hanglicht:** je Kuppe eine weiche Fläche bis zum äußeren Ring, linearer Verlauf 135°: oben links Licht (Nacht `#e8efe9` @ 0,05, Tag `#ffffff` @ 0,10), unten rechts Biom-Schatten @ der Hälfte seines Werts. Rand weich 0,3 Felder.
- Außerhalb der Kuppen kein Kringel mehr (`share` 0). Pfad, Gebäude und Turmplätze werden ausgespart.
- **Grenze:** ≤ 3 Kuppen, ≤ 4 Ringe, Hanglicht ≤ 0,12. Darüber sieht die Platte wie eine Zielscheibe aus.

**U2 Der Hang als Bergstriche** (jede Karte mit `slope`; ersetzt Pfeile und Zaun-Raster auf dem Hang):
- Bergstriche nach Q3 (0,35 Felder, 1,5 px, alle 0,25 Felder, zur Unterkante halb so lang); Nacht `#e8efe9` @ 0,18, Tag `#5e6a62` @ 0,45. Oberkante: Linie 2 px (Nacht `#e8efe9` @ 0,25, Tag `#4a5a52` @ 0,5).
- Boden auf dem Hang: Verlauf von der Oberkante (Boden +4 % Helligkeit) zur Unterkante (−6 %). So kippt das Band sichtbar.
- Lawinenzäune nur an der Oberkante, höchstens 3 je Karte, je 0,8 Felder. Keine Pfeile auf dem Hang (die Striche zeigen die Richtung).
- `slopeFlash` (Lehrmoment) lässt die Striche 1,6 s heller laufen statt das ganze Band.
- **Grenze:** Striche ≤ 25 % der Hang-Fläche; genau ein Zeichen-Typ je Hang.

**U3 Das Massiv:** Der Gipfel (`landmark`, B2) bekommt 2 Nachbarn aus derselben Zeichnung, 60 % und 45 % groß, links und rechts, 0,7 Felder nach oben versetzt (hinten). Eine Kette statt eines Kegels. Nur auf Feldern ohne Bauplatz. Kein neues Bild.

**U4 Nacht in Kapitel II: kühl und klar, nicht schwarz** (nur solange Kapitel II nachts gezeichnet wird; bei „Tag“ gilt Q3): `mountain.ground` `#1f2428` → `#252c32`, `coast.ground` `#1d2429` → `#232b31`, `light.duskA` 0,18 → 0,12. Ziel: Höhenlinie : Boden außen ≥ 1,3 : 1; Boden innen : außen bleibt ≥ 1,15 : 1 (das Netz bringt weiter das Licht).

**Prüfung U:** `node tests/shot-bergpass.mjs` W10 (Nacht; bei „Tag“ auch Tag): Ein Tester sagt ohne Kartennamen „Gebirge“ und zeigt auf „hier geht es bergab“. Pixel: höchstens 3 Ring-Zentren, kein Ring auf dem Pfad. Alles im Gelände-Cache: kein Aufwand je Bild.
**Reihenfolge für den Lead:** U1 (größter Gewinn, auch Salz- und Messingküste) → U2 → U4 → U3. Keine Bilder, kein Spielstand-Wechsel.

### X. Die Anlage bei Tag: Modellhäuser statt Kacheln (Art, 12.12., 13:37) – nur Tag-Karten (`CONFIG.dayPlate`), ergänzt I1 und Q2 – gebaut in v0.302.0 (X2) und v0.303.0 (X1), Prüfung 12.12., 19:37 bestanden
Befund v0.300.1 Frostsee W10 bei Tag (Bot `FLAK_F`, 1180 × 820): Auf dem Schnee ist das Netz ein Haufen schwarzer Stempel. HQ, Labor, Rohstoff-Platten und Werkhallen sind gleich dunkle Flächen mit hellem Icon – flach wie App-Symbole. Bei Nacht verdeckt das Dunkel das; bei Tag sieht jeder: Hier steht keine Modellbahn-Anlage, hier liegen Kacheln. Dazu: Die Flak-Abdeckung des Luftwegs ist ein goldenes Band (`airway.cover.core` `#ffd27a`, Halo 11 px) quer über die Karte, mitten durch das HQ. Bei Tag liest es sich wie eine Messing-Strecke (bricht A, Regel 2: Gold ist das Netz des Spielers).
**Leitsatz: „Ein Haus hat ein Dach und eine Wand.“** Bei Tag kommt die Tiefe aus zwei Flächen und dem Schlagschatten (Q2), nicht aus Licht. Der Körper bleibt dunkel genug für Q2 (≥ 4 : 1 zum Boden).

**X1 Dach und Südwand** (Werkhalle, Labor, HQ, Vorposten; Werte in `THEME.role.day`, Zeichnung im Gebäude-Cache, nicht je Bild):
- Unten an jedem Körper ein **Wandstreifen 0,10 Felder** hoch, das Dach darüber um 0,10 nach oben versetzt. Gesamthöhe bleibt ≤ 0,76 Felder (I1), also wird das Dach 0,10 kürzer. Wand = Dachfarbe −12 L*.
- **Dachkante** oben und links 1 px, Dachfarbe +14 L* (Sonne oben links wie W1 und Q2). Kein Kantenlicht A2 bei Tag.
- **Material je Rolle** (Dach / Wand); Kontrast zu Wiese und Schnee gemessen ≥ 4,3 : 1:
  | Rolle | Dach | Wand | Merkmal bleibt |
  |---|---|---|---|
  | Werkhalle | Ziegel `#5a3a2e` | `#432a21` | Sheddach-Zähne in Kettenfarbe (I2), Schornstein |
  | Labor | Patina `#284c4c` | `#1c3636` | Kolben-Symbol |
  | HQ, Vorposten | Schiefer `#33302c` | `#24221f` | Messing-Feld und Zahnrad wie heute, Flagge |
- **Rohstoff-Platte** bleibt Biom-Boden +8 L* (I1), dazu nur eine Unterkante 0,05 Felder `#1a1f1c` @ 0,5: Sie liegt flach, sie steht nicht.
- Netz-Knoten (Messing-Ringe) und Türme bleiben wie sie sind: Ringe liegen flach, Türme haben ihren runden Sockel.
- **Grenze:** Wand ≤ 0,12 Felder, sonst kippt die Draufsicht in eine Schrägsicht, und Status-Chip und Munitionsbalken (I1) rutschen. Keine Fenster, keine Ziegel-Textur (unter 3 px bei Zoom 1 ist es Rauschen).

**X2 Flak-Sperre bei Tag: Kreuzstiche statt Gold** (`airway.cover.day`; bei Nacht bleibt das Gold – dort ist es Licht):
- Wo eine versorgte Flak den Luftweg erreicht: die rote Strichlinie wird durchgezogen (`#d9604c` @ 0,55, 2,5 px) und trägt alle 0,6 Felder ein **Kreuz** Ø 0,22 Felder, 2 px, `#2a2f2c` @ 0,75 (Splitter-Sperre). Kein Halo.
- Flak ohne Schrapnell oder Netz: wie heute rote kurze Striche (`dry`), ohne Kreuz.
- Bau-Vorschau (`gain`): die Kreuze der neuen Strecke pulsieren 2,2 s zwischen @ 0,4 und @ 0,9 – kein heller Streifen.
- **Grenze:** Kreuze nur auf gedeckten Stücken, ≥ 0,6 Felder Abstand, nie heller als der Boden. Kein Gold, kein Messing, kein Patina-Grün auf dem Luftweg bei Tag.

**Prüfung X:** `node tests/shot-frostsee.mjs` W10 (Zoom 0,8 und 1,7) und `node tests/shot-day.mjs` Kohlental W3. Ein Tester sagt zur Anlage „kleine Häuser“, nicht „Symbole“, und folgt ohne Text dem Messing nur über Wege und Gleise. Pixel: auf dem Luftweg kein Pixel mit Farbton 35–50° und Sättigung > 40 % (Gold); Kontrast Dach : Boden ≥ 4 : 1 je Rolle (`day-plate.test.js`).
**Reihenfolge für den Lead:** X2 (Werte und ein Zweig in `airview.js`, größter Lesbarkeits-Gewinn) → X1 Werkhalle und HQ → Labor und Platte. Keine Bilder, kein Spielstand-Wechsel. Fällt die Optik-Wahl auf „Nacht“, gilt X nur auf Frostsee und Kohlental.

### Y. Tag auf allen Karten: der Rollout (Art, 12.12., 19:37) – gebaut (v0.316.0–v0.321.0), archiviert 13.12., 19:37
Befund Bergpass W10 bei Nacht (Bot `FOOT_P`, v0.306.0, 1180 × 820): Boden außen L* 16, im Netz L* 22, Pfad L* 27 – die Leiter A2 stimmt, aber alles außer den Gebäuden liegt unter L* 27. Kuppen (U1) und Bergstriche (U2) sind gebaut, man sieht sie kaum. Zum Vergleich Frostsee bei Tag: Schnee L* 81, jedes Teil liest sich sofort. Heute zeigen nur 2 von 15 Karten den Tag (`CONFIG.dayPlate`: Kohlental, Frostsee). Spielt Mauritz Kapitel II, sieht er wieder die dunkle Platte, die er „hässlich“ nannte.
**Leitsatz: „Eine Anlage, ein Licht.“** Alle Karten außer der Polarnacht liegen bei Tag. Die Nacht ist ein Ereignis (Polarnacht, Endlos-Nacht J1), kein Grundzustand.

**Y1 Reihenfolge und Palette je Karte** (je Schritt ein Paket; nach jedem Schritt `shot-day.mjs` der Karte, W3, gleicher Bau):
| Schritt | Karten | Palette | Neu zu zeichnen |
|---|---|---|---|
| 1 | Messingküste, Kupferschlucht, Rostfluss, Eisenkessel | `day` (Q3 I) – nur in `dayPlate` eintragen | Brücke Rostfluss: Deck `#8a6a48`, Fugen `#5e4630`, Geländer Messing; Deck : Wasser ≥ 2 : 1 |
| 2 | Bergpass, Ausgeschöpft | neu `mountainDay` = Q3 II mit Höhenlinien | Hang Y2, Tagebau Y3 |
| 3 | Salzküste, Vorposten, Hafenfestung | neu `coastDay` = Q3 II ohne Höhenlinien, Kuppen U1 mit Tag-Werten | Brandung Y2 |
| 4 | Eisgang, Gletscher, Nordlager | `winterDay` (W, gebaut) | Eisbruch und Gletscher-Zunge prüfen: Risse `#5d7487` @ 0,5 auf Eis `#a9c3d6` |
| – | Polarnacht | bleibt Nacht (W4) | – |
- Feldzug-Pläne (`THEME.plan`) und HUD ändern sich nicht. Die Kapitel-Titelbilder bleiben Dämmerung: Sie sind der Blick „von der Front zurück“, die Karte ist die Anlage auf dem Tisch.

**Y2 Kapitel II bei Tag – was Q3 noch nicht festlegt:**
- **Hang (Bergpass, ersetzt die Strich-Fläche aus U2 und Q3):** Bergstriche Tag `#5e6a62` @ 0,45 nur in den **oberen 2 Feldern** unter der Oberkante, darunter nur der Boden-Verlauf (+4 % → −6 %, U2). Die Striche stehen in Reihen versetzt (Ziegelverband), nicht im Raster. Grund: Das heutige Feld aus gleich langen Strichen über die ganze Breite liest sich wie Regen oder ein Lineal.
- **Brandung (Küsten):** am Ufer ein Streifen Sand `#cbbf9a` 0,15 Felder, davor Gischt `#f4f1e8` @ 0,5, 2 px, folgt der Uferlinie mit 0,1 Feldern Abstand. Gischt bewegt sich nicht (Unruhe-Budget gehört den Gegnern).
- **Salz:** Feld `#e4e1d6`, Rand `#8a8578` 1,5 px (Q3) – Salz ist heller als der Boden, darum immer mit Rand.

**Y3 Tagebau bei Tag (Ausgeschöpft):** Stufen nicht mit Schwarz abdunkeln (`TERRACE.shade` `#05070a` macht bei Tag Schmutz, Q1). Bei Tag: jede Stufe tiefer = Boden −5 L* und 4 % kühler (Richtung `#8a9296`); Kante oben Sand `#e2d6b8` 2,5 px, Schatten darunter `rgba(30,40,45,0.28)` 0,16 Felder (Biom-Schatten Q3). Grenze: tiefste Stufe ≥ L* 50, sonst kippt der Kontrast Pfad : Boden unter 3,5 : 1.

**Y4 Bei „Nacht“** (gebaut in v0.310.0; U3 und die Strich-Reihen gelten auch bei Tag, dort nur mit den Tag-Werten aus Y2): nur U3 (Massiv: 2 Nachbar-Gipfel 60 % und 45 %, 0,7 Felder nach oben versetzt) und die Bergstrich-Reihen aus Y2 mit Nacht-Werten (`#e8efe9` @ 0,18).
**Grenze Y:** Je Karte höchstens 6 Bodenfarben (Q3). Kein Schritt ändert Messing, Kupfer, Güter- oder Gegnerfarben.
**Prüfung Y:** `shot-day.mjs` je Karte W3: Boden : Pfad ≥ 3,5 : 1, Körper : Boden ≥ 4 : 1 (`day-plate.test.js` je Karte in `dayPlate`). Die 14 Tag-Karten nebeneinander bei 300 px Breite: Jedes Kapitel hat ein eigenes Grundlicht (I warm-grün, II kühl-grau, III weiß-blau).
**Bilder – Prüfung 13.12., 13:37 (Feldzug 1180 × 820, Ende Kapitel I nach Eisenkessel): bestanden, keine Bestellung.** Feldzug und Endfenster sind dunkle Rahmen in der Sprache des HUD (Kopfleiste `#1a1f1c`); das Bild liegt dort @ 0,55 unter einem Schleier @ 0,55 (H2). Ein Tag-Bild würde darunter grau und flach – Dämmerung trägt den Rahmen besser. Regel bleibt (Y1): Titel- und Endbilder = Dämmerung, „Blick von der Front zurück“. Rest: Das Kapitel-III-Titelbild zeigt Nacht mit Schneefall; das passt zum Finale (Polarnacht), nicht zu Frostsee – bleibt, kein Geld dafür.
**Vorab-Prüfung Y1 Schritt 1 (13.12., 07:37, Rostfluss W8, Bot `BRIDGE_R`, `dayPlate` nur im Test um `rostfluss` ergänzt):** Ohne neuen Code liest sich die Karte bei Tag sofort (Wiese, Pfad, Türme, Wald, Häuser). **Ein Fehler:** Der Fluss bleibt Nacht-Wasser (`shoreArt.river.deep` `#101f24`, oben grau `#4a5654` mit dunklen Strichen) und nur sein Rand nimmt das Tag-Wasser `#5f9cb2`. Er liest sich als schwarze Schlucht oder Straße. → Y5.
**Y5 Fluss bei Tag** (alle `river`-Felder auf Tag-Karten, gilt mit Schritt 1): Mitte `#3f7a92` (Q3 Meer; Wiese : Fluss 2,5 : 1), Rand `#5f9cb2` wie heute, Strömungs-Striche `#ffffff` @ 0,35, 1 px (statt `#2b4a52`). Ufer: Kies `#a89f86` 0,08 Felder. Brücke: Deck `#c9a878` (Deck : Fluss 2,1 : 1, ersetzt `#8a6a48` aus Y1), Fugen `#8a6a48`, Geländer Messing, darunter Schatten auf dem Wasser `rgba(20,40,50,0.35)` 0,08 Felder. Grenze: Fluss nie dunkler als `#3f7a92` (sonst wieder Schlucht), Striche ≤ 1 je Feld.

### AA. Das Netz bei Tag: Pfad, Damm, Gleis (Art, 13.12., 13:37) – ersetzt C1-Werte auf `coalDay`, `mountainDay`, `coastDay` – AA1, AA2 gebaut (v0.324.0; `coalDay` = Biom `day`)
**Befund (Bergpass W10 bei Tag, Bot `FOOT_P`, v0.323.2, 1180 × 820):** Gelände, Pfad, Gebäude und Türme liest man sofort – aber **das Netz ist das schwächste Teil im Bild.** Die Wege tragen noch die Nacht-Werte aus C1: Stufe 0 ist `#f1ede4` @ 0,20 gestrichelt auf Salbei `#b4bba6` (Kontrast ≈ 1,05 : 1, man sieht sie nicht), die schwarze Kante @ 0,25–0,35 unter Karrenweg und Gleis macht bei Tag graue Schmutz-Bänder (Q1: „nie abdunkeln“). Messing `#d4a24c` direkt auf der Wiese `#a9b57c` hat **1,06 : 1** – bei Tag verschwindet genau das Material des Leitbilds. Nur der Winter hat eigene Spuren (W2).
**Leitsatz: „Messing liegt nie auf Gras.“** Bei Tag steht jedes Metall des Netzes (Kupfer, Messing) auf einem dunklen Bett. Das Netz wird damit das klarste Liniensystem der Platte – eine Modellbahn, die man von oben erkennt.

**AA1 Wege je Stufe bei Tag** (Werte in `THEME.biomes.<b>Day.way`, Kapitel I und II gleich; Winter behält W2 darunter und nimmt nur Metall und Bett von hier):
| Stufe | Unten → oben | Kontrast-Ziel |
|---|---|---|
| 0 Pfad | durchgehende Linie (keine Striche) `#7a6646` @ 0,7, 0,08 Felder, runde Enden – ein Trampelpfad im Gras | Pfad : Boden ≥ 1,8 : 1 |
| 1 Karrenweg | Damm `#4a3826` @ 0,9, 0,13 Felder, runde Enden; darauf Kupfer `#c8743c` 3 px | Damm : Boden ≥ 3 : 1 · Kupfer : Damm 3,2 : 1 |
| 2 Gleis | Schotterbett `#6f675c`, 0,30 Felder, Rand `#4c453c` @ 0,5 1 px, Schlagschatten Q3 (+0,04 Felder); Schwellen `#3a2d20` 2 px, 0,24 Felder lang, alle 0,25 Felder; zwei Schienen Messing `#d4a24c` 1,5 px, Abstand 0,14 Felder | Messing : Bett ≥ 2,4 : 1 |
- **Wachsen (C1) bei Tag:** Funke `#e07a2c` statt `#ffd36b` (Q2). Gesperrt (C1): Stufe bleibt, Deckkraft 0,35 – auch das Bett.
- **Gekappt (Saboteur):** rote Striche `#e5604f` @ 0,8 wie C1, dazu wird das Bett in der Lücke 0,4 Felder ausgespart (Gras sichtbar) – „hier ist der Weg weg“.
- **Pfad ≠ Weg (A2) bei Tag:** Das Gegner-Band ist ≥ 0,8 Felder breit und hat nie Metall. Ein Weg ist ≤ 0,30 Felder breit und hat ab Stufe 1 immer Metall. Darum darf der Damm dunkel sein.

**AA2 Träger bei Tag:** Kiepe (Gut-Marke) bekommt eine Kontur 1 px `#2a2f2c` (helle Güter wie Bolzen sonst 1,3 : 1 auf Salbei). Lore und Zug bleiben (Körper `#3e434b` / `#3a3330`, auf hellem Boden ≥ 5 : 1). Unter Zoom 0,7 bleiben alle Träger Kiepen (C2).
**AA3 Messing an Knoten:** Depot-Ring und HQ-Rand stehen schon auf dunklem Teller – so bleibt es. Neue Messing-Teile auf der Karte (Schilder, Ringe, Marken) brauchen bei Tag immer einen dunklen Grund ≥ 2,4 : 1; sonst ist Messing dort falsch.
**Grenze AA:** Dunkle Betten (Damm + Schotter) decken ≤ 8 % der sichtbaren Kartenfläche bei Zoom 1; darüber wird das Netz ein dunkles Gekritzel – dann zeigen parallele Wege nur den mit der höchsten Stufe (C1, Abstand < 0,3 Felder). Kein Weg ist breiter als ein Drittel des Gegner-Bands. Keine Bewegung auf den Betten (Unruhe-Budget A4 bleibt bei Trägern und Gegnern).
**Prüfung AA:** `node tests/shot-day.mjs berg de 10 bergpass` und `kohl de 5 kohlental` (Kohlental W5 zeigt alle drei Stufen, C1): Stufe 0 : Boden ≥ 1,8, Damm : Boden ≥ 3, Messing : Bett ≥ 2,4 (Pixel-Test in `day-plate.test.js`). Ein Tester zeigt in 3 s auf jeden Weg und sagt, welcher am meisten trägt (Gleis).

**Prüfung AA, 13.12., 19:37 (Kohlental W5 Bot `SOLID`, Salzküste W14 Bot `ACID_S`, v0.327.4, 1180 × 820): bestanden.** Der Trampelpfad liest sich als erdbraune Linie, Kupfer liegt auf dem Damm, das Gleis an der Salzküste ist eine Modellbahn (Schotter, Schwellen, zwei Messing-Schienen, Loren darauf). Das Netz ist jetzt das klarste Liniensystem der Platte. AA3 bleibt Regel.

### AB. Wasser bei Tag: Tiefe ohne Stufen (Art, 13.12., 19:37) – ersetzt die Tiefen-Kacheln und das Wellen-Raster aus B2 auf Küsten-Karten (Salzküste, Vorposten, Hafenfestung) – AB1–AB4 gebaut (v0.328.0, v0.329.0, `src/seaview.js`)
**Befund (Salzküste W14 bei Tag, Zoom 1):** Das Hafenbecken (≈ 22 × 12 Felder) ist die größte Fläche im Bild (≈ 40 %). Es liest sich als **Schwimmbad**: (1) 4 Tiefen als ineinander liegende Rechtecke mit harten Stufen je 1 Feld (`waterDepth` zählt Schachbrett-Abstand, `terrainview.js` füllt je Feld eine Farbe aus `coastArt.depthDay`). (2) Rund 220 gleiche Wellenbögen im Raster (2 je Feld, jede zweite Reihe versetzt) – eine Tapete. (3) Die Kaimauer hat keine Höhe: kein Schatten auf dem Wasser. Kaimauer und Farben (Q3) stimmen; die Form des Wassers stimmt nicht. Kapitel II ist „Küste“ – das Wasser ist sein Gesicht.
**Leitsatz: „Wasser hat Tiefe, keine Stufen.“** Tiefe ist ein weicher Verlauf vom Ufer zur Mitte; Zeichen auf dem Wasser sind selten und ungleich wie Lichtreflexe, nie ein Muster.

**AB1 Tiefe als Verlauf** (Ebene 1, Gelände-Cache, 0 Kosten pro Frame):
- Abstand je Wasser-Punkt = **euklidischer** Abstand zum nächsten Land-Feld in Feldern (nicht Schachbrett), gekappt bei 4. So werden die Ecken der Tiefe rund.
- Zeichnen: eine Hilfs-Leinwand mit **4 px je Feld** über die Wasserfelder; jedes Pixel bekommt die Farbe aus der Leiter `depthDay` linear gemischt (Abstand 0 → `#5f9cb2`, 1,3 → `#4d8aa2`, 2,6 → `#3f7a92`, 4 → `#37708a`). Dann mit `imageSmoothingEnabled = true` (`imageSmoothingQuality = 'high'`) auf T × T je Feld hochziehen, beschnitten auf die Wasserfelder (Pfad aus Feld-Rechtecken). Kein `ctx.filter` (Safari).
- Danach wie heute: Ufer B6.1, Kaimauer B2, Brandung Y2 – Reihenfolge der Ebenen bleibt.
- Nacht-Leiter `coastArt.depth` mit derselben Rechnung (eine Funktion, die Leiter ist das Argument).
**AB2 Glitzer statt Wellen-Raster** (ersetzt die 2 Bögen je Feld):
- Je Wasserfeld höchstens **1 Glitzer**, nur wenn `tileNoise(col, row, 11)` < 0,30 bei Abstand < 1,5 Felder, sonst < 0,10. Lage im Feld 0,2–0,8 (`tileHash`).
- Glitzer = flacher Bogen 0,22 Felder lang, 1,5 px, `#ffffff` @ 0,35 (Tag) bzw. `#f1ede4` @ 0,18 (Nacht), runde Enden, liegt waagrecht ± 10°.
- Die bewegte Brandung (`biomeview.js`, `waveA` 0,10) bleibt nur an Strand und Kai, nicht im Becken.
**AB3 Die Kaimauer hat Höhe:** auf der Wasserseite jeder Kai-Kante ein Schatten `rgba(20,40,50,0.30)`, 0,10 Felder breit (wie Brücke Y5), darauf 0,12 Felder vor dem Kai eine Wasserlinie `#ffffff` @ 0,18, 1 px, durchgehend. Ecken des Beckens: Schatten und Linie laufen rund (Radius 0,12 Felder).
**AB4 Ein Kahn am Kai** (Maßstab und Leben, statisch im Cache): je 8 Kai-Felder 1 Kahn, höchstens 3 je Karte, nur außerhalb jedes Baufelds und mit ≥ 1 Feld Abstand zu Pfad und Brücke. Von oben: Rumpf 0,9 × 0,34 Felder, Spitze vorn (Bug als Halbkreis), Rumpf `#5a4632`, Deck `#c9a878` (Rand 0,05 frei), 2 Querbalken `#8a6a48` 1,5 px, Kontur `#2a2f2c` 1 px, Schatten auf dem Wasser `rgba(20,40,50,0.30)` + 0,04 Felder nach rechts unten. Liegt parallel zum Kai, 0,06 Felder Abstand. Kein Licht, keine Bewegung.
**Grenze AB:** Das Wasser bleibt zwischen `#5f9cb2` und `#37708a` (Q3; nie heller als der Boden, nie dunkler als die Mitte des Flusses Y5). Glitzer auf ≤ 25 % der Wasserfelder, keine zwei Glitzer in Nachbarfeldern auf gleicher Höhe (sonst Reihe = Muster). Keine Bewegung im Becken (Unruhe-Budget A4 gehört den Gegnern). Kähne nie über Gelände, das der Spieler nutzt.
**Prüfung AB:** `node tests/shot-day.mjs salz de 14 salzkueste` und `node tests/shot-day.mjs hafen de 17 hafenfestung`: (1) In einer Bild-Zeile quer durchs Becken springt die Helligkeit zwischen Nachbar-Pixeln nie um mehr als 3 L* (Pixel-Test in `day-plate.test.js`, Stufen weg). (2) Wasser : Kai-Stein ≥ 1,5 : 1. (3) Ein Tester sagt zum Becken „Hafen“, nicht „Pool“ oder „Fliesen“.
**Reihenfolge für den Lead:** AB1 + AB2 (eine Datei, größter Gewinn) → AB3 → AB4. Keine Bilder, kein Spielstand-Wechsel.

### AC. Kohlerevier bei Tag: Äcker, Hecken, eine Halde (Art, 14.12., 07:37) – ersetzt Q2 „keine Halden bei Tag“ und `day.light.duskA`
**Befund (Kohlental W9 bei Tag, Bot `SOLID`, v0.338.1, 1180 × 820, Zoom 1):** Netz, Pfad, Wald und Türme liest man sofort. Aber **die obere Hälfte des Bilds (≈ 45 %) ist leere Salbei-Fläche** mit drei blassen Häusern unter dem Dunst `#d8dccb` @ 0,30 – sie sehen aus wie Geister. Kapitel II hat Kuppen mit Höhenlinien (U1), die Küste ihr Becken (AB), der Winter Schnee und Eis. **Kapitel I hat bei Tag kein eigenes Gesicht:** Vom „Kohlerevier“ ist nichts zu sehen, seit Q2 die Halden bei Tag abgeschaltet hat. Das ist die erste Karte jedes Spielers.
**Leitsatz: „Das Land ist eine Modellplatte, kein Tischtuch.“** Außerhalb des Netzes liegt bestelltes Land: Äcker und Hecken geben der Fläche Maß und Richtung, eine Halde sagt „Kohlerevier“. Alles bleibt flach und leise (±5 L* zum Boden), nur die Halde hat Höhe.

**AC1 Äcker und Hecken** (nur Biom `day` in Kapitel I, Ebene 1, Gelände-Cache, 0 Kosten pro Frame; Werte in `THEME.biomes.day.fields`):
- **Platz:** Rechteckige Schläge 3–6 × 2–4 Felder (Seiten aus `tileHash`), nur auf Boden-Feldern, ≥ 2 Felder von Pfad, Brücke, Wasser und jedem Rohstoff-Feld, ≥ 4 Felder vom HQ. Schläge berühren sich nicht (≥ 1 Feld Rain dazwischen). Höchstens 35 % der freien Boden-Felder. Kohlental (erste Partie): höchstens 6 Schläge.
- **Fläche:** reihum 3 Töne – Weizen `#c4bd7a` (L* 76), Klee `#95a866` (L* 66), Brache `#b8b48a` (L* 73); Boden ist `#a9b57c` (L* 72). Ecken rund, Radius 0,25 Felder. Keine Kontur.
- **Furchen:** parallele Linien 1 px, `#5a5a32` @ 0,12, Abstand 0,25 Felder, je Schlag eine Richtung (waagrecht oder senkrecht nach `tileHash`), Abstand 0,15 Felder zum Rand. Keine Furchen auf Klee (Wiese).
- **Hecken:** an 1–2 Seiten je Schlag eine Reihe Büsche Ø 0,16–0,22 Felder, Abstand 0,22 Felder, `#5f7a45` mit Licht-Punkt `#7f9a58` oben links (Ø 0,06) und Schatten Q (+0,03 | +0,04 Felder, `day.shadow`). Eine Hecke endet 0,3 Felder vor jeder Ecke (Durchlass).
- **Unter Gebäuden:** Ein Gebäude auf einem Acker deckt ihn einfach zu (wie heute die Flecken). Der Acker sperrt nichts – er ist Deko, kein Spielfeld.
**AC2 Dunst bei Tag leiser** (alle Tag-Biome außer Winter): `light.duskA` 0,30 → **0,18**; auf Wasser-Feldern nur die Hälfte (`waterShare: 0,5`, wie `pathShare`). Grund: Bei 0,30 werden Häuser und Wasser außerhalb milchig, und im Becken der Salzküste liegt die dunkelste Stelle am Netz-Rand statt in der Mitte (Prüfung AB, unten). „Das Netz bringt die Farbe“ (Q1) bleibt: Innen satt, außen ein Schritt blasser – kein Schleier.
**AC3 Eine Halde als Wahrzeichen** (Kapitel I bei Tag, ersetzt Q2 für diesen Fall): je Karte 1 Spitzhalde (Kohlental 1, sonst höchstens 2), Platz wie `heapSpots` (≥ 2 Felder vom Pfad, nie ≤ 4 Felder an Kohle oder Erz, nie im HQ-Ring), bevorzugt im ersten Bild außerhalb des Netzes.
- Form von oben: Kegel Ø 2,0 Felder, Grundriss leicht oval (1,0 : 0,8). Zwei Flanken: oben links `#948e80`, unten rechts `#5e594f`, Grat als weiche Kante von der Spitze (Mitte −0,1 | −0,1 Felder) nach unten rechts. Schlagschatten `day.shadow` + 0,25 Felder nach unten rechts (sie ist das höchste Ding der Platte). Am Fuß ein Kranz Gras-Büschel `#95a866` Ø 0,10, 10–14 Stück.
- Ein Detail: eine schräge Schienenspur vom Fuß zur Spitze, Bett `#6f675c` 0,10 Felder, zwei Messing-Linien `#d4a24c` 1 px (AA3: Messing auf dunklem Bett). Keine Bewegung, kein Licht.
- Unterschied zum Erz-Feld (B5.3, flach, Geröll mit Ocker-Punkten): Die Halde hat Licht- und Schattenflanke und Schlagschatten, keine Punkte, und ist doppelt so groß. Ein Gebäude darüber blendet sie aus (wie die Szenerie P3).
**Grenze AC:** Acker-Töne bleiben in ±5 L* zum Boden; Furchen nie über 0,15 Deckkraft (darüber flimmert die Fläche beim Pan, Moiré). Äcker ≤ 35 % der freien Boden-Felder, Hecken nie näher als 2 Felder am Pfad (das Gegner-Band bleibt frei sichtbar). Die Halde ist das einzige Ding mit Höhe außerhalb des Netzes – keine zweite Art Wahrzeichen in Kapitel I. Kein Acker näher als 2 Felder an einem Rohstoff-Feld (Feld-Schilder bleiben das Auffälligste am Boden).
**Prüfung AC:** `node tests/shot-day.mjs kohl de 9 kohlental`: (1) In der oberen Bildhälfte liegen ≥ 3 Schläge mit Hecken und 1 Halde. (2) Pixel: Acker-Mitte − Boden ≤ 5 L*; Rohstoff-Feld-Schild : Acker ≥ 3 : 1. (3) Ein Tester sagt zur Karte „Felder“ oder „Land“, zur Halde „Hügel/Halde“ – nicht „Rohstoff“ oder „Hindernis“. Gegenprobe Messingküste W5 (Kapitel I mit Wasser).
**Reihenfolge für den Lead:** AC2 (eine Zahl, sofort) → AC1 → AC3. Keine Bilder, kein Spielstand-Wechsel (alles aus `tileHash`).

**Prüfung AB, 14.12., 07:37 (Salzküste W14 bei Tag, Bot `ACID_S`, v0.338.1, 1180 × 820): bestanden.** Das Becken ist ein weicher Verlauf ohne Stufen, die Glitzer liegen selten und ungleich, die Kaimauer wirft ihren Schatten, ein Kahn liegt am Nordkai. Rest: Der Dunst außerhalb des Netzes hellt die rechte Beckenhälfte auf – die dunkelste Stelle liegt am Netz-Rand (→ AC2).

**Prüfung AC, 14.12., 13:37 (Kohlental W9 bei Tag, Bot `SOLID`, v0.341.3; Gegenprobe Messingküste W5 Bot `SOLID_M`): bestanden mit Rest.** Obere Bildhälfte: 3 Schläge (Weizen, Brache, Furchen) mit Hecken, ein Gehöft mit Zaun – die Platte liest sich als Land, nicht als Tischtuch. Messingküste: 6 Schläge, 2 Halden, Gehöfte; Kapitel I hat bei Tag ein Gesicht. Rest: (1) Hecken nur an einer Seite als gerade Perlenreihe; (2) die Halde liest sich als flache graue Scheibe (QA, POLISH 14.12.) → AD3.

### W. Winterfront: Wintertag, nur die Polarnacht ist Nacht (Art, 12.12., 07:37) – W1, W2, W4 gebaut (v0.293.19, v0.294.0, v0.300.0), W3 gebaut (v0.344.0, `THEME.biomes.winterDay.hit`), Text in `ART_ARCHIV.md`
**W3 gebaut v0.344.0** (Gegner und Effekte auf Schnee): Flieger mit Kontur 1,5 px und Schatten @ 0,35; Treffer als Schnee-Hauch `#ffffff` @ 0,6 → 0 in 0,25 s, Ø ≤ 0,4 Felder, höchstens 12 gleichzeitig; Rauch `#6a6660` @ 0,45. Prüfung W wie im Archiv.
**Prüfung 12.12., 13:37 (Frostsee W10 bei Tag, Zoom 0,8 und 1,7):** Schnee, Pfad, Eis und Wald trennt man sofort; die Schneestangen zeigen den Netz-Rand. Schwach: Das Netz selbst (→ X).
**Prüfung X, 12.12., 19:37 (Frostsee W10 bei Tag, Zoom 1, v0.306.0): bestanden.** Luftweg rot mit Kreuzen, kein Gold; Werkhallen lesen sich als Ziegel-Häuser mit Sheddach. Rest: Förderer-Platten (Sägewerk, Mine, Gasbohrung) sind helle Karten (L* 82 auf Schnee L* 81) → POLISH.

### AD. Die Mitte bei Tag: Modellteile statt Knöpfe (Art, 14.12., 13:37) – nur Tag-Karten (`CONFIG.dayPlate`); ersetzt I1 „Platte = Boden + 8 L*“ für Förderer und den Sockel `#3a4049` aus Q2 in Kapitel I; bessert AC1 und AC3 – gebaut (v0.342.0 AD1+AD2, v0.343.0 AD3), archiviert 14.12., 19:37
**Befund (Kohlental W9 bei Tag, Bot `SOLID`, v0.341.3, 1180 × 820, Start-Zoom):** Die Platte außen stimmt jetzt (AC). Das Netz selbst ist der schwächste Teil des Bilds: (1) Die 4 Sägewerke am HQ sind helle Karten (L* ≈ 80 auf Wiese 72, weißer Balken, graues Symbol) – die hellsten Dinge der Mitte, heller als die Gegner (bricht A1), und sie lesen sich wie App-Symbole (POLISH Art 12.12., seit 2 Tagen offen). (2) Die 15 Turmsockel sind kaltes Schiefer-Blau `#3e4550` auf warmer Wiese: Knöpfe auf einem Tischtuch, keine Modellteile. Messingküste W5 (ganze Karte): gleiches Bild, das Netz ist dort nur Knöpfe und Karten.
**Leitsatz: „Auf der Platte steht Modellbau, kein Symbol.“** Jedes Ding im Netz hat Körper, Material und Schatten. Symbole gehören ins HUD.

**AD1 Förderer als Holzdeck** (alle Gebäude auf einem Rohstoff-Feld: Sägewerk, Mine, Kohlegrube, Gasbohrung, Ölpumpe …; heute `plateFill` in `buildingview.js`; Werte in `THEME.biomes.<b>Day.deck`):
- **Deck:** Quadrat 0,84 × 0,84 Felder, Radius 0,08, Bohlen `#6b5539` (Kapitel I und II) bzw. `#6b5c4c` (III). 3 Fugen waagrecht, `#4a3a26` 1 px, Abstand 0,21 Felder. Lichtkante oben und links 1 px `#8a7252`. Schlagschatten Q2 (+0,08 | +0,10 Felder, Biom-Schatten). Kapitel III: oben ein Schneerand 0,05 Felder `#f1f4f6` @ 0,7.
- **Zeichen der Kette** (das heutige Symbol ohne Körper): hell auf dunkel – Metall `#dcdcd4`, Messing-Teile `#d4a24c`, Kontur `#2a2f2c` 1 px. Größe 0,5 Felder, Mitte 0,04 Felder über der Deck-Mitte (Platz für den Balken).
- **Balken am unteren Rand:** Lage und Füllung bleiben; die leere Spur wird `#2a2f2c` @ 0,6 statt hell.
- **Ohne Arbeit (A3):** Zeichen @ 0,55, Deck bleibt. Das Kettenband (I2) bleibt, wo es heute ist.
- Der Rohstoff um das Deck (Lichtung, Geröll, Kohle) bleibt rundum ≥ 0,08 Felder sichtbar.
**AD2 Turmsockel nach Kapitel** (`THEME.socket.day`, je Biom; Rand `#1a1f1c`, Messing-Ring und Zähne bleiben):
| Kapitel | `plate` | `gearPlate` | Grund |
|---|---|---|---|
| I Kohlerevier | Gusseisen `#463f38` | `#4c443c` | warm zu Messing und Wiese – eine Modellbahn, kein Brettspiel-Knopf |
| II Küste und Gebirge | Schiefer `#3e4550` | `#424955` | bleibt (kühler Morgen) |
| III Winterfront | `#3a4049` | wie heute | bleibt (kühl auf Schnee) |
Gilt für alle Sockelformen (rund, Sechseck E, Quadrat F, D3). Nacht bleibt unverändert.
**AD3 Halde mit Höhe, Hecken ohne Perlenkette** (bessert AC3 und AC1):
- **Halde:** Flanken Licht `#8a8478` / Schatten `#4d4840`; Spitze bei −0,22 | −0,22 Felder (nicht −0,1), so steht der Kegel schräg im Licht und wirkt hoch; Grat 1,5 px `#2f2c27` @ 0,45 von der Spitze nach unten rechts. Schlagschatten + 0,35 Felder. Schienenspur: Bett `#3e3830` 0,12 Felder, Messing 1,5 px.
- **Hecken:** Ab 4 Feldern Breite an 2 Seiten als L (eine waagrecht, eine senkrecht, an einer Ecke verbunden). Busch-Ø streut 0,14–0,24, Abstand 0,18–0,26 Felder (`tileHash`). An einem Ende jeder Hecke 1 Baum Ø 0,4 Felder (Krone `#6a8a4a`, Licht-Punkt `#7f9a58`, Schatten Q).
**Grenze AD:** Deck L* 35–45, also ≥ 25 L* unter dem Boden jedes Tag-Bioms; Zeichen : Deck ≥ 4,5 : 1; kein Förderer heller als ein Läufer. Sockel : Boden ≥ 4,5 : 1 (Q2 verlangt ≥ 4). Halde Licht- : Schattenflanke ≥ 2 : 1, die Halde bleibt dunkler als jedes Gebäude-Dach. Keine Bewegung neu (Unruhe-Budget A4 bleibt).
**Prüfung AD:** `node tests/shot-day.mjs kohl de 9 kohlental`: (1) Sägewerk-Deck L* ≤ 45, Zeichen : Deck ≥ 4,5 : 1 (Pixel-Test in `day-plate.test.js`). (2) Turmsockel Kapitel I: R − B ≥ +6 (warm). (3) Halde: Licht : Schatten ≥ 2 : 1. Gegenprobe `node tests/shot-day.mjs frost de 10 frostsee` (Deck auf Schnee mit Schneerand). Ein Tester nennt die Mitte „Sägewerke“ oder „Holzplatz“, nicht „Knöpfe“ oder „Karten“.
**Reihenfolge für den Lead:** AD1 (größter Gewinn, eine Funktion) → AD2 (nur Werte) → AD3. Keine Bilder, kein Spielstand-Wechsel.
**Prüfung AD, 14.12., 19:37 (Kohlental W9 bei Tag, Bot `SOLID`, v0.346.0): bestanden mit Rest.** Die Sägewerke lesen sich als Holzdecks mit hellem Zeichen, nicht mehr als Karten; die Sockel stehen warm auf der Wiese. Rest: Die Halde liest sich bei Start-Zoom noch als flache graue Scheibe (→ POLISH).

### AE. Küste bei Tag: Weiden hinter Mauern, Pfad aus Schotter, die Festung am Tor (Art, 14.12., 19:37) – nur Tag-Karten Kapitel II (AE1 alle, AE2 + AE3 Biom `coast`: Salzküste, Vorposten, Hafenfestung; AE4 nur Hafenfestung); Gegenstück zu AC für Kapitel II; ergänzt Q3 Spalte II und AA – gebaut (v0.348.0), archiviert 15.12., 07:37
**Befund (Hafenfestung W10 bei Tag, Bot `ALL_H`, v0.346.0, 1180 × 820, Start-Zoom):** Der Boden ist eine einzige Fläche `#bbc2b1` (L* 77,5) ohne Flecken (`coastDay.patchAlpha` 0) und ohne Merkmal. Sechs Pfad-Schleifen in gleichmäßigem Grau (L* 44) machen mit dem Netz ≈ 30 % des Bilds dunkel; sie lesen sich als Asphalt-Rennbahn, nicht als Schotterweg. Das Land zwischen den Schleifen (3–5 Felder breit) ist leer, das Netz ein kleiner Fleck in der Mitte. Die drei Tore am Ostrand sind graue Kästchen – die „Hafenfestung“ zeigt keine Festung. Kapitel I hat seit AC/AD ein Gesicht, Kapitel II bei Tag nicht.
**Leitsatz: „Die Küste ist Weideland hinter Steinmauern; der Feind kommt über den Schotterweg zur Festung.“** Alles neu ist Gelände-Cache (`terrainview.js`), 0 Kosten pro Frame, keine Bewegung, kein Spielstand-Wechsel.

**AE1 Schotterweg statt Asphalt** (`coastDay`, auch `mountainDay`; Pfad-Cache; Werte in `THEME.biomes.<b>Day.gravel`):
- Fläche bleibt `#4c453c` (Q3). Darauf je Feld 6 Körner Ø 1,5–2,5 px `#6b6255` @ 0,55 und 3 Körner `#2f2a24` @ 0,5, Lage per `tileHash` (nie im Raster).
- **Fahrspuren:** 2 Linien 1 px `#2f2a24` @ 0,30 längs des Pfads, Abstand 0,36 Felder zur Mitte symmetrisch; in Kurven mit dem Pfad gebogen. Die Pfeile bleiben darüber.
- **Bordkante** statt Rand: 0,06 Felder `#8a8172`, unten und rechts 1 px Schatten `#3a342d` @ 0,4 (der Weg liegt tiefer als die Weide).
- **Grenze AE1:** ≤ 10 Körner je Feld; mittlere Helligkeit der Pfad-Fläche ändert sich um ≤ ±3 L* (Q2 Boden : Pfad ≥ 3,5 : 1 bleibt); ein Läufer auf dem Pfad hat weiter Kontrast ≥ 2,5 : 1 zu jedem Korn-Ton.
**AE2 Weiden mit Trockenmauer** (Gegenstück zu AC Äcker; nur auf freien Flächen ≥ 3 × 3 Feldern ohne Rohstoff, ≥ 0,5 Felder Abstand zum Pfad, außerhalb von 3 Feldern um das HQ; ein Gebäude darauf blendet die Weide unter sich aus):
- **Weide:** Fläche `#adb79c` (Boden −3 L*), Ecken Radius 0,15 Felder. Grasbüschel: 3 kurze Striche (0,12 Felder, 1,2 px) `#7f8f72` @ 0,6, ein Büschel je 0,8 Feld², Lage per `tileHash`.
- **Trockenmauer** an 2 Seiten der Weide als L (wie AD3-Hecken): Steine als runde Rechtecke 0,14 × 0,09 Felder, 2 versetzte Lagen, Licht `#a39a89`, Unterkante `#6b6255` 1 px; Mauer 0,12 Felder hoch, Schlagschatten Q2 (+0,08 | +0,10). An einer Ecke ein **Gatter**: 2 Pfosten `#5e4e3c` Ø 0,06, 2 Latten 1,5 px `#8a7252`.
- An einem Ende jeder Mauer 1 **Findling** Ø 0,3 Felder `#948c7e`, Lichtkante oben links `#b8b0a0`, Schatten Q2.
- Höchstens 5 Weiden je Karte, zusammen ≤ 35 % der freien Fläche. **Keine Schafe und kein Weiß:** Weiß ist Salz (Q3), ein heller Fleck auf der Weide hält jeder für ein Vorkommen.
**AE3 Strandhafer am Ufer** (alle `coast`-Karten): auf der Land-Seite des Strandsaums (`shoreArt.coastDay.band`) je 0,5 Felder ein Büschel aus 3 Halmen, 0,16 Felder hoch, 1,2 px, `#8a9a6a`, leicht nach rechts geneigt (Wind von der See). Bis 0,5 Felder ins Land, nie auf Steg, Kai oder Pfad.
**AE4 Die Festung am Tor** (nur Hafenfestung, Ostrand; je Tor ein Bauteil, Ebene 1 unter dem Pfad-Pfeil, Tor-Schild Z bleibt darüber):
- **Mauer** quer zum Pfad, 1,2 Felder nach oben und unten vom Pfad-Rand, 0,35 Felder dick: Fläche `#8a8172`, oben **Zinnen** alle 0,3 Felder (0,12 × 0,10 Felder, `#a39a89`), Schlagschatten Q2. Über dem Pfad offen (Torbogen: 2 Pfeiler `#6b6255` 0,15 Felder an den Pfad-Kanten).
- An jedem Mauerende ein **Rundturm** Ø 0,8 Felder: Fläche `#948c7e`, Ring 1,5 px `#6b6255`, Dach-Kegel nicht nötig (Draufsicht), Fahne 0,25 Felder in Messing `#d4a24c` (still, kein Wehen).
- Die drei Torbauten zusammen bilden die Festung: zwischen den Toren am Kartenrand eine niedrige Mauer 0,2 Felder, gleiche Farben, ohne Zinnen.
- **Grenze AE4:** Mauer L* 50–62, also dunkler als der Boden und heller als der Pfad (sie ist Gelände, kein Gebäude des Spielers); keine Mauer näher als 2 Felder an einem Bauplatz des Spielers; kein neues Rot (Rot gehört Gegnern und ♥-Verlust).
**Grenze AE:** Eine Küsten-Karte zeigt weiter höchstens 6 Bodenfarben (Q3): Weide und Mauer zählen als Szenerie. Kein neues Teil ist heller als der Boden (Strandsaum ausgenommen). Szenerie : Boden bleibt 1,8–2,4 : 1 (Q2) – Weiden heben das Land, sie konkurrieren nicht mit dem Netz.
**Prüfung AE:** `node tests/shot-day.mjs hafen de 10 hafenfestung` und `… salz de 14 salzkueste`: (1) Pfad-Fläche L* 41–47 mit Körnern, Boden : Pfad ≥ 3,5 : 1 (`day-plate.test.js`). (2) ≥ 3 Weiden mit Mauer im Bild, keine auf Pfad, Rohstoff oder Bauplatz am HQ. (3) Ein Tester nennt das Land „Weiden“ oder „Felder mit Mauern“ und den Ostrand „Festung“ oder „Tore“, nicht „leer“ oder „Rennbahn“.
**Reihenfolge für den Lead:** AE1 (alle Kapitel-II-Karten, nur Pfad-Cache, größter Gewinn je Zeile) → AE2 + AE3 (eine Funktion wie AC) → AE4 (nur Hafenfestung). Keine Bilder.
**Stand v0.348.0 (SL-Lead, 14.12.):** AE1–AE4 gebaut (`coast-day.test.js`). Abweichung AE4: Mauer 1,8 Felder über den Pfadrand (die Tortürme decken ±1,22 Felder). Prüfung (3) durch den Art-Lauf.
**Prüfung AE, 15.12., 07:37 (Hafenfestung W10 bei Tag, Bot `ALL_H`, v0.352.2, Zoom 0,9): bestanden mit Rest.** (1) Körner und Fahrspuren sind da; der Pfad liest sich als Schotterweg, nicht mehr als Asphalt. (2) 7 Weiden mit Mauer im Bild, keine auf Pfad, Rohstoff oder am HQ. (3) Das Land liest sich als „Weiden mit Mauern“. Rest: Die Festung am Ostrand liest sich bei Start-Zoom als Reihe grauer Knöpfe, nicht als Festung (POLISH).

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
**Archiviert 15.12., 19:37 (Art):** AF gebaut (v0.353.0–v0.354.0); Rest Felskante (L* 65, Zaun statt Stufe) steht in `POLISH.md`.
**Prüfung AG, 15.12., 19:37 (Gletscher W8 Bot `CORNER_G`, Eisgang W10 Bot `BRIDGE_E`, v0.358.5, Tag): bestanden mit Rest.** AG1 (v0.357.0): Eisgang ist ruhig, keine Stangen mehr, die Netzkante ist eine weiche Schneekante und mit dem Finger nachzufahren. AG2 (v0.358.0): Die zwei Wimpel-Stangen auf dem Gletscher sind die einzigen roten Zeichen auf dem Eis und fallen sofort auf. **Rest (POLISH):** (a) Auf dem Gletscher-Eis ist der weiße Lichtsaum der Kante deutlich stärker als 1,3 : 1 und kreuzt die Fließbänder – ein Netz aus weißen Bögen. (b) Die Schneezäune (B3.4, `#5a5f66`) lesen sich bei Tag als dunkle Kratzer auf dem Schnee (≈ 10 je Karte) und sind nach AG2 („die Stange gehört dem Weg“) die zweite senkrechte Form.
