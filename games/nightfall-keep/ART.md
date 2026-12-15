# Nightfall Keep – Gestaltung (Art Direction)

## NK 3.0: Gewachsene Landschaft (ab 07.12., gilt vor allem anderen)

Bilderbuch-Stil bleibt, aber liebevoller: Das Gelände ist gemalt, nicht gekachelt. Keine Sechseck-Ränder, keine Bauplatz-Scheiben.
- **Gelände** (`src/landscape.js`, Farben in `THEME.landscape` als Paar Tag/Nacht): Wiese mit hellen und dunklen Flecken, die weich auslaufen (keine Scheiben, v0.105.1), Blumen und Grasbüscheln; Hügel mit weichem, unregelmäßigem Rand, Licht oben links, zwei hellere Stufen zur Kuppe hin, Schattenseite unten rechts und Sonnenrand oben links (`THEME.hillRelief`, v0.105.0) und Blumen obenauf (keine Ringlinien); Bach mit Uferstreifen, Schilf und Kieseln am Ufer, hellem Mittelstrich und langsam ziehenden Glanzstrichen; Wald als Gruppen aus Laubbäumen und Tannen auf versetztem Raster (keine Reihen), große Bäume dicht beieinander, kleine Lichtungen mit Farn und Pilzen (`THEME.forest`), hinten nach vorn gezeichnet; Felsen als Gruppen kantiger Steine (NK-168, `THEME.rock`): sieben Ecken mit weichen Kanten, flacher Fuß, dunkler Körper, helle Deckfläche zum Licht oben links, kleine helle Facette, kurzer Riss, Moos auf jedem zweiten Stein – keine runden „Eier“; Berge am Kartenrand mit Gesicht (NK-139, `THEME.mountainForm`): Hauptgipfel und Schultergipfel auf einem gezackten Grat, Sonnenflanke oben links, Grat im Zickzack in die Schattenflanke, Felsbänder als kurze Striche, Schneekappe mit ausgefranstem Fuß (im Schatten grauer), Kiefern am Fuß.
- **Straßen** sind Erdwege mit zwei unterbrochenen Karrenspuren (`rut`). Der Rand wandert: Erde läuft ins Gras, Gras beißt in den Weg, Grasbüschel und Kiesel am Rand. Kreuzt eine Straße den Bach, liegt dort eine Holzbrücke.
- **Boden (v0.86.0):** Wiese mit feinen hellen und dunklen Punkten, Klee in kleinen dunklen Gruppen, Grasbüschel aus fünf gebogenen Halmen mit hellem Halm zur Sonne, selten nackte Erde (`dirt`) mit Kieseln. Wald steht auf einem schattigen Waldboden; am Rand Büsche aus drei Bögen, Farne und rote Pilze (`cap`) mit weißen Punkten. Laubkronen aus vier dunklen Bögen mit hellen Bögen oben links, manche mit Blüten. Jeder zweite Felsbrocken trägt Moos (`moss`). Tag und Nacht sind je ein fertiges Bild; Dämmerung blendet über.
- **Dorf:** Wege vom Bergfried zu jedem Gebäude, breiter bei mehr Nutzung. Ein neuer Weg ist am ersten Tag ein schmaler, blasser Trampelpfad im Gras und wird in vier Nächten zum vollen Erdweg (`THEME.lane`). Breite Wege (ab 11 px) haben zwei Karrenspuren und Kiesel am Rand. Das Start-Dorf hat schon ausgetretene Wege. Höfe zeigen drei Felder mit Furchen (Mitte grün). Kamine von Haus, Hof und Kaserne rauchen aus dem Schornstein des Bildes (ohne Schornstein im Bild: kleiner Ziegelkamin auf dem Dach, `THEME.village.chimney`); der Rauch ist hellgrau (heller als Schadensrauch), neigt sich mit dem Wind im Korn und wird abends dichter. Hinter jedem einfachen Haus steht ein Apfelbaum. Am Tag gehen Dorfbewohner (je Haus zwei, `THEME.life`) mit Werkzeug zur nächsten Arbeit (Feld: Hacke und Strohhut, Holzfäller: Axt, Mine und Steinmetz: Spitzhacke), arbeiten dort und tragen Garbe, Stamm, Erzsack oder Steinblock nach Hause. Figuren 1,45-fach (`folkScale`), damit sie neben den Gebäudebildern lesbar bleiben. Die Mine hat einen Erzkarren.
- **Dorf bei Nacht:** Jeder Weg endet vor seinem Gebäude an einem Laternenpfahl. Nachts leuchtet die Laterne warm (`lamp` `#ffd27a`). **Nachtlicht (NK-113, `THEME.nightLight`):** Am Fuß jedes Gebäudes und des Bergfrieds liegt ein weicher Lichtfleck in Bernstein (`#ffa748`, Ellipse 2:1,2, glockenförmiger Rand ohne Kante, Mischung `screen`, leichtes Flackern). Keine Scheibe, kein Ring. Auch die Laterne der heimkehrenden Bewohner wirft so einen Fleck. **Mondlicht auf den Bildern (`THEME.nightSprite`):** Nachts wird jedes Gebäude- und Burgbild mit Mondblau multipliziert (Mischung `multiply`, oben `#45549a`, am Fuß `#7279ad`). Kein flacher Schleier: Schatten und Fugen bleiben, Dächer sind dunkler als die Mauern am Boden (NK-122). Felsen sind nachts dunkler als die Gebäude. Gegner und Truppen bleiben in voller Farbe (Lesbarkeit). **Fenster:** Die Fenster der drei Haus-Bilder glühen nachts (Lage je Bild in `THEME.nightLight.windows`), sobald die Bewohner daheim sind.
- **Mauer:** Ein Mauerzug ist eine Doppelreihe Pfähle in Draufsicht (dunkle Seite, helle Schnittfläche) mit Schatten. Nachts brennen Fackeln an beiden Enden. Stufen am ganzen Zug (Canvas, `drawWallLine`): Steinmauer = Band in Felsfarben mit dunkler Seite, Fugen und Zinnen; Wehrmauer = breiter, runde Ecktürme mit Zinnenkranz und Schießscharte an beiden Enden; Stachelwall = Pfähle mit schrägen Spitzen. Auf Steinzügen entfällt das Palisaden-Bild an der Straße. **Tor und Wall (NK-102, `render-walls.js`):** Jeder Mauerzug steht auf einem Wall aus festgetretener Erde und wirft einen Schatten nach rechts unten. Hinter Holzpfählen liegt auf der Dorfseite ein Wehrgang aus Brettern. Wo eine Straße durch die Mauer führt, steht ein Tor, immer von vorn gesehen: Holz = zwei Pfosten, Brettertür mit zwei Eisenbändern, Schindeldach; Stein = zwei Türme mit Zinnen und Fallgitter; Wehrmauer = höhere Türme mit Spitzdach und Wimpel. Schaden zeigt das Tor: Rauch = Bretter fehlen bzw. Risse im Stein, Feuer = Tor aufgebrochen, Bretter liegen auf der Straße. Nachts brennen zwei Fackeln am Tor. **Pforte (NK-162, `wallPosterns`):** Wo ein Dorfweg durch eine Mauer führt (nicht an einem Straßentor, nicht am Mauerende), steht eine kleine Bogentür aus drei Brettern mit Eisenband: in Holzmauern mit kleinem Ziegeldach, in Steinmauern mit hellem Bogen. Rechts hängt eine Laterne, nachts warm (statt einer Fackel daneben). Die Pforte ist nur Bild; Gegner nutzen sie nicht.
- **Bauvorschau:** Grundriss als Ellipse, grün `#5aa35f` frei, rot `#d9574b` mit ✕ blockiert. Der Dorfrand ist ein gestrichelter heller Kreis, nur während des Bauens. Ein aktiver Ortsbonus steht als Abzeichen über der Vorschau („✓ Hügel +45 Reichweite“).
- **Bergfried in vier Stufen** (`THEME.keep`, Stufe = Burgbau beim Steinmetz): Holzturm (`keep-wood`, ohne Steinmetz) → Steinturm (`keep-castle`, Steinmetz steht) → Steinburg (`keep-castle-2-v2`) → Festung (`keep-castle-3`). Jede Stufe ist größer (3,6 / 4,1 / 4,7 / 5,3 Burgradien), hat einen breiteren Hof mit weichem Rand (NK-138, `THEME.keep.court`: Holzturm = festgetretene Erde mit Stroh, Steinturm = Kies, beide mit Grasbüscheln über der Kante; Steinburg = Kopfsteinpflaster mit Bordstein; Festung = Steinplatten mit gepflastertem Saum und Bordstein; kein harter Strich, kein blauer Nacht-Teller), Fahnen am Hofrand (0 / 2 / 4 / 6, rot und gold, Schwalbenschwanz, wehen mit dem Wind im Korn) und nachts mehr Fackeln am Hof (2 / 3 / 4 / 6, mit Flackern). Der LP-Balken steht unter dem Hof. Ohne Bild zeichnet Canvas denselben Turm in der Größe der Stufe. Gebäude halten 106 Abstand zur Mitte, damit die Festung nichts verdeckt.
- **Dorfanger:** Um den Bergfried liegt heller, ausgetretener Boden. Er wird mit jedem Gebäude breiter.
- **Häuser sind verschieden:** Ein einfaches Haus hat je Bauplatz eines von drei Gesichtern: Ziegeldach (`village-house`), Strohdach (`village-house-thatch`), Schindeldach (`village-house-shingle`). Fehlt ein Bild, steht das Ziegeldach-Haus. Ausgebaute Häuser (Markt, Gilde) haben ihr eigenes Bild.
- **Spuren der Nacht im Boden** (`src/render-trails.js`): Wo Gegner liefen, liegt am Morgen niedergetretenes Gras (gelblicher Fleck `trodden`, flache Halme `straw` in Laufrichtung, bei vielen Gegnern Fußabdrücke). Auf der Erdstraße nur Fußabdrücke, im Wasser nichts. Am zweiten Morgen halb so kräftig, dann weg. Im Winter blaugraue Spuren im Schnee.
- **Das Wasser fließt** (`src/water.js`, Werte in `THEME.water`): Auf Bach und Fluss treiben kurze, leicht gebogene Lichtwellen (`waterLight`) flussabwärts. Sie wachsen aus dem Nichts und vergehen wieder (nichts springt), liegen neben dem hellen Mittelstreifen, nie unter einer Brücke. Am Meer bricht die Brandung am Fuß der Klippe und läuft in den Buchten den Sand hinauf; um die Felsen im Meer liegt ein Schaumring, weiter draußen ziehen gestrichelte Dünungslinien. Nachts dieselben Wellen in Mondblau.
- **Steilküste** (`src/coast.js`, Werte in `THEME.coast`): Das Land endet mit einer Graskante über einer grauen Felswand im Schatten (oben heller, unten dunkel, Risse, gebrochene Felsbänder, Brocken am Fuß). Die Klippe wirft einen Schatten aufs Wasser. Zwei Sandbuchten, Felsen im Meer mit kleinem Nachbarfelsen. Das Meer reicht bis zum Kartenrand und wird von Türkis an der Küste zu Tiefblau draußen. Kein Meer, wo das Spiel Land hat; keine Bauplätze auf der Felswand.
- **Abend im Dorf** (`src/village-life.js`, Werte in `THEME.life`): Beginnt die Nacht, laufen alle Dorfbewohner mit einer Laterne (Licht `lamp`, Lichtfleck am Boden) auf dem Weg nach Hause, höchstens `runMax` Sekunden. Ein Haus leuchtet erst, wenn seine Leute drin sind. Bewohner `folkScale` 1,9. Kommt ein Träger von einem Paar-Arbeitsplatz heim (Haus + Hof, Mine + Haus), steigt an der Tür „+N 🪙“ auf (Lampengold mit dunkler Kontur, 18 px auf dem Bildschirm bei jedem Zoom, `tagTime` 2,4 s).
- **Gebäude antworten auf ihren Weg:** Ein Haus hat auf der Seite, die vom Weg abgewandt ist, einen Garten mit Zaunpfählen und Blumen. Ein Hof hat zwei Heuhaufen an der Wegseite.
- **Gebäude zeigen ihre Arbeit** (`src/village-props.js`, Werte in `THEME.village`): Hof = Holzzaun mit zwei Latten um die drei Felder, Lücke an Wegen und Straßen. Holzfäller = Holzstapel (Stirnseiten hell mit Jahresring), Hackklotz mit Axt, bis zu drei Baumstümpfe auf dem Weg zum nächsten Wald. Steinmetz = drei geschnittene Blöcke. Kaserne = Übungsplatz (heller Sand), Strohpuppe, Speer-Ständer. Haus = kleiner Holzstapel an der Seite. Bogen-, Magierturm und Wachtor = zwei Fackeln am Fuß, nachts Flamme `#ffb347`/`#fff1b8` mit Flackern und Lichtfleck. Kein Detail steht auf Straße, Wasser, Fels oder im Burghof.
- **Äcker (v0.105.0):** Ein Hof hat drei geschwungene Äcker als Fächer im Zaun, weg von der Burg (`THEME.village.field`): dunkle Erdkante (`furrow`), Furchen folgen der Rundung, Korn mit hellen Ähren und Mohn am äußeren Rand, das mittlere Feld mit Gemüse-Reihen (`sprout`, Punkte in `tuft`). Grasstreifen trennen die Äcker. Schneidet eine Straße, ein Weg oder ein Nachbar einen Acker, bleibt dort Wiese.
- **Rauch ist weich (NK-168, `THEME.puff`, `drawPuff`):** Jeder Rauch (Kamin, Lager, Ruine, Schaden) besteht aus weichen Wölkchen: volle Mitte, Rand läuft ohne Kante aus, oben links ein heller Schimmer (nur am Tag). Keine harten Kreise, keine „Blasen“. Ein Wölkchen-Bild je Farbpaar und Nachtstufe (9 Stufen).
- **Schaden lesbar:** Gebäude und Bergfried unter 66 % LP = grauer Rauch, unter 33 % = Flammen auf dem Dach (`drawDamage`, über den Gebäuden, unter Truppen und Gegnern). Ruine = abgebranntes Haus (v0.125): Aschefleck, Grundmauer-Stümpfe mit einer offenen Seite, zwei verkohlte Pfosten und Balken `#3d332f`, Schutt vorn, Glut im Inneren (`THEME.village.ruin`). Nachts glüht die Glut rot (`#ff7a3d`, eigener Lichtfleck) – Rot heißt Schaden, Bernstein heißt bewohnt, Violett heißt Feind. Leiser heller Qualm. Am Tag steigt über jeder Ruine eine dünne graue Rauchsäule (120 Weltpixel, `THEME.village.ruin.column`, v0.128) – man sieht die Ruine schon beim Start-Zoom; Tippen auf die Säule öffnet die Ruine. Nachts verschwindet die Säule, dann spricht die Glut.
- **Tiere (NK-134, `src/village-animals.js`, Werte in `THEME.life.animals`):** Jeder Hof hat eine Herde Schafe (Stufe 1–3: 2, 3, 4) auf offener Wiese neben seinen Feldern (nie auf Straße, Fels, Wasser oder Wald). Schaf = Wollwolke aus vier Ovalen (`wool`, `woolShade`), dunkles Gesicht (`muzzle`) senkt sich zum Grasen, vier Beine. In der Dämmerung traben sie zur Hofseite und liegen nachts dort. Zwei weiße Hühner mit rotem Kamm picken neben jeder Haustür und gehen in der Dämmerung ins Haus. Die Lage folgt nur dem Tag-Nacht-Übergang (kehrt mit ihm um).
- **Das Dorf wächst:** ab 3 Häusern ein Steinbrunnen mit Dach am belebtesten Weg, ab 8 Gebäuden ein Marktstand mit rot-weißem Dach und Körben.
- **Sammelpunkt:** Fahne mit dunklem Mast, am Tag sichtbar. Bei gewählter Kaserne: gestrichelte Linie zur Kaserne und der Kreis, in dem die Truppen angreifen.
- **Jede Karte hat ihr Gesicht** (`terrain.look`, Farben in `THEME.looks`, ersetzen einzelne Farben aus `THEME.landscape`): Kronland, Graupass = Sommer; Weidenfurt = Flussaue (NK-149 `src/ford.js`, `THEME.ford`: frisches Grün, Trauerweiden in Gruppen an beiden Ufern mit Vorhang aus hängenden Zweigen, nie in einer Reihe; die Straße quert den Fluss auf einer Kiesfurt mit Trittsteinen und Wellen statt einer Brücke); Steinkrone = Herbst (ockergelbe Wiese, orange und rote Kronen; NK-149 `src/autumn.js`, `THEME.autumn`: Laubteppiche in Gold, Rost und Braun am Waldrand, am Hügelfuß und neben Felsen, lose Blätter zu dritt, Laubhaufen am Straßenrand nur außerhalb des größten Baugebiets, fallende Blätter, die sich drehen); Nebelmoor = Moor (olivgrüne Wiese mit dunklen Torfflecken, langsame Nebelbänder über dem Dorf; NK-144 `src/moor.js`, `THEME.moor`: Moortümpel aus drei weichen Lappen, schräg gestaucht, mit Torfrand, schlammigem Flachwasser, dunkler Mitte und hellem Himmelsband oben links; Schilf und Rohrkolben in Gruppen am hinteren Rand, Seerosenblätter, Wollgras, Grasbulten; tote Baumstümpfe und Bohlenwege nur außerhalb des größten Baugebiets); Frostmark = Winter (Schnee, verschneite Baumkronen, Eisblau, fallende Flocken mit grauem Schatten; NK-145 `src/frost.js`, `THEME.frost`: zugefrorener Bach mit Eisrand, Rissen und Schnee, nur die dunkle Rinne in der Mitte fließt; Straßen als festgetretener Schnee (grauweißes Band, weiße Schneeränder, braune Wagenspuren, Sand); Hügel als Schneehügel (`snowHill`, Art 14.12.): Schlagschatten nach unten rechts, Licht oben links `snowLit`, weicher Übergang in die blaue Schattenseite `snowShade` `#b9c6d6`, im Mittel dunkler als die Wiese; Schneewehen nur im Windschatten von Wald, Hügel und Bergfried (Wind von oben links, Zunge in Windrichtung, ungleich groß, höchstens 12 je Bild); Wolfsspuren nur außerhalb des größten Baugebiets); Rabenhöhe = Heide (sandgelbe Wiese, Hügel mit Heidekraut in Altrosa und Violett, violette Blüten); Klippenwacht = Küste (graugrüne Wiese, graue Klippenkante, Sandstrand, helles Flachwasser, tiefblaues Meer mit Brandungslinien, Möwen); Dornwald = Tiefer Wald (sattes Dunkelgrün, viel Wald, Glühwürmchen, nachts hell); Nachtzinne = Hochgebirge (kühles Fels-Grün `#b9bfae` mit Geröllfeldern; Hügel als Felskuppen (NK-139, `THEME.cragForm`, keine Facetten-Pyramiden mehr): runder Felskörper mit Licht oben links, zwei Absätze mit dunklem Felsband darunter, Risse, Brocken am Rand, Gras und Blumen in den Lücken, Schneefelder mit weichem Verlauf auf den höchsten; Bergbach mit Steinen und weißer Gischt statt Schilf; Passwege mit Randsteinen und Kehren; nur dunkle Kiefern, locker gesetzt; Berge an den Ecken des Dorfs; wenige Flocken). Wetter nur in `drawVillageAir`, höchstens 70 Flocken, 6 Nebelbänder, 7 Möwen, 40 Glühwürmchen oder 40 fallende Blätter.
- **Kampagne im Menü:** Jede Karte zeigt ein kleines gemaltes Bild ihres Geländes (`mapThumb` in `menu-art.js`, einmal gemalt), gesperrte Karten halb entsättigt.
- **Lesbarkeit geht vor:** Gegner, Angriffswege und Mauerschaden bleiben über dem Gelände klar.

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
- Korn: Windwellen laufen in Böen über die Kornfelder (Ähre biegt sich höchstens 1,6 px). Bei „Bewegung reduzieren“ steht das Korn still. Äcker und Zaun wachsen mit jeder Hof-Stufe.
- Wald (NK-136): Dieselbe Windwelle läuft über die Laubkronen rund um das Dorf. Nur die helle Krone (oben links, mit Blüten) wiegt sich, höchstens 0,11 px je px Baumgröße; der dunkle Kronenkörper, Stamm und Tannen stehen still. Die Bewegung wird zum Rand hin schwächer (`THEME.forest.swayReach` × Baugebiet); weiter draußen bleibt der Wald ein festes Bild. Bei „Bewegung reduzieren“ steht der Wald still.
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
