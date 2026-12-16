# Changelog

## v0.359.8 – 2026-12-16 · Viele Gegner, ruhiges Bild
- **Volle Wellen kosten weniger Kraft.** Das Spiel malt den festen Körper eines Gegners (Kopf der Läufer und Schildträger, Schwarm, Käfer-Panzer, Flieger, Heiler) jetzt einmal und setzt ihn danach nur noch ein. Beine, Aufzugschlüssel, Flügel und Propeller bewegen sich weiter wie bisher. Das Bild sieht gleich aus.
- Gemessen auf dem Eisenkessel in Welle 15 (63 Gegner, Retina, Chromium ohne Grafikkarte): Gegner je Bild 2,5 → 1,3 ms, das ganze Bild 9,9 → 8,2 ms.

## v0.359.7 – 2026-12-16 · Die Vorschau bleibt bei den Fliegern
- **Gletscher vor Welle 20: Nach der ersten Flak sagt die Vorschau weiter „Flieger brechen durch · baue Flak“.** Vorher sprang sie auf „Granaten fehlen“ und zeigte nur leere Mörser. Die Flieger kosteten aber alle Leben. Eine Gießerei mehr hätte nicht geholfen (gemessen: −11 ♥), eine zweite und dritte Flak helfen (−2 ♥, dann ohne Verlust). Die Granaten stehen weiter unter „Details“.
- **„✓ hält“ nennt jetzt immer die Bedingung.** Hält die Welle trotz leerer Türme, steht zuerst „mit deinen Türmen, wenn du die Bauphase abwartest“. So passt die Vorschau zum Knopf „jetzt ✗ Niederlage“ darunter.

## v0.359.6 – 2026-12-16 · Ruhiges Bild nach dem Schieben und Zoomen
- **Nach dem Schieben oder Zoomen läuft das Spiel jetzt so flüssig wie am Start.** Bisher musste das Spiel die Karte in jedem Bild neu umrechnen, sobald du die Karte verschoben oder gezoomt hattest. Jetzt merkt es sich den Boden (Tisch, Platte und Karte mit Netzlicht) als ein fertiges Bild, solange du die Karte nicht bewegst. Das Bild sieht gleich aus.
- **Der warme Schein um das HQ kostet keine Kraft mehr.** Das Spiel malt ihn einmal und setzt ihn danach nur noch ein.
- Gemessen auf dem Eisenkessel in Welle 15 (31 Gebäude, 63 Gegner, Retina, Chromium ohne Grafikkarte): ein Bild nach dem Schieben 21 → 7 ms, ganz herausgezoomt 19 → 6 ms. Im laufenden Spiel mit gebremster CPU: Messingküste 12 → 30 Bilder pro Sekunde, Polarnacht 10 → 20.

## v0.359.5 – 2026-12-15 · Das Bild kostet weniger Kraft
- **Das Spiel zeichnet nur noch, was du siehst.** Bisher malte es in jedem Bild zuerst den ganzen Tisch, dann die ganze Platte und erst dann die Karte darüber. Die Karte deckt beides fast immer zu. Jetzt malt es den Tisch nur neben der Platte und die Platte nur als Rahmen um die Karte. Das Bild sieht gleich aus.
- Gemessen auf dem Eisenkessel in Welle 15 (31 Gebäude, 63 Gegner, Retina): ein Bild braucht beim Start-Zoom etwa 13 statt 21 ms, ganz herausgezoomt etwa 23 statt 35 ms (Chromium ohne Grafikkarte). Auf dem iPad bleibt so mehr Luft für 60 Bilder pro Sekunde.

## v0.359.4 – 2026-12-15 · „Flak ›“ zeigt den Bauplatz
- **Sagt die Vorschau „Flieger brechen durch · baue Flak“, führt der Knopf jetzt zur Flak.** Er heißt „Flak ›“. Ein Tipp wählt die Flak und setzt sie auf das freie Feld unter der Fluglinie, das am nächsten am Flakwerk liegt. Ein Tipp auf ✓ baut sie. Vorher fuhr „Zeigen ›“ nur die Karte zur Mitte.
- **Eine zweite Flak auf derselben Strecke ist kein Fehler.** Jeder Flieger fliegt an jeder Flak vorbei. Die Bau-Vorschau sagt darum „✓ Luftweg doppelt gedeckt“ statt „⚠ Trifft keinen neuen Luftweg“.
- Gemessen auf dem Gletscher vor Welle 20: Mine an der Nordader und 3 Flak dort, wohin „Flak ›“ zeigt, halten die Welle ohne Verlust. 3 Flak verteilt auf die offenen Strecken kosten 7 ♥.

## v0.359.3 – 2026-12-15 · Die Minen-Karte spricht von Schrapnell
- **Nach „Mine ›“ sagt die Karte der Erzmine dasselbe wie die Vorschau.** Auf dem Gletscher vor Welle 20 sprach sie von Granaten und sagte „kein Zuwachs: Schmelze fehlt“. Jetzt zeigt sie „Schrapnell pro Minute“: was das Flakwerk wirklich herstellt (0) und was es mit dieser Mine herstellt (bis 75), dazu „Flakwerk bekommt zu wenig Eisen“.
- **Ein Hinweis unter der Munitions-Leiste steht in einer eigenen Zeile.** Er läuft nicht mehr über den Rand.
- **Englisch:** „Flak works needs iron“ und „only crossbows and flak hit them“ jetzt klein im Satz.

## v0.359.2 – 2026-12-15 · Ruhiges Eis bei Tag
- **Auf dem Gletscher-Eis liegt kein Netz aus weißen Bögen mehr.** Der helle Saum an der Netzkante ist bei Tag halb so stark. Auf dem Eis war er viel zu hell und kreuzte die Fließbänder. Der Schattensaum zeigt die Kante weiter.
- **Bei Tag stehen keine Schneezäune mehr auf den Winterkarten.** Sie lasen sich als dunkle Kratzer im Schnee. Den Weg zeigen jetzt die Stangen. In der Polarnacht bleiben die Zäune.

## v0.359.1 – 2026-12-15 · Das Endfenster zeigt die Flak
- **Verlierst du gegen Flieger, zeigt das Endfenster das Flak-Symbol.** Vorher stand dort ein leeres graues Quadrat. Fällt die Front gegen einen Boss und seine Brut, zeigt das Fenster den Boss.
- **Im Kasten „Durchbruch“ steht zuerst, was gegen den Durchbruch hilft.** Ungenutzte Forschungspunkte stehen danach in einer eigenen, grauen Zeile.
- **Nach einem Bau sagt der Vorschau-Kopf „16 ♥ gerettet“ statt „+16 ♥“.** „+16“ las sich wie 16 Leben dazu.
- **In der einzeiligen Munitions-Leiste steht nur noch „fehlen 50 Gold“.** Vorher war „95 Gold, fehlen 50“ am rechten Rand abgeschnitten. Die volle Leiste zeigt weiter beides.
- **Englisch:** „the wood field runs dry“ und „12 swarms get through“ jetzt klein im Satz; die ★-Zeile heißt „Give ★ to:“.

## v0.359.0 – 2026-12-15 · Die Lagune ist ein Salzgarten
- **Auf der Salzküste sieht man jetzt, wo das Salz herkommt.** Unter dem Hafen-Kanal liegt ein Hauptdamm mit Schleuse. Dahinter liegen sechs Salzbecken mit versetzten Dämmen. Das Wasser wird Becken für Becken heller: oben Meerblau und Türkis, unten Rosa und am Ende eine weiße Salzkruste mit feinen Rissen und drei Salzkegeln.
- **Die Kähne liegen nur noch im Kanal.** In den Becken glitzert nur noch das Meerwasser der ersten zwei Becken.
- Die Lagune bleibt Wasser: Du baust dort nichts, die Saline steht wie bisher am Ufer. Am Spiel ändert sich nichts.

## v0.358.6 – 2026-12-15 · Flak braucht Eisen
- **Die Vorschau prüft vor „baue Flak“, ob das Flakwerk Eisen für mehr Flak hat.** Auf dem Gletscher in Welle 20 bekam das Flakwerk kein Eisen, weil die Gießerei das wenige Eisen zuerst nahm. Vorher stand dort „Flieger brechen durch · baue Flak“, und 7 neue Flak blieben leer. Jetzt steht dort „Flieger brechen durch · Flakwerk braucht Eisen“.
- **„Mine ›“ führt zum Anfang der Kette.** Der Knopf fährt zu einem freien Erzfeld an der Nordader und wählt die Erzmine. Mit einer Mine mehr und 3 Flak hält Welle 20 ohne Verlust. Danach sagt die Vorschau wieder „baue Flak“.
- **Die Munitions-Leiste sagt „reicht“ nur für Flak, die das Werk wirklich versorgt.** Bekommt das Flakwerk zu wenig Eisen, zählt die Leiste, was es wirklich herstellt, und sagt „zu wenig“ mit der Notiz „Flakwerk bekommt zu wenig Eisen“.

## v0.358.5 – 2026-12-15 · Ein Befund, eine Aussage
- **Ein Tipp auf die Munitions-Leiste bleibt auf der Leiste.** Vorher ging der Tipp auf „Bolzen zu wenig → +6 Sägewerke“ durch auf die Karte: Der Turm-Geist sprang unter die Leiste, und es kam „Außerhalb des Netzes“.
- **Das Turm-Fenster sagt „leer“, wenn der Rest nicht für einen Schuss reicht.** Vorher stand oben „Keine Munition“ und darunter „1 / 30 leer in W27“.
- **Die Vorschau nennt im Kopf nur die ♥-Änderung, wenn die Ursache ein anderer Turm ist.** Vorher: Kopf „+0 ♥ · Flak ohne Munition“, Zeile darunter „Dampfmörser leer – …“. Der Hinweis am neuen Turm selbst bleibt.
- **Sind die Türme zu schwach und nicht leer, ist der Munitions-Balken grau.** Vorher stand „Bolzen: nur 11 % der Zeit leer“ über einem roten Balken.
- **Der Hinweis zum Tempo nennt keine falsche Zahl mehr:** „Die Welle läuft wieder mit deinem Tempo.“ Vorher sagte er „2×“, auch wenn man gleich weiter auf 3× tippte.

## v0.358.4 – 2026-12-15 · Leiste und Vorschau sagen dasselbe
- **Die Munitions-Leiste über dem Bau-Reiter sagt „knapp“, wenn die Prognose hält.** Vorher stand nach „Kette bauen ✓“ auf dem Gletscher „✓ hält · kostet kein ♥“ in der Vorschau und gleichzeitig rot „Granaten zu wenig“ in der Leiste. Jetzt ist sie gelb, und die Notiz sagt „Prognose Welle 18: hält. Auf Dauer zu wenig.“
- **Der gesperrte Knopf im Kettenplan („Noch 90 Gold“) hat einen festen dunklen Grund.** Die Straße scheint nicht mehr durch, der Text ist lesbar.
- **Die Gesten-Karte („Ein Finger ziehen …“) liegt deckend über den Tor-Schildern.** Vorher schien das Schild „♥ Tor“ durch ihre Ecke.
- **Das Endfenster zeigt das Diagramm „Leben nach jeder Welle“ ganz,** auch bei 1180 × 820: Die Achse mit „Welle 1 … Boss 25“ liegt nicht mehr hinter den Knöpfen.

## v0.358.3 – 2026-12-15 · Lange Namen und Warnungen passen
- **Lange Turm- und Werknamen brechen in zwei Zeilen um,** statt abgeschnitten zu werden: „Säure-werfer“ und „Bolzen-werkstatt“ statt „Säurewer…“ und „Bolzenwe…“ neben „Abriss“.
- **Die Warnung unten links hat bis zu zwei Zeilen je Teil.** Vorher las man „⚠ 5× Armbrust leer – 8 Gegn…“; jetzt steht der ganze Satz da. Die Karte wächst nach oben.

## v0.358.2 – 2026-12-15 · Ein Rezept gegen Flieger
- **Brechen Flieger durch, sagt die Vorschau nur noch eins:** „Flieger brechen durch · baue Flak“. Der Balken „Bolzen/min 300 von 1.108“ darunter ist weg – er war ein zweites Rezept und hat in der Bauphase Zeit gekostet. Es bleibt der Balken deiner Leben.

## v0.358.1 – 2026-12-15 · Nichts liegt mehr auf der Schrift
- **Die Münzen landen auf dem Gold-Symbol,** nicht mehr auf den Ziffern. Vorher las man nach einer Welle kurz „7●3“ statt 738.
- **Eine Meldung legt sich nicht mehr über die Bilanz oben links.** Steht dort „Welle 2 geschafft · ⌂ 2 · nächstes in 1 Welle“, erscheint die Meldung (z. B. „Kette gebaut …“) darunter.
- **Kettenplan auf einem Rohstoff-Feld:** Die Bau-Nummer des Geists weicht dem Vorrat-Schild aus. Auf dem Gletscher stand die „7“ auf der „320“ der Tasche – man las „32“.
- **Die Saboteur-Warnung passt in die Zeile:** Sie sagt kurz, wo der Turm hin muss und welches Ziel er braucht. Vorher war der Satz abgeschnitten.
- Englisch: „One wood field is empty.“ statt „A field is empty: Wood.“

## v0.358.0 – 2026-12-15 · Gletscher: Der Wimpel weht – hier tippen
- **Auf dem Gletscher weht der Wimpel jeder freien Stange alle 6 Sekunden einmal kurz,** eine Stange nach der anderen den Weg hinauf. So siehst du: Die Stange ist ein Knopf.
- **Ist das Erz leer, führt die Vorschau zur Stange:** Bei „Erz fehlt: Das Feld ist leer …“ fährt „Zeigen ›“ zur freien Stange an der nächsten Erzader. Ihr Wimpel weht sofort, und der Kettenplan für den Mörser steht als Geister auf der Karte – ein Tipp auf „Kette bauen ✓“, fertig.
- Die Stange ist auch weit herausgezoomt leicht zu treffen: Die Trefferfläche wächst auf mindestens 44 Pixel, die Zeichnung bleibt klein.
- Bei Tag wirft die Stange einen langen, flachen Schatten nach rechts unten wie in tiefer Wintersonne. Der Wimpel ist etwas höher.

## v0.357.0 – 2026-12-15 · Schnee bei Tag: Der Netzrand ist eine Schneekante
- **Auf Frostsee, Eisgang, Gletscher und Nordlager bei Tag stehen keine Stangen mehr am Netzrand.** Der Rand deines Netzes ist jetzt eine feine Kante im Schnee: innen ein heller Saum, außen ein leichter blauer Schatten – wie eine frisch gespurte Piste.
- Die Platte ist ruhiger: Auf Eisgang standen rund 45 dunkle Stangen über das Bild verteilt, obwohl dort nichts geschah.
- Auf dem Gletscher ist die Stange mit rotem Wimpel jetzt die einzige Stange auf dem Eis – der Knopf „hier tippen“ fällt leichter auf.
- Ein neues Depot schiebt die Kante mit dem weichenden Dunst nach außen.

## v0.356.2 – 2026-12-15 · Flieger: Vorschau und Niederlage sagen dasselbe
- **Kosten Flieger die meisten Leben, sagt die Vorschau das jetzt vorn:** „✗ Flieger brechen durch · −16 ♥“, aufgeklappt „Flieger brechen durch · baue Flak“. Vorher stand dort „Türme zu schwach“.
- **Das Niederlage-Fenster nennt dieselbe Ursache und ein Rezept:** „Durchbruch: Flieger · baue Flak“ – „Flieger kosteten 16 von 20 verlorenen ♥. Baue Flak …“. Der Satz „Baue 6 Armbrüste direkt am Pfad“ und die doppelte Flieger-Zeile darunter entfallen.
- Gilt für Flieger und Luftschiffe zusammen, sobald sie mindestens die Hälfte der verlorenen Leben kosten. Steht auf der Karte keine Flak, nennt das Spiel die Türme, die dort Flieger treffen.

## v0.356.1 – 2026-12-15 · Kettenplan: Die Kette versorgt deine leeren Türme
- **Stehen schon Türme dieser Art im Netz, nennt der Kettenplan jetzt diese Türme.** Beispiel Gletscher W17, Tasche leer: „Danach 45 Gold · versorgt 7 Mörser“ statt „für Dampfmörser fehlen 45 Gold“. Nach „Kette bauen ✓“ heißt es: „Kette gebaut: 7 Mörser bekommen wieder Granaten.“
- Der Fehlbetrag erscheint nur noch, wenn wirklich noch kein Turm dieser Art steht.

## v0.356.0 – 2026-12-15 · Polarnacht: Licht an der Front
- **In der Polarnacht siehst du jetzt, wo gekämpft wird.** Jeder Schuss wirft einen warmen Lichtschein auf den Boden vor dem Turm, jeder Treffer glimmt kurz am Gegner. Aus der Übersicht flackert die Front genau dort, wo deine Türme arbeiten – und bleibt dunkel, wo nichts mehr schießt.
- Das Licht ist dezent: Es hellt den Boden nur leicht auf und verdeckt keinen Gegner. Bei weitem Zoom ist es aus, ebenso in der Netz-Ansicht und auf allen Karten bei Tag.
- Auch im Endlos-Modus auf der Polarnacht flackert die Front in jeder Nachtschicht.

## v0.355.2 – 2026-12-15 · Kettenplan: Der Hinweis nach dem Bau stimmt
- **Reicht nach „Kette bauen ✓“ das Gold nicht mehr für den Turm, sagt das Spiel das jetzt:** „Kette gebaut. Für Mörser fehlen noch 84 Gold – bis dahin füllt die Kette das Lager im HQ.“ Vorher hieß es immer „Jetzt den Turm setzen“, auch mit 6 Gold in der Kasse.
- Die Kette arbeitet schon ohne Turm: Die Munition sammelt sich im HQ und ist da, sobald der Turm steht.

## v0.355.1 – 2026-12-15 · Gletscher: Die Stange hilft auch bei leerer Tasche
- **Ist das Erz in der Tasche leer, wählt ein Tipp auf eine freie Stange wieder den Mörser.** Der Kettenplan zeigt den Weg zur Ader am Nordrand (zum Beispiel „2 Bauten · 80 Gold“). Vorher sagte die Stange „Deine Kette steht“, obwohl Mörser und Flak leer waren.
- Das gilt auch, wenn du die leeren Minen abgerissen hast.

## v0.355.0 – 2026-12-15 · Gletscher: Die Stange ist ein Knopf
- **Tippe auf eine Stange mit rotem Wimpel.** Das Spiel wählt den Mörser und zeigt den Kettenplan: Die Depot-Geister stehen genau auf den Stangen, bis zum Erz in der Tasche, mit Preis. Ein Tipp auf „Kette bauen ✓“ baut alles.
- Steht deine Kette schon, sagt die Stange das. Wird das Erz in der Tasche leer, tippe wieder auf eine Stange: Dann führt der Plan zur Ader am Nordrand.
- Die Lernkarte „Gletscher“ nennt den Knopf: „über das Eis an den Stangen entlang (… tippe auf eine Stange)“.

## v0.354.0 – 2026-12-15 · Bergpass und Ausgeschöpft: Latschen, Felsköpfe, Findlinge
- **Im Tal stehen jetzt Latschen.** Kleine Gruppen von Bergkiefern stehen am Fuß des Hangs, vor dem Massiv und an den Kuppen, dazu einzelne Findlinge. Sie haben keinen grünen Boden wie der Wald: Holz gibt es weiter nur im Wald. Baust du auf eine Latsche oder einen Findling, verschwindet sie unter dem Gebäude.
- **Die Kuppen haben einen Felskopf** und sind runder schattiert. Du findest sie jetzt auch bei kleinem Zoom.
- Auch im Tagebau „Ausgeschöpft“ stehen Latschen und Findlinge.

## v0.353.0 – 2026-12-15 · Bergpass: Der Hang ist eine Felskante
- **Der Hang im Bergpass ist jetzt eine Stufe im Land.** Oben an der Hochebene steht eine Kante aus Felsblöcken, darunter liegt Geröll, das zum Tal hin dünner wird, dazu ein paar Rinnen. Vorher war der Hang ein Band aus grauen Keilen, das wie ein Reißverschluss aussah.
- **Das Massiv oben links steht im Land.** Es ist hell wie Fels im Morgenlicht, mit Schnee auf den Spitzen und einem Geröll-Fächer am Fuß. Vorher klebte es dunkel auf der hellen Karte.

## v0.352.4 – 2026-12-15 · Kapitel II zeigt den Zug
- **Feldzug, Hauptmenü und Kapitel-Ende zeigen für Kapitel II jetzt den Zug am Pass und den Hafenkai.** Vorher hingen dort noch Gondeln, obwohl es die Seilbahn im Spiel nicht mehr gibt.

## v0.352.3 – 2026-12-15 · Vorposten: Die Warnung kommt fünf Wellen vor dem Ende
- **Am Vorposten zeigt die Wellen-Vorschau ab Welle 17 das Finale.** Sie spielt alle Wellen bis Welle 22 durch und sagt dir, ob deine Linie hält, wenn du nichts mehr baust. Darunter stehen beide Wege mit Preis und Ergebnis, z. B. „Nachschub: +6 Sägewerke, +3 Werkstätten (315 Gold) → Niederlage“ und „Ausbau: Präzision ×7 an 7 Türmen, Sprengkraft ×4 an 4 Türmen (740 Gold) → hält · −5 ♥“. Vorher kam die Warnung erst eine Bauphase vor dem Ende.
- **Das Endfenster widerspricht sich nicht mehr.** Fehlt Munition und hätte dein Gold die Welle gehalten, steht jetzt da: „Mit deinem Gold hätten stärkere Türme die Welle auch mit dieser Munition gehalten: …“. Vorher stand „Bolzen fehlen“ neben einem Turm-Plan ohne Erklärung.

## v0.352.2 – 2026-12-15 · Gletscher: Auf jede Stange passt ein Depot
- **Die Stangen auf dem Gletscher stehen jetzt genau dort, wo deine Depots hinkommen.** Die erste steht am See unter der Gletscherzunge, im Netz des HQ. Jede weitere ist höchstens 3 Felder von der letzten entfernt: Baue ein Depot auf jede Stange, und das Netz wächst über das Eis. Oben teilt sich der Weg: rechts zur Erztasche am Ostrand, geradeaus zur großen Ader am Nordrand. Vorher stand die erste Stange 3,2 Felder weit, und das Depot darauf ging nicht.
- **Der Kettenplan geht über die Stangen.** Wählst du einen Mörser, stehen die Depot-Geister auf den Stangen bis zur Erztasche.
- **Ein Depot knapp außerhalb des Netzes nennt den Abstand:** „Außerhalb des Netzes: 3,2 Felder bis zum nächsten Depot, es reicht 3.“ Dann weißt du, wie weit du es verschieben musst.

## v0.352.1 – 2026-12-15 · Hauptquartier: Der Ausbau-Text passt ins Fenster
- **Im Fenster des Hauptquartiers ist der Text neben dem fertigen Ausbau wieder ganz lesbar.** Auf Messingküste, Hafenfestung und Frostsee lief „Netzradius 5 Felder · Durchsatz 10 Güter/s“ rechts aus dem Fenster und war abgeschnitten. Jetzt bricht der Text in zwei Zeilen um. Geprüft auf allen 15 Karten bei 1180 × 820 und 1366 × 1024, Deutsch und Englisch.

## v0.352.0 – 2026-12-15 · Gletscher: Die Stangen zeigen den Weg über das Eis
- **Auf dem Gletscher stehen Markierstangen mit rotem Wimpel auf dem sicheren Weg.** Sechs Stangen führen von der Gletscherzunge über HQ und See gerade hinauf, über die obere Straße bis zur großen Erzader am Nordrand. Das ist der Weg, den die Lernkarten nennen („über das Eis, sicher, langsam“ und „zwei Depots über das Eis“). Jetzt siehst du ihn auf der Karte, ohne Text.
- Die Stangen stehen auf dem Eis, nicht mehr verstreut auf dem Land. Baust du auf eine Stange, verschwindet sie unter dem Gebäude. Spielregeln und Spielstände ändern sich nicht.

## v0.351.2 – 2026-12-15 · Vorposten: Das späte Gold zählt
- **Die Wellen 19–22 am Vorposten sind stärker** (Lebenspunkte der späten Wellen ×2,1 statt ×1,6). Vorher waren ab Welle 19 alle Türme voll ausgebaut, und über 2.000 Gold blieben liegen. Jetzt fragt das Finale: Wer das Gold liegen lässt, fällt in Welle 22. Wer es in neue Türme und Ketten steckt, hält mit 16 ♥.
- Zwei getrennte Netze mit Flammenwerfern an beiden Hauptquartieren gewinnen weiter (5 ♥), wenn du das Gold verbaust. Leicht bleibt leicht (30 ♥).

## v0.351.1 – 2026-12-15 · Nordlager gemessen, Code aufgeräumt
- **Nordlager bleibt bei 25 Wellen.** Wir haben 28 Wellen gemessen (Luftschiffe, Saboteure, Käfer und ein Koloss vor dem Finale). Die Gasse am Vorposten hält jede späte Welle, darum zählt nur die Stärke am Ende: Alle Wege fallen in denselben zwei Wellen, oder die Lektion „Zieh zum letzten Wald“ wirkt erst ganz am Schluss. Kapitel III hat weiter 25 bis 28 Wellen.
- Intern: „Zeigen ›“ für leere Türme hat eine eigene Datei (`drytowers.js`, Test `drytowers.test.js`). Im Spiel ändert sich nichts.

## v0.351.0 – 2026-12-15 · Jede Winterkarte erzählt ihre Geschichte
- **Frostsee:** Am See wohnen Fischer. Neben den Hütten stehen Trockengestelle mit Fisch und Schlitten.
- **Gletscher:** Steinmänner und Markierstangen mit roter Fahne zeigen den Weg über das Eis.
- **Nordlager:** Das Lager besteht aus Zelten mit Holzstapeln und Schneezäunen. Erreicht dein Netz ein Zelt, leuchtet seine Tür.
- Eisgang behält sein Bild (der Fluss und das brechende Eis), die Polarnacht bleibt bei Nacht. Nur Optik, das Spiel bleibt gleich.

## v0.350.1 – 2026-12-15 · Die Vorschau zeigt, was passiert, wenn du nichts tust
- **Kein falscher Alarm direkt nach einer Welle.** Die Prognose spielt jetzt auf allen Karten zuerst die Bauphase zu Ende. Vorher rechnete sie mit „jetzt rufen“: Direkt nach einer Welle sind die Lager leer, und die Vorschau meldete Verluste (Vorposten W17: −11 ♥), die 20 Sekunden später ohne Bau verschwunden waren. Der Rat „Baue aus oder baue neu“ kommt darum nur noch, wenn Abwarten nicht reicht.
- **Der Preis fürs frühe Rufen steht am Ruf-Knopf** („jetzt ✗ −8 ♥“), auf allen Karten wie bisher auf dem Frostsee.
- Unter einer grünen Prognose steht „mit deinen Türmen, wenn du die Bauphase abwartest“ (Deutsch und Englisch).

## v0.350.0 – 2026-12-15 · Vorposten: Die letzten Wellen fragen nach deinem Gold
- **Öl auch am Vorposten.** Neben dem Vorposten liegt jetzt eine kleine Ölquelle. Hältst du die Netze getrennt, baust du auch im Osten Flammenwerfer gegen die Käfer. Vorher standen dort nur Armbrüste gegen Panzer.
- **Drei Dampfkolosse am Ende.** In Welle 19, 20 und 21 läuft je ein Koloss mit, und die späten Wellen sind zäher. Wer ab Welle 16 nichts mehr baut, verliert im Finale (vorher: 16 ♥ und fast 3.000 Gold übrig).
- **Gold ausgeben lohnt sich.** Ein verbundenes Netz, das weiter baut, hält mit 16 ♥. Getrennte Netze mit Flammenwerfern an beiden Lagern halten mit 6 ♥, mit Ausbau für das übrige Gold mit 20 ♥. Nur Flammenwerfer im Westen fallen in Welle 19.
- Kartentext und Lernkarte nennen beide Ölquellen (Deutsch und Englisch).

## v0.349.1 – 2026-12-14 · Spätwellen auf allen Karten gemessen (keine Spieländerung)
- **Gemessen, nicht gebaut:** Auf 14 von 15 Karten verliert, wer in den letzten Wellen nichts mehr baut – die späten Wellen verlangen dein Gold. Ausnahme ist der Vorposten: Dort hält ein verbundenes Netz die letzten 6 Wellen ohne einen Bau. Härtere Spätwellen würden dort aber zuerst den zweiten Weg (Netze getrennt, Flammenwerfer am HQ) brechen. Darum bekommt zuerst dieser Weg mehr Reserve (Idee im Backlog). Tabelle in `BALANCE.md`.

## v0.349.0 – 2026-12-14 · Eisgang: eine Ursache, ein Hebel – und ein Finale, das dein Gold belohnt
- **Die Vorschau sagt, was fehlt.** Vor Welle 24 stand „Türme zu schwach · Bolzen nur 18 % der Zeit leer“, obwohl 6 Sägewerke und 4 Werkstätten die Welle ohne Verlust hielten. Jetzt prüft die Vorschau, was volle Munition retten würde. Rettet sie die meisten ♥, heißt es „Bolzen fehlen – deine Kette macht zu wenig“, mit dem Balken darunter.
- **„Niederlage“ kommt nie mehr ohne Grund.** Auf Normal und Eisern steht der Grund jetzt direkt unter dem Urteil, zum Beispiel „Flak leer – Flakwerk bekommt zu wenig Eisen“.
- **Vorschau und Endfenster nennen dieselbe Ursache.** Sagte die Vorschau „Flak leer“, heißt das Endfenster „Durchbruch: Schrapnell fehlt“, nicht mehr „Bolzen fehlen“.
- **Ausblick aufs Finale jetzt auch auf Eisgang** (ab Welle 22): Was passiert, wenn du nichts mehr baust, und was bringt mehr Nachschub? Bricht das Finale schon in der nächsten Welle, spricht nur die Zeile dieser Welle – keine zwei Antworten mehr.
- **Welle 26 ist keine Klippe mehr.** Die letzte große Luftflotte hat 6 Luftschiffe und 20 Flieger (vorher 12 und 36). Wer ab Welle 21 nichts baut, verliert weiter. Wer vor Welle 24 die Bolzen-Kette baut und den Rest in Ausbau steckt, hält (5–9 ♥). Der alte Satz „Gold in neue Türme“ war falsch: Das Gold gehört zuerst in Nachschub.
- **Neue Flak steht am Flugweg.** Rät das Spiel zu einer Flak, sucht es den Platz am Weg der Flieger, nicht an der Straße.

## v0.348.0 – 2026-12-14 · Küste bei Tag: Schotterweg, Weiden hinter Mauern, die Festung am Tor
- **Kapitel II hat bei Tag ein Gesicht.** Der Weg der Gegner auf Bergpass, Salzküste, Ausgeschöpft, Vorposten und Hafenfestung ist jetzt ein Schotterweg mit Kies, zwei Fahrspuren und einer hellen Steinkante – keine graue Rennbahn mehr.
- **An der Küste liegen Weiden hinter Trockenmauern.** Bis zu 5 Weiden je Karte, je mit einer Mauer aus Steinen, einem Holzgatter und Findlingen. Sie liegen nur auf freiem Land, nie am Pfad, auf Rohstoffen oder direkt am HQ.
- **Am Strand wächst Strandhafer**, vom Wind zur Seite gebogen.
- **Die Hafenfestung zeigt ihre Festung.** Jedes Tor am Ostrand hat Mauern mit Zinnen und zwei Rundtürme mit Messing-Fahne; eine niedrige Mauer verbindet die drei Tore.
- Nur Optik: Spielregeln, Spielstände und Balance bleiben gleich.

## v0.347.0 – 2026-12-14 · Eisgang: Die letzten Wellen verlangen dein Gold
- **Ab Welle 22 wechseln sich schwere Käfer-Kolonnen und große Luftflotten ab.** W23 bringt 16 Panzerkäfer, W24 10 Luftschiffe mit 32 Fliegern, W25 18 Käfer mit einem Schwarm, W26 12 Luftschiffe mit 36 Fliegern. Vorher kam man ohne einen Bau ab Welle 21 mit 9 ♥ durch – und hatte 3.000 Gold übrig.
- **Wer jetzt spart, verliert.** Ohne Bau ab Welle 21 fällt die Linie in Welle 26. Steckst du das Gold in neue Türme (Flak am Westarm, Mörser und Armbrüste am Ufer), hältst du alles. Die Vorschau warnt rechtzeitig: vor Welle 24 „−12 ♥“, vor Welle 26 „Niederlage“.
- **Leicht bleibt nachsichtig:** Dort hältst du auch ohne Bau (24 ♥).

## v0.346.0 – 2026-12-14 · Polarnacht: Ausblick aufs Finale
- **Die Wellen-Vorschau zeigt in der Polarnacht nach Welle 20 das Finale.** Wie im Nordlager rechnet sie alle Wellen bis Welle 25 durch: Was passiert, wenn du nichts mehr baust? Was bringt mehr Nachschub, was bringt dein Gold als Ausbau? Jeder Weg steht mit Preis und Ergebnis da.
- **Die echte Gefahr steht jetzt im Bild.** Wer ab Welle 19 Gold spart, verliert schon in Welle 22 – die Bolzen gehen aus, nicht die Brut ist schuld. Die Vorschau sagt das vorher: „Niederlage schon in Welle 22 · Türme ohne Munition“.
- **Neuer Nachschub-Weg: „Depots zu einem freien Feld mit Holz, dort mehr Werke“.** Sind alle Wälder in deinem Netz belegt, nennt die Vorschau diesen Weg mit dem Ergebnis bei voller Munition. Das gilt auf allen Karten mit Ausblick.
- **Die Lernkarte „Feuer fängt die Brut“ nennt nur noch Problem und Frist** („Feuer für Welle 25 braucht eine Pumpe bis Welle 22“), nicht mehr das ganze Rezept. Den Vergleich machst du selbst in der Vorschau.

## v0.345.5 – 2026-12-14 · Kein Versehen mehr am Wellen-Knopf
- **Ein Tipp in „Prognose rechnet …“ ruft nichts, auch nicht mit dem nächsten Tipp.** Nach so einem Tipp nimmt der Knopf 1 Sekunde lang keinen Ruf an, sobald der Preis dasteht. Vorher rief ein schneller zweiter Tipp in Kohlental W10 eine Welle, die 17 von 20 ♥ kostete.
- **Kostet ein Ruf mindestens die Hälfte deiner ♥, fragt der Knopf zweimal** – wie bei „✗ Niederlage“: Der erste Tipp zeigt „Nochmal tippen: Welle 10 rufen“, erst der zweite ruft.

## v0.345.4 – 2026-12-14 · Niederlage und Vorschau nennen dieselbe Ursache
- **Das Endfenster spricht wie die Wellen-Vorschau.** Sagte die Vorschau „✗ Granaten fehlen“, stand nach der Niederlage „Durchbruch: Netz zu langsam“ oder „zu wenig Granaten“. Jetzt heißt der Titel „Durchbruch: Granaten fehlen“. Der Grund (zum Beispiel „das HQ liefert zu langsam“) und der nächste Schritt stehen im Satz darunter.

## v0.345.3 – 2026-12-14 · Jede Antwort passt zu deinem Bau
- **Ein Turm-Ausbau nennt seinen Gewinn.** Nach „Präzision I“ steigt über dem Turm „Wirkung +67 %“ auf. Vorher stand dort oft „Bolzen 1 % seltener leer“ – eine Zufallszahl der Vorschau, kein Gewinn des Ausbaus.
- **Ein Förderer spricht nur für seine eigene Kette.** Nach Ölpumpe und Raffinerie steht nicht mehr „Bolzen 3 % seltener leer“. Kleine Schwankungen unter 2 % zeigt das Spiel nicht mehr. Die graue Antwort steht nur noch am Gebäude, nicht ein zweites Mal in der Wellen-Vorschau.
- **Die Finale-Zeile zeigt kein altes Angebot.** Nach einem Kauf steht sie grau mit „rechnet neu …“, bis die neue Rechnung fertig ist. Vorher stand 4–5 s lang noch „Mit deinem Gold möglich“ für Gold, das schon weg war.
- **Kettenplan:** Nach „Kette bauen ✓“ bleibt der Turm am gewählten Feld stehen. Ein Tipp auf ✓ setzt ihn.
- **Stufe 3:** Der gesperrte Knopf sagt „🔒 Meisterstufe · 320 Gold“ statt „🔒 Forschung“. Eine fertige Linie nennt ihre Stufe („Sperrfeuer ✓ · höchste Stufe“). Die Forschung „Meisterstufe“ gilt für jeden Turm, auch für die Flak.
- **Einzahl:** „+1 Feld“ statt „+1 Felder“, englisch „1 enemy past the first row“.

## v0.345.2 – 2026-12-14 · Turm-Fenster und Vorschau sagen dasselbe
- **Das Turm-Fenster warnt vor der nächsten Welle.** In der Bauphase steht neben der Munition „leer in W23“ (orange), wenn die Vorschau diesen Turm in der nächsten Welle leer sieht. Vorher stand dort „30 / 30 reicht“, während die Vorschau „Bolzen fehlen“ sagte.

## v0.345.1 – 2026-12-14 · Zahlen nach der Niederlage und an der gefrorenen Pumpe stimmen
- **Nach einer Niederlage nennt das Spiel das Gold, das du vor der Welle hattest.** Vorher zählte „du hattest 1.089 Gold übrig“ auch die Beute der verlorenen Welle mit, die du gar nicht mehr ausgeben konntest. Jetzt steht dort das Gold der letzten Bauphase, auch im Rat „Gold nicht genutzt“.
- **Eine gefrorene Ölpumpe (Polarnacht) zeigt 0/min.** Vorher stand dort „≈ 25/min“, obwohl sie noch nichts fördert.

## v0.345.0 – 2026-12-14 · Eisgang dauert länger
- **Eisgang hat jetzt 27 statt 25 Wellen (etwa 41 Minuten).** Die späten Wellen bringen nicht mehr nur Flieger und Luftschiffe: Käferkolonnen, ein Schwarm und am Ende Flieger mit Käfern zugleich. Dann brauchst du auch spät Mörser und das Eisen von der Nordbrücke, nicht nur die Flak.
- **Früh rufen bleibt ein Risiko.** Wer jede Welle früh ruft, hält bis zum Ende nur mit dem Arsenal an den Depots. Mit Umschlag fällt die Linie in Welle 26.

## v0.344.5 – 2026-12-14 · Beschädigter Spielstand: Sicherung springt ein (Codex #138)
- **Ein Spielstand mit ungültigen Gegnern oder Trägern lädt jetzt die Sicherung.** Vorher konnte so ein Stand das Spiel beim Laden stören. Ein intakter Hauptstand bleibt die erste Wahl.

## v0.344.4 – 2026-12-14 · Eisenkessel Welle 15: Zeichenschritte gemessen (Codex #135)
- **Wo das Zeichnen in einer vollen späten Welle Zeit braucht, ist jetzt messbar.** Eisenkessel Welle 15, Seeds 1/7/17, doppelte Pixeldichte: etwa 70 % der Zeit im Zeichnen der Platte, 17 % in den Wegpfeilen, 5 % in den Gebäuden. Keine Spieländerung, nur eine Messung (`tests/d3-render-profile.mjs`); eine Messung auf dem iPad fehlt noch.

## v0.344.3 – 2026-12-14 · Der Ruf-Knopf nennt die Spanne
- **Frostsee: Der Preis für „jetzt rufen“ ist ehrlich.** Manche Wellen sind so knapp, dass eine Sekunde früher oder später rufen den Ausgang ändert: Welle 12 kostet je nach Moment 0 bis 12 Leben. Der Knopf zeigt darum jetzt die Spanne für einen Ruf in den nächsten zwei Sekunden, zum Beispiel „jetzt ✗ 0 bis −12 ♥“. Sind sich alle Rechnungen einig, steht wie bisher eine Zahl da.
- **„jetzt ✗ Niederlage möglich“:** Kann der Ruf die Partie kosten, fragt der Knopf weiter zweimal.

## v0.344.2 – 2026-12-14 · Der Ruf-Knopf wartet auf die Prognose
- **Kein Ruf mehr ins Blaue.** Direkt nach einer Welle rechnet das Spiel die Prognose für die nächste. Bis sie da ist, steht auf dem Knopf „Prognose rechnet …“, und ein Tipp ruft noch keine Welle (höchstens 4 Sekunden). So rufst du bei 3× nicht aus Versehen eine Welle, die dich die Partie kostet.
- **Bei „jetzt ✗ Niederlage“ fragt der Knopf zweimal.** Der erste Tipp zeigt „Nochmal tippen: Welle 14 rufen“, erst der zweite Tipp innerhalb von 3 Sekunden ruft die Welle. Kostet die Welle nur Leben, ruft der erste Tipp wie bisher.

## v0.344.1 – 2026-12-14 · Der ★ sagt, wenn der andere Weg besser wird
- **Frostsee (Probe „★ als Tausch“):** Steht dein ★ am Werk, das jetzt schlechter hält, sagt die Wellen-Vorschau es dir in einer eigenen Zeile: „Neu: ★ Flakwerk hält jetzt besser.“ Der Rahmen wird orange. Ein Tipp auf den besseren Weg setzt den ★ um, die Zeile geht weg. So verpasst du den Wechsel in Welle 21 nicht mehr.
- **Gemessen (keine Spieländerung):** HQ mit Weiche auf den längeren Karten neu geprüft. Bergpass, Hafenfestung, Eisgang, Salzküste und Ausgeschöpft bleiben ohne die Wahl, weil eine Lektion der Karte sonst bricht. Das Depot mit Weiche im Nordlager kostet den Hauptbot weiter Leben (12 → 5 ♥). Tabelle in `BALANCE.md`.

## v0.344.0 – 2026-12-14 · Treffer stäuben im Schnee
- **Auf den Winterkarten bei Tag stäubt ein Treffer weiß auf.** Trifft ein Bolzen einen Panzer, siehst du statt goldener Funken einen kurzen Schnee-Hauch. Gold verschwand auf dem hellen Schnee. Höchstens 12 Hauche zugleich, so bleibt die Platte ruhig.
- **Flieger über Schnee haben einen kräftigeren Schatten.** Das helle Segeltuch hebt sich kaum vom Schnee ab; Kontur und Schatten zeigen jetzt klar, wo der Schwarm fliegt.
- **Der Rauch um gebremste Gegner ist auf Schnee dichter.** Du siehst sofort, welche Gegner gebremst laufen.

## v0.343.0 – 2026-12-14 · Die Halde steht hoch, Hecken wachsen am Stück
- **Die Halde in Kapitel I hat jetzt Höhe.** Die Spitze sitzt oben links, die Flanken sind dunkler, und ein Grat läuft von der Spitze nach unten rechts. Der Schatten fällt weiter. Die Lore fährt auf einem dunklen Gleisbett mit Messing-Schienen nach oben.
- **Hecken sind keine Perlenkette mehr.** Die Büsche sind verschieden groß und stehen auf einem grünen Band. Ein breites Feld (ab 4 Feldern) hat seine Hecke an zwei Seiten als L, an einer Ecke verbunden. Am offenen Ende jeder Hecke steht ein Baum.
- **Gemessen (keine Spieländerung):** Die Forschungs-Weichen fragen jetzt beide Wege im gleichen Platz ab. Forschungsflügel, Hartkern und Akkord sind auf einzelnen Karten die bessere Wahl. Feldwerkstatt, Fernversorgung und Exerzierplatz ändern das Ergebnis der Bots nie, auch mit +30 % Schaden nicht. Tabelle in `BALANCE.md`.

## v0.342.0 – 2026-12-14 · Sägewerke als Holzdeck, Turmsockel aus Gusseisen
- **Bei Tag steht jeder Förderer auf einem dunklen Bohlen-Deck.** Sägewerk, Mine, Zeche, Ölpumpe, Saline, Gasbohrung und Kupfermine sind keine hellen Karten mehr. Das Deck hat Fugen, eine Lichtkante oben links und einen Schatten. Das Zeichen darauf ist hell (Metall und Messing). So liest du die Mitte als Holzplatz und Bergwerk, nicht als Knöpfe. Steht ein Förderer still, wird sein Zeichen blasser, das Deck bleibt.
- **Im Winter (Kapitel III) liegt Schnee auf der oberen Kante des Decks.**
- **Die Turmsockel in Kapitel I sind jetzt warmes Gusseisen statt kaltes Schiefer-Blau.** Kapitel II und III und alle Nacht-Karten bleiben, wie sie waren.

## v0.341.4 – 2026-12-14 · Schnellträger lohnen sich
- **Die Forschung „Schnellträger“ ist jetzt eine echte Wahl gegen „Lastkarren“.** Die Träger laufen weiter 30 % schneller und sind darum früher zurück: HQ und Depots schlagen jetzt auch 30 % mehr um. Vorher hat kein Weg je die Schnellträger gewählt, denn ein schneller Träger kam nur früher an, er brachte nicht mehr. Im Forschungsbaum siehst du jetzt beide Zahlen (Träger und Durchsatz). Beispiel Vorposten: mit Schnellträgern 14 ♥, mit Lastkarren 11 ♥. Auf dem Frostsee bleiben die Lastkarren vorn.
- **Gemessen:** Ein Bot wählt seine Forschung jetzt selbst. Sparmunition wählt er auf 12 von 15 Karten, sechs andere Knoten nie. Tabelle in `BALANCE.md`.

## v0.341.3 – 2026-12-14 · Forschung gemessen (keine Spieländerung)
- **Gemessen, nicht gebaut:** Auf allen 15 Karten bleiben am Ende einer Partie 300 bis 1.400 Forschungspunkte liegen. Die Weichen der Forschung kämen erst spät (Welle 13 bis 24) und ändern das Ergebnis fast nie. Depot II, Sparmunition, Notreserve und Doppelschicht nimmt jeder Weg. Das ist die Grundlage für den Umbau der Forschung in Ebenen (früh, mitte, spät). Tabelle in `BALANCE.md`.

## v0.341.2 – 2026-12-14 · Eisenkessel Welle 15: Rechenzeit gemessen (Codex #133)
- **Die Spiellogik bleibt auch in einer vollen späten Welle schnell.** Eisenkessel Welle 15, Normal, Seeds 1/7/17: 31 Gebäude, bis 63 Gegner und 23 Träger; im Mittel 0,03 ms je Takt. Das Zeichnen in Chromium braucht bei doppelter Pixeldichte im Mittel 12,7 ms. Eine Messung auf dem iPad fehlt noch. Keine Spieländerung, nur eine Messung (`tests/d3-eisenkessel.mjs`).

## v0.341.1 – 2026-12-14 · Frostsee: Prognose und ★-Zeile sagen dasselbe
- **Auf dem Frostsee rechnet die Prognose jetzt wie die ★-Zeile: Du wartest die Bauphase ab.** Beispiel Welle 21 mit ★ am Flakwerk: Die ★-Zeile sagt „★ Flakwerk 7 ♥“, die Prognose „✓ hält · kostet kein ♥“. Vorher sagte die Prognose „Niederlage“, denn sie rief die Welle sofort. Das Eisen der Bauphase fehlte ihr.
- **Der Ruf-Knopf nennt den Preis, wenn du früher rufst:** „Welle 22 rufen · +62 Gold · jetzt ✗ Niederlage“. Ist genug Eisen da, verschwindet der Preis (dort nach etwa 13 Sekunden).
- Der Satz unter „✓ hält“ heißt dort „mit deinen Türmen, wenn du die Bauphase abwartest“. Auf allen anderen Karten bleibt alles wie bisher.

## v0.341.0 – 2026-12-14 · „Für alle“ hilft auch mit wenig Gold
- **Der Knopf „für alle“ kauft jetzt so viele Ausbauten, wie dein Gold reicht.** Beispiel Salzküste Welle 20: „Präzision für 2 von 15 · 120 Gold“. Vorher stand dort „für alle 15 · 900 Gold“ grau, und der Knopf tat nichts, bis das ganze Gold da war.
- **Zuerst der Turm, den du angetippt hast, dann die Türme mit den meisten Abschüssen.** Sie stehen dort, wo gekämpft wird. Die anderen folgen mit dem nächsten Tipp.
- Ab 300 Gold fragt der Knopf weiter einmal nach („Tippe noch einmal“). Reicht das Gold für keinen Ausbau, bleibt er grau und nennt den Preis für alle.

## v0.340.4 – 2026-12-14 · Frostsee: Die ★-Vorschau sagt, wann die ♥ gelten
- **Der Kopf der ★-Zeile nennt die Welle:** „★ an welches Werk? ♥ nach Welle 19:“. Die ♥ unter „★ Gießerei“ und „★ Flakwerk“ sind die Leben nach dieser Welle, kein Verlust. Vorher stand dort „★ bis Welle 19“, und „7 ♥“ las sich wie ein Verlust.
- **Gemessen, nicht gebaut:** Reine Luftwellen machen ★ Flakwerk nicht öfter zur besseren Wahl. Die Flak bekommt auch mit ★ an der Gießerei genug Eisen; im stehenden Netz fehlen Bolzen (Tabelle in `BALANCE.md`).

## v0.340.3 – 2026-12-14 · Vorposten: Saboteure gegen gleich viele Läufer gemessen (Codex #130)
- **Saboteure gefährden das Netz, nicht die Leben.** Gleicher Bot, Normal, Seeds 1–5: mit Saboteuren 16 ♥, mit gleich vielen Läufern an ihrer Stelle 12 ♥. Läufer haben andere Werte; die Messung zeigt die Wirkung der Schnitte nicht allein. Keine Spieländerung, nur eine Messung (`tests/d6-vorposten.mjs`).

## v0.340.2 – 2026-12-14 · Spielstand: mehr beschädigte Stände erkannt (Codex #128, #129)
- **Die letzte lesbare Sicherung springt auch dann ein, wenn im Hauptspielstand Gegner-, Transport-, Geschoss- oder Effektlisten fehlen oder Forschung und Statistik kaputt sind** (Codex #128).
- **Ein beschädigtes Gebäude im Hauptspielstand verdeckt die Sicherung nicht mehr** (Codex #129).

## v0.340.1 – 2026-12-14 · Frostsee: Die ★-Vorschau springt nicht mehr
- **Ein Tipp auf einen ★-Weg setzt nur den Rahmen um.** Die ♥ beider Wege bleiben stehen, denn beide Wege sind schon gerechnet. Vorher rechnete die Vorschau nach dem Tipp neu und zeigte eine andere Zahl (zum Beispiel 16 ♥ → 11 ♥).
- **Die Zahl hängt nicht mehr von der Sekunde ab.** Die Vorschau spielt jetzt die ganze Bauphase zu Ende, wie die Partie, wenn du wartest. Vorher begann sie die Welle sofort und ließ die Lieferungen der restlichen Bauphase weg. Nach Welle 17 heißt es jetzt „★ Gießerei 19 ♥ · ★ Flakwerk 7 ♥“, nach Welle 21 liegt ★ Flakwerk vorn.

## v0.340.0 – 2026-12-14 · Kohlerevier bei Tag: Äcker, Hecken und eine Halde
- **Kapitel I sieht bei Tag aus wie bestelltes Land.** Außerhalb des Netzes liegen jetzt Äcker: Weizen mit Furchen, Klee und Brache, an ein bis zwei Seiten eine Hecke. Auf dem Kohlental sind es höchstens 6 Äcker, auf den anderen Karten von Kapitel I höchstens 8.
- **Eine Halde sagt „Kohlerevier“.** Nahe dem HQ, außerhalb des Netzes, steht eine Spitzhalde mit Licht- und Schattenseite, Schlagschatten und einer Schienenspur zur Spitze (Kohlental 1, sonst höchstens 2). Baust du ein Gebäude auf die Halde, verschwindet sie.
- **Der Dunst außerhalb des Netzes ist leiser** (Kapitel I und II bei Tag): Häuser und Wasser draußen sind nicht mehr milchig. Wasser bekommt nur die Hälfte des Dunsts. Das Netz bringt weiter die Farbe.
- Äcker und Hecken bleiben flach und leise: Sie halten 2 Felder Abstand zu Pfad, Wasser und Rohstoff-Feldern und sperren keinen Bauplatz. Kein Spielstand ändert sich.

## v0.339.0 – 2026-12-14 · Probe auf dem Frostsee: ★ als Tausch
- **Die Wellen-Vorschau zeigt beide ★-Wege mit ihrem Ergebnis.** Beispiel Welle 18: „★ bis Welle 19: Welches Werk zuerst?“ – „★ Gießerei 17 ♥“ und „★ Flakwerk ✗ Niederlage“. Ein Tipp auf einen Weg gibt diesem Werk den ★. Der Weg mit den meisten ♥ ist grün, der jetzige ★ hat einen Messing-Rahmen.
- **Der ★ ist weicher.** Das Werk mit ★ bekommt jetzt 2 von 3 Eisen, das andere Werk den Rest. So kostet jeder Weg etwas, und keiner nimmt dem anderen Werk alles.
- Das Werk-Fenster und die Lernkarte „Frost: Eisen ist knapp“ sagen das jetzt: „Bekommt 2 von 3 Lieferungen Eisen, die anderen Werke den Rest.“
- Die Zeile kommt nur, wenn die zwei Wege verschieden ausgehen. Sie gilt nur auf dem Frostsee.

## v0.338.2 – 2026-12-14 · Frostsee: Warnung und Endfenster nennen den ★ Vorrang
- **Fehlt einem Werk Eisen, weil ein anderes Werk ★ Vorrang hat, sagt das Spiel das jetzt auch.** Beispiel Frostsee Welle 18 mit ★ am Flakwerk: Die Warnung zeigt „★ Vorrang an die Gießerei“. Ein Tipp darauf öffnet die Gießerei mit ihrem ★-Schalter.
- Vorher verlangte die Warnung eine neue Zeche, Schmelze und Gießerei (alle drei standen schon). Das Endfenster verlangte 5 Sägewerke. Mit diesem Rat hast du wieder verloren.
- Das Endfenster sagt jetzt: „Die Gießerei bekam zu wenig Eisen, denn das Flakwerk ist vorher dran. Tippe die Gießerei an und gib ihr ★ Vorrang.“ Mit ★ an der Gießerei hält Welle 18 ohne Verlust.

## v0.338.1 – 2026-12-14 · Fehler behoben: Jedes Gebäude öffnet sein Fenster wieder
- **Ein Tipp auf ein Werk, ein Depot oder das HQ öffnet wieder sein Fenster.** Seit v0.333.4 kam stattdessen „Etwas ist schiefgelaufen“. Auf dem Frostsee konnte man darum keinem Werk den ★ Vorrang geben.
- „Weiterspielen“ im Fehlerfenster hebt jetzt die Auswahl auf. So öffnet sich das Fenster nicht sofort wieder.
- Der automatische Probelauf tippt jetzt auch ein Sägewerk, eine Werkstatt und das HQ an. Er meldet so einen Fehler künftig selbst.

## v0.338.0 – 2026-12-14 · Frostsee: drei Wellen mehr, und jede späte Welle fragt
- **Der Frostsee hat jetzt 28 Wellen statt 25.** Die späten Wellen sind keine leeren Wellen mehr. Sie wechseln zwischen Boden und Luft: Panzerkäfer (Welle 16 und 24), ein Schwarm aus 28 Fliegern (Welle 18), Luftschiffe und Käfer zugleich (Welle 19), 50 Schwärmer (Welle 21), 32 Flieger (Welle 22), Luftschiffe (Welle 25), Flieger und Käfer zugleich (Welle 26).
- Damit stellt jede späte Welle wieder die Frage des Frostsees: Gibst du das knappe Eisen mit ★ Vorrang der Gießerei (Mörser gegen Panzer) oder dem Flakwerk (Flak gegen Flieger)?
- Mehr Zeit zum Ausbauen: Eine Partie dauert etwa 39 statt 33 Minuten. Wer nach dem Aufbau keine Türme mehr baut, verliert den Himmel schon in Welle 18. Nur mit Armbrüsten fällt die Linie in Welle 22.

## v0.337.0 – 2026-12-14 · Kupferschlucht: zwei Wellen mehr vor dem Boss
- **Die Kupferschlucht hat jetzt 17 Wellen statt 15.** Vor dem Boss kommen ein Schwarm aus 14 Fliegern (Welle 15) und eine Wand aus 12 Schildträgern (Welle 16). Beides ist Arbeit für deine Spulen: Sie treffen Flieger und springen durch eine Gruppe.
- Mehr Zeit zum Ausbauen: Eine Partie dauert etwa 25 statt 22 Minuten. Nur mit Armbrüsten fällt die Linie weiter in Welle 14.
- Kapitel I wächst damit von vorn nach hinten: Kohlental 14, Messingküste und Rostfluss 15, Kupferschlucht 17, Eisenkessel 18 Wellen.

## v0.336.0 – 2026-12-14 · Eisenkessel: Das Finale von Kapitel I dauert länger
- **Eisenkessel hat jetzt 18 Wellen statt 15.** Vor dem Finale kommen drei neue Wellen: In Welle 15 stürmen 24 Schildträger nur das Südtor, in Welle 16 kommen 16 Flieger, in Welle 17 stürmen 14 Panzerkäfer nur das Nordtor. Der Druck steigt gleichmäßig bis zum Boss.
- **Neue Lernkarte nach Welle 14: „Sturm auf ein Tor“.** Sie sagt, welches Tor wann stürmt. Die Wellenvorschau zählt die Gegner je Front, am Tor steht die rote Zahl.
- Mehr Zeit zum Ausbauen: Eine Partie dauert jetzt etwa 26 statt 22 Minuten. Ein Turm neben dem HQ erreicht weiter beide Fronten; wer nur eine Front verteidigt, bricht beim ersten Sturm.

## v0.335.1 – 2026-12-14 · Sicherung greift bei mehr beschädigten Spielständen
- Die letzte lesbare Sicherung wird auch bei weiteren beschädigten Grunddaten eines Hauptspielstands verwendet (fehlendes Spielfeld, ungültiges Gold oder Leben).

## v0.335.0 – 2026-12-14 · Gletscher: Die Karte rechnet mit deinen Minen
- **„Die Tasche wird leer“ rechnet jetzt live:** Die Lernkarte nach Welle 10 nennt keine feste Welle mehr. Sie rechnet mit deinen Minen: „Bei deinem Abbau ist das Feld mit 254 Erz nach etwa Welle 18 leer.“ Mehr Minen in der Tasche = früher leer.
- **Eine Wahl statt eines Rezepts:** Die Karte sagt nicht mehr, was du bauen sollst. Sie nennt die Wahl: Bevor in Welle 12 die 12 Flieger kommen – baust du zuerst die Flak oder den Weg zur Ader?

## v0.334.5 – 2026-12-14 · Erschwernis „Zähe Bosse“ ist jetzt spürbar
- **Bosse haben mit „Zähe Bosse“ 150 % mehr Lebenspunkte** (bisher 75 %). Vorher kostete die Erschwernis auf keiner Karte ein Herz, brachte aber ×1,2 Punkte. Jetzt verlierst du auf den meisten Karten 5–10 Herzen, wenn du nicht stärker ausbaust – so wie bei den anderen Erschwernissen mit ×1,2.

## v0.334.4 – 2026-12-14 · Neue Wege im Schnee sind sichtbar
- **Fußspuren auf Schnee und Eis:** Ein neuer Weg zeigt im Winter eine Fußspur, bis Waren darauf fließen. Auf dem Gletscher-Eis war diese Spur bisher nicht zu sehen – eine neue Kette zur Nordader sah aus wie nicht verbunden. Jetzt sind die Spuren dunkler und etwas größer. Du siehst sofort, welche Minen und Depots verbunden sind.

## v0.334.3 – 2026-12-14 · Aufräumen im Code (keine sichtbare Änderung)
- Der Code-Umbau ist am Ziel: Keine Datei hat mehr als 1.500 Zeilen. Fünf Teile der Hauptdatei haben jetzt eigene Dateien: die Warnung „Munition reicht noch ~N s“ und der Störsender-Hinweis, die Zeichen-Ebenen der Karte (Verbund, Rauch, Netz-Gegner, Hang-Blitz), die Kamera hinter dem Hauptmenü, das Meilenstein-Fenster und die Marken „neu“ und „mehr“ in der Wellen-Vorschau. Im Spiel ändert sich nichts.

## v0.334.2 – 2026-12-14 · Unvollständiger Spielstand lädt die Sicherung (Codex #125)
- Eine lesbare Sicherung wird auch dann verwendet, wenn dem Hauptspielstand die Gebäudeliste fehlt.

## v0.334.1 – 2026-12-14 · Ausbau-Karte und Finale sagen dasselbe
- **Kein grünes „+107 %“ mehr, wenn die Munition fehlt:** Sagt das Finale unter „für alle“ „zu wenig Bolzen“, zeigt die Ausbau-Karte der Armbrust den Balken jetzt gelb mit „nur mit Bolzen +107 %“. So siehst du: Der Ausbau wirkt erst, wenn die Bolzen ankommen. Andere Türme bleiben grün.

## v0.334.0 – 2026-12-14 · Gletscher: Die Tasche wird leer
- **Das Erz am Gletscher geht zur Neige:** Die Tasche am Ostrand reicht nur bis etwa Welle 16. Oben am Nordrand, jenseits der Straße, liegt eine große Erzader. Bau rechtzeitig zwei Depots über das Eis nach Norden und zwei Minen an die Ader – sonst fehlen dir Granaten und Schrapnell in den späten Wellen.
- **Neue Lernkarte nach Welle 10:** „Die Tasche wird leer“ sagt, wann das Erz endet und wo die Ader liegt. Die Zahl am Feld zeigt, wie viel Erz noch liegt.
- Holz, Kohle, Öl, Kupfer und Gas bleiben am Gletscher unbegrenzt. Der dritte Stern erlaubt jetzt 11 Depots (2 mehr für den Weg zur Ader).
- Gemessen: Weg über das Eis mit der Ader 12 ♥, Weg am Rand mit der Ader 7 ♥; ohne die Ader fällt die Linie in Welle 18. Partien, die schon laufen, behalten unbegrenztes Erz.

## v0.333.4 – 2026-12-14 · „Für alle“ fragt nach und nennt das Finale
- **Kein teurer Tipp ohne Rückfrage:** Kostet „Präzision für alle“ 300 Gold oder mehr, fragt der Knopf zuerst: „900 Gold ausgeben? Tippe noch einmal“. Erst der zweite Tipp (innerhalb von 3 s) kauft.
- **Der Knopf nennt das Finale:** Ist die Finale-Zeile aktiv, steht unter dem Knopf, wie das Finale mit dem Gold auf diesem Pfad ausgeht, z. B. „→ Finale: Niederlage · zu wenig Bolzen“ (rot) oder „→ Finale: hält · −6 ♥“ (grün).
- **Leeres Erz-Feld hinter dem Eisen:** Fehlt einer Gießerei Eisen, weil das Erz-Feld leer ist, sagt die Finale-Zeile jetzt „Werke auf ein volles Feld mit Erz umziehen“ statt nur „volle Munition“. „Nachschub: volle Munition“ allein bekommt nie mehr das grüne ✓, denn es nennt keinen Bau.

## v0.333.3 – 2026-12-14 · Finale zeigt den Umzug zum vollen Feld
- **Die Finale-Zeile sagt jetzt, was hilft:** Ist ein Feld schon leer, aber ein anderes Feld mit demselben Rohstoff noch voll, heißt der Nachschub-Weg „Werke auf ein volles Feld mit Holz umziehen · volle Munition: hält“. Vorher stand dort nur „volle Munition → hält“, ohne zu sagen, wie.
- Im Nordlager zeigt die Zeile damit ab Welle 20 auf den letzten Wald, wenn du ihn noch nicht nutzt.

## v0.333.2 – 2026-12-14 · Vorposten mit und ohne Saboteure geprüft (Codex #123)
- Keine sichtbare Änderung. Codex hat Vorposten auf Normal mit dem Verbund-Plan fünfmal ganz durchgespielt (Bot): Mit Saboteuren gewinnt er in Welle 22 mit 16 Leben, obwohl sie das Netz zweimal schneiden; ohne Saboteure mit 14 Leben.

## v0.333.1 – 2026-12-14 · Sicherung bleibt nach Wiederherstellung erhalten
- Deine letzte lesbare Sicherung bleibt erhalten, wenn nach der Wiederherstellung erneut ein Speicherfehler auftritt.

## v0.333.0 – 2026-12-14 · Nordlager: Der letzte Wald
- **Das Lager zieht zweimal um:** Im Nordlager werden jetzt auch die Wälder am Vorposten leer – der nördliche um Welle 15, der südliche um Welle 21. Ohne neues Holz fehlen in den letzten Wellen die Bolzen, und die Linie fällt im Finale.
- **Der letzte Wald:** Südlich der Biegung liegt ein großer Wald, den bisher niemand brauchte. Drei Depots an der Ecke des Pfads vorbei und zwei Sägewerke holen sein Holz. Mit ihm hält die Gasse das Finale.
- **Neue Lernkarte nach Welle 12:** „Der letzte Wald“ sagt, wo das Holz liegt und bis wann du den Weg bauen solltest. Die Zahl am Feld zeigt, wie viel Holz noch liegt.
- **Dritter Stern:** höchstens 9 Depots statt 6 – der Umzug zum letzten Wald braucht drei. Eine lange Kette zwischen beiden Lagern kostet den Stern weiter.

## v0.332.0 – 2026-12-13 · Ausbau für alle gleichen Türme mit einem Tipp
- **Schluss mit 24 Einzel-Ausbauten:** Unter den Ausbau-Karten eines Turms steht jetzt „Präzision für alle 12 · 660 Gold“. Ein Tipp baut alle Türme dieser Art aus, die auf derselben Stufe stehen – den gewählten Turm eingeschlossen.
- Der Knopf erscheint ab 3 gleichen Türmen. Türme, die schon eine Stufe weiter sind, bleiben, wie sie sind.
- Reicht dein Gold nicht für alle, passiert nichts, und eine Meldung nennt den Preis. Der Knopf ist dann blass.
- So passt der Plan der Finale-Zeile („Ausbau: Präzision ×24 an 12 Türmen“) zu zwei Tipps statt zu 24.

## v0.331.0 – 2026-12-13 · Finale: zwei Wege, ein Urteil je Zeile
- **Zwei Wege zur Wahl:** Die Zeile „Finale“ nennt jetzt beide Wege nebeneinander, jeder mit Preis und Ergebnis: „Nachschub: +6 Sägewerke, +3 Werkstätten (315 Gold) → Niederlage“ und „Ausbau: Präzision ×24 an 12 Türmen (1.300 Gold) → hält · −6 ♥“. Der bessere Weg, der das Finale hält, ist grün mit ✓. Du wählst.
- **Ausgeschöpft sagt, was hilft:** Wird ein Feld leer, heißt der Nachschub-Weg „Werke auf ein volles Feld mit Holz umziehen · volle Munition: hält“ – nicht mehr nur „mehr Werke dort helfen nicht“.
- **Hält kein Weg,** steht beim Grund zusätzlich „Türme zu schwach für Welle 23“.
- **Kein Widerspruch mehr:** Steht unter der Vorschau eine Finale-Zeile, sagt die Prognose darüber „Diese Welle: ✓ hält“ statt „Prognose: ✓ hält“. So ist klar: Grün gilt für die nächste Welle, Rot für das Finale.

## v0.330.2 – 2026-12-13 · Alter Ausgeschöpft-Stand startet sauber neu (Codex #121)
- Ein alter Spielstand auf Ausgeschöpft (vor dem Kartenumbau) wird zusätzlich geprüft: Er beginnt auf der neuen Karte wieder bei Welle 0 und behält Seed, Schwierigkeit, Regeln und Erschwernisse. Im Spiel ändert sich nichts.

## v0.330.1 – 2026-12-13 · Finale: Holz nur, wenn Holz das Finale hält
- **Kein Grund mehr ins Leere:** Sagt die Zeile „Finale“, dass die Armbrust leer ist, rechnet das Spiel jetzt auch den Nachschub-Schritt aus dem Niederlage-Fenster vor (zum Beispiel „+6 Sägewerke, +3 Werkstätten“). Nur wenn dieser Schritt das Finale hält, nennt die Zeile ihn – mit Preis und Ergebnis: „… · +5 Sägewerke, +5 Werkstätten (375 Gold): hält ohne Verlust“.
- **Hält mehr Holz nicht, sagt die Zeile das:** „Mehr Holz allein hält nicht (+6 Sägewerke, +3 Werkstätten: Niederlage schon in Welle 24) · Türme zu schwach für Welle 23“. Rettet dein Gold das Finale mit Ausbau, steht dort „Ausbau hilft mehr“ – Grund und Gold-Plan zeigen dann auf denselben Weg (Salzküste ab Welle 19).

## v0.330.0 – 2026-12-13 · Ausblick aufs Finale auch auf Salzküste und Ausgeschöpft
- **Kein Finale kippt mehr ohne Warnung:** Auf der Salzküste und auf Ausgeschöpft zeigt die Wellen-Vorschau jetzt ab 5 Wellen vor dem Ende die Zeile „Finale (Welle n)“ – wie im Nordlager. Sie rechnet alle Wellen bis zum Schluss durch: Was passiert, wenn du nichts mehr baust? Liegt es an der Munition? Rettet dein Gold das Finale?
- **Salzküste:** Nach Welle 19 sagt die Zeile zum Beispiel „Niederlage schon in Welle 23 · Armbrust leer – Bolzenwerkstatt bekommt zu wenig Holz · mit voller Munition: hält ohne Verlust“. Die Käfer-Kolonnen am Ende kommen nicht mehr aus heiterem Himmel.
- **Ausgeschöpft:** Die Zeile nennt das Feld, das leer wird („Feld mit Holz leer ab Welle 19, mehr Werke dort helfen nicht“). So weißt du rechtzeitig: umziehen, nicht nachbauen.

## v0.329.1 – 2026-12-13 · Alte Spielstände mit leeren Rohstofffeldern laden sicher (Codex #120)
- Alte Spielstände auf Ausgeschöpft werden zusätzlich geprüft: Ein halb oder ganz leeres Waldvorkommen behält nach dem Laden genau seinen Vorrat, und ein leeres Feld liefert kein Holz mehr. Im Spiel ändert sich nichts.

## v0.329.0 – 2026-12-13 · Küste: Kähne am Kai
- **Leben im Hafen:** Am Kai liegen jetzt Kähne – auf der Salzküste drei, in der Hafenfestung einer. Sie liegen längs der Mauer, mit Deck und zwei Querbalken, und werfen einen kleinen Schatten aufs Wasser. So siehst du die Größe des Beckens.
- Die Kähne liegen nur im Wasser, nie neben einem Pfad oder einer Brücke und nie auf einem Baufeld. Sie bewegen sich nicht.

## v0.328.0 – 2026-12-13 · Küste: Das Hafenbecken hat Tiefe
- **Wasser ohne Stufen:** Das Meer auf Salzküste und Hafenfestung wird vom Ufer zur Mitte weich dunkler. Die Ecken der Tiefe sind rund. Die harten Rechteck-Stufen je Feld sind weg.
- **Glitzer statt Wellen-Tapete:** Statt rund 220 gleicher Wellenbögen liegen nur noch einzelne Lichtreflexe auf dem Wasser, am Ufer etwas mehr als im offenen Meer. Im Becken bewegt sich nichts mehr – die Unruhe gehört den Gegnern.
- **Die Kaimauer hat Höhe:** Vor dem Kai liegt ein schmaler Schatten auf dem Wasser, davor eine helle Wasserlinie. In den Ecken des Beckens laufen beide rund.
- Nur Optik: Spielregeln, Balance und Spielstände bleiben gleich.

## v0.327.4 – 2026-12-13 · Polarnacht: Die Pumpe sagt, wenn sie zu spät kommt
- **Keine Falle mehr am Osttor:** Ab der Bauphase nach Welle 23 taut eine neue Pumpe erst nach dem Finale. Wählst du sie, steht im Bau-Hinweis rot „⚠ Zu spät: Die Pumpe taut erst nach dem Finale.“ – du siehst es, bevor du 180 Gold für Pumpe, Raffinerie und Flammenwerfer ausgibst.
- Eine solche Pumpe zeigt im Fenster „Gefroren bis nach dem Finale“ statt „läuft nach Welle 25“.

## v0.327.3 – 2026-12-13 · Alter Vorposten mit verbundenem Netz lädt sicher (Codex #117)
- Alte Vorposten-Spielstände mit verbundenen Netzen werden zusätzlich auf laufende Lieferungen geprüft: Eine Kohlelieferung über fünf Depots kommt nach dem Laden an der Schmelze an. Im Spiel ändert sich nichts.

## v0.327.2 – 2026-12-13 · Alte Vorposten-Lager laden sicher (Codex #116)
- Alte Vorposten-Spielstände werden zusätzlich auf erhaltene Lager und laufende Lieferungen geprüft. Im Spiel ändert sich nichts.

## v0.327.1 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Was die Wellen-Vorschau in der Bauphase rät (Feuer-Schritt, langsamer Schritt, Gold-Plan) und der Bruch-Bericht nach einer Niederlage haben eine eigene Datei. Das Niederlage-Fenster nennt denselben Schritt wie vorher. Im Spiel ändert sich nichts.

## v0.327.0 – 2026-12-13 · Jetzt oder Finale: Jeder Ausbau rechnet mit der echten Welle
- **Die Ausbau-Karten rechnen mit den Gegnern der nächsten Welle.** Ein harter Bolzen auf einen Schwarm mit 6 Leben verschenkt den Rest, Panzer schlucken einen Teil jedes Treffers. Die Zahl bei „Wirkung“ zählt jetzt nur, was ein Treffer dort wirklich abzieht.
- **Über den Karten steht auf jeder Karte die Tabelle „Jetzt“ und „Finale“:** z. B. „Jetzt (W1): Präzision +25 % · Kadenz +67 %“ und „Finale (W22): Präzision +100 % · Kadenz +67 %“. Grün ist der bessere Weg je Zeile. So wählst du: schnell schießen gegen die Schwärme von heute oder hart treffen für die zähen Wellen am Ende. Auf Polarnacht und Nordlager bleibt die Zeile gegen den Dampfkoloss.
- Nur Anzeige: Türme, Gegner und Balance bleiben gleich.

## v0.326.4 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Der Moment „Die Welle ist gehalten“ hat eine eigene Datei: Licht durchs Netz, Münzen vom HQ in den Gold-Zähler, danach der Wellenbericht, neue Häuser und das Feuer-Schild über dem Flammenwerfer. Im Spiel ändert sich nichts.

## v0.326.3 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Das Ende einer Partie hat eine eigene Datei: Rekord und Sterne, das Endfenster und seine Knöpfe („Karte ansehen“, „Nochmal“, „Endlos“, „Weiter: …“, die Partie um den offenen Stern). Im Spiel ändert sich nichts.

## v0.326.2 – 2026-12-13 · Im alten Spielcode ausgebautes HQ lädt sicher (Codex #114)
- Ältere Endlos-Spielstände mit einem im alten Spielcode ausgebauten Hauptquartier (Stufe IV und V) werden auf sicheres Laden und Weiterspielen geprüft.

## v0.326.1 – 2026-12-13 · Alte Endlos-Spielstände mit ausgebautem HQ (Codex #113)
- Ältere Endlos-Spielstände mit ausgebautem Hauptquartier werden zusätzlich auf sicheres Laden und Weiterspielen geprüft.

## v0.326.0 – 2026-12-13 · Feuer am Osttor braucht einen Plan (Probe, Stufe 2)
- **Das Öl in der Polarnacht ist gefroren:** Eine neue Ölpumpe läuft erst 2 Wellen nach dem Bau. Wer das Finale mit Feuer halten will, baut Kette C am Osttor bis Welle 22. Wer erst vor Welle 25 reagiert, braucht die Meisterstufe – sie ist teurer, geht aber auch spät. So ist das Feuer kein Notknopf mehr, sondern eine Wahl: billig mit Plan oder teuer ohne Plan.
- Die Pumpe zeigt es: Ein Schneeflocken-Zeichen am Gebäude, im Fenster „Gefroren · läuft nach Welle 24“. Der Bau-Hinweis der Pumpe und die Lernkarte „Feuer fängt die Brut“ nennen die 2 Wellen. Ist es zu spät, sagt die Vorschau: „das Öl taut erst 2 Wellen nach dem Bau der Pumpe“.
- **Der Moment des Feuers:** Über dem Flammenwerfer zählt „🔥 7 Brut verbrannt“ mit jedem Schwarm hoch, den das Feuer fängt. Im Endfenster steht ganz oben „🔥 12 Brut verbrannt · bis zu 12 ♥ gerettet“ – nicht mehr „Flamme 2 %“ ganz unten.
- Gemessen: Feuer nach Welle 22 gebaut hält 7 ♥ (12 Brut verbrannt), nach Welle 23 gebaut verliert Welle 25 wie ohne Feuer. Meisterstufe und alle anderen Karten bleiben gleich.

## v0.325.1 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Der Bildaufbau einer Szene ist jetzt eine kurze Liste seiner Schichten: Boden, Netz, Gebäude, Bau-Hilfen, Gefecht und Warnungen stehen je für sich. Die Namen der Stege und das Sturm-Zeichen am Tor („36 ▶“) stehen in einer eigenen Datei. Im Spiel ändert sich nichts.

## v0.325.0 – 2026-12-13 · Säure zersetzt jetzt auch in der Hafenfestung
- **Die Regel aus der Salzküste gilt jetzt auf beiden Säure-Karten:** Ein geätzter Gegner hat 3 Panzerung weniger und nimmt 40 % mehr Schaden von jedem Turm – auch im Finale von Kapitel II. Stelle den Säurewerfer zwischen die zwei Pfade einer Front, dann trifft jeder Turm dahinter härter.
- Die Lernkarte „Neu: Säure am Hafenkanal“, die Forschungskarte von Kette E und der Bau-Hinweis des Säurewerfers nennen die +40 %. Am ersten geätzten Gegner steht „🧪 Geätzt: +40 % Schaden“.
- Gemessen: Die Säure-Linie, die nicht jeden Sturm abliest, hält jetzt 15 ♥ statt 13 ♥. Alle anderen Baupläne bleiben gleich – die Hafenfestung wird nicht leichter.

## v0.324.0 – 2026-12-13 · Das Netz bei Tag sichtbar (ART AA)
- **Jeder Weg ist bei Tag klar zu sehen** (Kapitel I und II): Der Pfad ist ein durchgehender, erdbrauner Trampelpfad statt einer fast unsichtbaren weißen Strichlinie. Der Karrenweg liegt als dunkler Damm im Gras, darauf das Kupfer. Das Gleis hat ein Schotterbett mit Rand und Schatten, Schwellen und zwei Messing-Schienen. So erkennst du auf einen Blick, welcher Weg am meisten trägt.
- **Keine grauen Schmutz-Bänder mehr** unter Karrenweg und Gleis: Das Messing liegt nie direkt auf dem Gras, immer auf einem dunklen Bett.
- Ein gekappter Weg (Saboteur) zeigt bei Tag eine Lücke im Bett: Hier ist der Weg weg. Der Funke beim Wachsen eines Wegs ist bei Tag orange.
- Die Kiepen der Träger haben bei Tag einen dunklen Rand – helle Güter wie Bolzen verschwinden nicht mehr auf dem hellen Boden.
- Bei Nacht und im Winter ändert sich nichts.

## v0.323.2 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die zwei längsten Teile des Bildaufbaus sind geteilt: der Wellen-Knopf und der Wechsel Welle ↔ Bauphase (Banner, Bilanz) stehen jetzt je für sich, ebenso das Zeichnen eines Gebäudes, seines Wegs und seines Rauchs. Die Meilenstein-Zeilen („Gold 685 → 1.085“) stehen in einer eigenen Datei. Im Spiel ändert sich nichts.

## v0.323.1 – 2026-12-13 · Rostfluss und Salzküste von außen geprüft (Codex #112)
- Keine sichtbare Änderung. Codex hat Rostfluss mit vier Bauplänen auf Leicht, Normal und Eisern ganz durchgespielt (Bot): Mit vier Depots kostet die Herausforderung etwa drei Leben, auf Leicht gewinnt auch das Westufer ohne Brücke. An der Salzküste bringt die Weiche dem Armbrust-Plan 4 Leben mehr.

## v0.323.0 – 2026-12-13 · Probe: Feuer am Osttor (Polarnacht)
- **Zweiter Weg durchs Finale:** In der Polarnacht ist Kette C (Brandöl) jetzt von Anfang an offen, und am Osttor liegt ein kleines Ölfeld, direkt an der Kurve vor dem Tor. Fällt der zweite Dampfkoloss in Welle 25 dort, laufen seine 12 Schwärme durch – bisher half nur die Meisterstufe auf der harten Linie. Jetzt hilft auch ein Flammenwerfer an der Kurve: Er trifft mit einem Stoß alle Schwärme in seinem Kegel.
- **Die Karte sagt es:** Nach Welle 19 kommt die Karte „Feuer fängt die Brut“ mit beiden Wegen. Die Prognose nennt bei „Dampfkoloss fällt zu spät“ jetzt auch den Flammenwerfer: „… Oder ein Flammenwerfer am Tor verbrennt die Brut.“ (auf jeder Karte, auf der Kette C offen ist).
- Gemessen (ohne Meisterstufe, Kette am Osttor ab Welle 21, ≈ 220 Gold): Niederlage in Welle 25 → Sieg mit 7 ♥. Die breite Linie gewinnt damit auch (7 ♥), die harte Linie bleibt bei 9 ♥.

## v0.322.1 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Alle Texte auf der Karte (Bau-Geist, Brand, „leer“, „+ Depot“, „Geätzt“, Lücken im Netz, Depot-Vorschläge) stehen jetzt in einer eigenen Datei. Die Zeichen-Datei der Karte hat damit unter 1.400 Zeilen. Im Spiel ändert sich nichts.

## v0.322.0 – 2026-12-13 · Jedes Schild auf der Karte spricht dieselbe Sprache
- **Der Bau-Geist sagt es lesbar:** Ziehst du einen Turm oder ein Gebäude über die Karte, steht sein Text („✓ Trifft Nord + Süd“, „⚠ Feld leer – 0 Holz“) jetzt im gleichen Schild wie alle anderen: dunkle Pille, grüner Rand für gut, oranger Rand für Vorsicht. Das Schild steht über dem Geist, nicht unter deinem Finger, und ist bei jedem Zoom gleich groß. Weit herausgezoomt wird es nie zu einem Punkt.
- **„Geätzt: +40 % Schaden“ steht neben dem Gegner, nicht auf ihm:** Das Schild am ersten geätzten Gegner (Salzküste) hat jetzt die gleiche Form, eine Linie zum Gegner und weicht Türmen und Karten aus.

## v0.321.1 – 2026-12-13 · Der Hang fällt sichtbar ab
- **Bergstriche als Keile:** Am Bergpass stehen unter der Kante jetzt breite Keile, die nach unten spitz werden – wie auf einer alten Landkarte. Du siehst ohne Text: Hier fällt der Hang ab, Träger sind dort langsamer.
- Die Linie an der Oberkante und die kleinen Lawinenzäune sind weg. Zusammen sahen sie aus wie ein Lineal mit Klammern.

## v0.321.0 – 2026-12-13 · Die Winterfront bei Tag – 14 von 15 Karten im Licht
- **Eisgang, Gletscher und Nordlager bei Tag:** Weißer Schnee, ein dunkler Pfad, Kiefern mit Schneekappe – wie am Frostsee. Damit liegt das ganze Spiel bei Tag. Nur die Polarnacht bleibt Nacht: Sie ist das Finale.
- **Nach dem Eisbruch ist der Fluss blau:** Am Eisgang wird das offene Wasser kein schwarzer Graben mehr. Du siehst einen blauen Fluss mit weißen Schollen.
- **Der Gletscher ist Eis:** Die Zunge ist hellblau statt dunkelblau, mit weißen Bögen, grauen Spalten am Rand und Geröll an den Seiten. Der Pfad liegt klar dunkel darauf.
- Wege über das Eis zeigt die Karte bei Tag mit einer blauen gestrichelten Linie und einem weißen Riss-Zeichen.

## v0.320.0 – 2026-12-13 · Die Küste bei Tag – ganz Kapitel II im Morgenlicht
- **Salzküste, Vorposten und Hafenfestung bei Tag:** Heller Fels, dunkler Schotter-Pfad, Kiefern – wie Bergpass und Ausgeschöpft. Damit liegen die Kapitel I und II ganz bei Tag.
- **Das Meer ist blau:** Flaches Wasser ist hell, offenes Meer etwas dunkler, aber nie mehr schwarz. Die Lagune der Salzküste zeigt ihre Tiefe in Stufen.
- **Strand mit Gischt:** Am Ufer liegt ein heller Sandstreifen, davor eine feine weiße Linie Gischt. Bei Tag steht die Gischt still – auf der Karte bewegen sich nur die Gegner.
- Die Kuppen an der Küste haben nur ihr weiches Licht, keine Höhenlinien. Höhenlinien gehören dem Gebirge.

## v0.319.0 – 2026-12-13 · Bergpass und Ausgeschöpft bei Tag
- **Kapitel II beginnt bei Tag:** Bergpass und Ausgeschöpft liegen jetzt im klaren Morgenlicht: heller Salbei-Fels, ein dunkler Schotter-Pfad, Kiefern-Wald. Das war das dunkelste Bild des Spiels – jetzt siehst du Kuppen, Hang und Türme sofort.
- **Hang mit Bergstrichen:** Am Bergpass stehen dunkle Bergstriche unter der Kante wie auf einer alten Karte. Du siehst ohne Text: Hier geht es bergab, Träger sind langsamer.
- **Kuppen mit Höhenlinien:** Bis zu drei Kuppen je Karte haben feine, geschlossene Höhenlinien.
- **Tagebau ohne Schwarz:** Die Stufen im Ausgeschöpft sind jeweils etwas kühler und tiefer, mit heller Sandkante und weichem Schatten. Der Pfad bleibt auf jeder Stufe klar zu sehen.
- Der See im Ausgeschöpft ist blau mit Kies-Ufer wie der Rostfluss.

## v0.318.0 – 2026-12-13 · Kapitel I liegt bei Tag
- **Alle fünf Karten von Kapitel I bei Tag:** Messingküste, Kupferschlucht, Rostfluss und Eisenkessel haben jetzt die helle Wiese wie das Kohlental. Pfad, Türme, Wald und Häuser lesen sich auf einen Blick.
- **Fluss und Hafen bei Tag:** Das Wasser ist blau, nicht mehr eine schwarze Schlucht. In der Mitte liegen feine weiße Strömungs-Striche, am Ufer ein schmaler Kies-Streifen.
- **Brücken am Rostfluss:** helle Holz-Planken mit Messing-Geländer und einem Schatten auf dem Wasser. Du siehst sofort, wo dein Netz den Fluss quert.
- Die Namen der Fronten (z. B. „Südfront“ im Eisenkessel) haben bei Tag einen dunklen Rand und bleiben auf der Wiese lesbar.

## v0.317.0 – 2026-12-13 · Schilder kommen sanft und weichen dem Finger
- **Erscheinen:** Ein Schild auf der Karte blendet in 0,18 s ein und wächst dabei leicht auf seine Größe. Es springt nicht mehr hart ins Bild.
- **Finger auf der Karte:** Schiebst oder zoomst du die Karte oder ziehst du einen Bau-Geist, werden die Rat-Schilder (🔥 Brand, + Depot) fast durchsichtig. Lässt du los, sind sie sofort wieder da. Die Schilder „leer“ bleiben voll sichtbar.
- In einer dichten Basis findet ein rundes Zeichen (⚠) jetzt weiter außen einen freien Platz und liegt nicht mehr halb auf einem Turm.

## v0.316.0 – 2026-12-13 · Schilder stehen neben dem Ding, nie darauf
- **Brand-Schild, „leer“-Schilder, „+ Depot“ und „Neu bewohnt“** haben jetzt eine Form: eine dunkle Pille mit hellem Text in 13 px und einem Rand in der Farbe der Bedeutung (Orange = Mangel oder Rat, Grün = gut). Vorn steht ein Zeichen: 🔥, ⚠, +, ⌂.
- **Neben dem Ding:** Das Schild steht außen am Turm, auf der Seite weg vom HQ, mit einer dünnen Linie zum Turm. Es liegt nie mehr über HQ, Türmen oder Werken und nie über einem anderen Schild. Ist die Seite besetzt, dreht es zur nächsten freien Seite.
- **Gleich groß bei jedem Zoom.** Bei weitem Zoom (unter 0,7) und ab dem vierten Schild wird ein Schild zum runden Zeichen (⚠, 🔥). Tippe auf das Zeichen: Der Text steht 3 s da. Die wichtigsten Schilder bleiben Text: zuerst „leer“, dann der Rat.
- Fix: Nach „Leere Türme zeigen“ lagen die Schilder „95 s leer“ nicht mehr übereinander und nicht mehr 8 px klein.

## v0.315.0 – 2026-12-13 · Das Brand-Schild nennt die leere Armbrust
- **Schild über dem Flammenwerfer:** Standen die Armbrüste (oder die Turmart, mit der das Schild vergleicht) in der Welle mindestens 20 % der Zeit ohne Munition, rät das Schild nicht mehr „lohnt 1,8× so viel wie Armbrust“. Es sagt jetzt den Grund: „🔥 7 zugleich · Armbrust war 40 % leer – erst Bolzen“. So vergleicht das Schild nie mehr gegen leere Türme.
- **Endfenster „Besiegt von“:** Balken und Prozent zeigen jetzt den Anteil am **Schaden**, nicht am letzten Treffer: „Armbrust 970 · 80 % Schaden, Flamme 135 · 20 % Schaden“. Die Zahl davor bleibt die Zahl der besiegten Gegner. Der Brand des Flammenwerfers zählt damit voll – Schild und Bilanz meinen dieselbe Sache.
- Alte Spielstände zeigen den Anteil der Treffer, bis die nächste Welle Schaden zählt.

## v0.314.5 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die ★-Frage der Wellen-Vorschau („Luft-Welle: ★ Flakwerk?“, mit ihrer Probe auf Kopien) und der ★-Text im Fenster eines Werks stehen jetzt in einer eigenen Datei. Im Spiel ändert sich nichts.

## v0.314.4 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die Gegner auf der Karte (Körper, Schild, Lebensbalken, Zeichen für betäubt, brennend und geätzt, der Ätz-Ring mit „−3“, das Schild „Geätzt: +40 % Schaden“, trudelnde Flieger mit Rauch) stehen jetzt in einer eigenen Datei. Die Zeichen-Datei der Karte ist damit unter 1.500 Zeilen. Im Spiel ändert sich nichts.

## v0.314.3 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die Ringe an leeren Türmen („14 s leer“) und das Feld „+ Depot“ nach einem Tipp auf die Nachschub-Zeile stehen jetzt in einer eigenen Datei. Im Spiel ändert sich nichts.

## v0.314.2 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die Nachschub-Zeile der Wellen-Vorschau (Prognose, Ursache, Rat, Bedarfsbalken) und das Bau-Geisterbild am Finger (Reichweite, neues Netz-Land, Lücke zum Netz) stehen jetzt in eigenen Dateien. Im Spiel ändert sich nichts.

## v0.314.1 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die geführte erste Partie (Tutorial-Schritte, Tutorial-Karte, Blick auf den ganzen Weg der Gegner in Schritt 1) und die Merkliste der gelesenen Tipps stehen jetzt in einer eigenen Datei. Die Prüf-Schnittstelle für die Test-Skripte auch. Im Spiel ändert sich nichts.

## v0.314.0 – 2026-12-13 · Das Brand-Schild ist ein Rat, kein Lob
- **Schild über dem Flammenwerfer:** Es kommt jetzt nur noch nach Wellen, in denen der Flammenwerfer für sein Gold mehr gebracht hat als die beste andere Turmart, und es sagt wie viel: „🔥 5 zugleich · lohnt 1,6× so viel wie Armbrust“. War die Armbrust besser, kommt kein Schild. So heißt das Schild: Hier lohnt ein zweiter Flammenwerfer.
- Auf Vorposten (getrennte Netze) kommt das Schild nur noch in 3 von 13 Wellen mit Brand: bei den großen Gruppen in Welle 14, 18 und 21.
- Steht kein anderer Turm zum Vergleich, zeigt das Schild wie bisher den Schaden.

## v0.313.0 – 2026-12-13 · Der Kettenplan sagt, ob der Turm danach noch drin ist
- **Kettenplan:** Wählst du einen Turm ohne fertige Kette, steht unter „Kette bauen ✓“ jetzt eine Zeile mit dem Gold danach: „Danach 290 Gold · genug für Dampfmörser (90 Gold)“. Reicht es nicht mehr für den Turm, ist die Zeile gelb: „Danach 40 Gold · für Dampfmörser fehlen 50 Gold“. So weißt du vor dem Tipp, ob du die Kette und den Turm in derselben Bauphase schaffst.
- **Balance geprüft:** Alle Karten mit Depot-Lager nachgemessen (so, wie du spielst). Kein Weg, der verlieren soll, wird mit dem Lager stark: Die schwachen Wege gewinnen höchstens knapp (1–3 ♥ gegen 12–20 ♥). Es ändert sich nichts an den Karten.

## v0.312.0 – 2026-12-13 · Das HQ zeigt sein Lager wie ein Depot
- **HQ-Fenster:** Das Lager des HQ sieht jetzt aus wie das Lager eines Depots. Ein Balken zeigt, wie voll die Munition ist, darunter steht je Munition ihr Bild und „19 / 200“. Darunter folgen die Rohstoffe (Holz, Erz, Kohle …) als kleine Zahlen. Ein Satz sagt, was das Lager tut: „Überschuss aller Werke. Depots und Türme holen hier nach.“
- Das Fenster zeigt nur die Güter der Ketten, die du hast. Leere Zeilen für fremde Ketten („Öl · Brandöl 0 · 0“) sind weg. Die Säure-Kette erscheint jetzt auch im HQ (vorher fehlte sie).
- **Auf der Karte:** Unter dem Schild „HQ I“ steht derselbe kleine Messing-Balken wie unter jedem Depot. So siehst du auf einen Blick, ob im HQ Munition liegt.

## v0.311.2 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die Ausbau-Momente auf der Karte (Ring, Funken und „Stufe II“ über einem Turm, die neue Stufe am Depot und am HQ, das Leuchten unter einem Meisterstück) zeichnet jetzt eine eigene Datei. Im Spiel ändert sich nichts.

## v0.311.1 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Die Wellen-Vorschau und die zwei Wahl-Fenster (Meilenstein, Eisgang-Karte nach dem Tauwetter) baut jetzt je eine eigene Datei. Im Spiel ändert sich nichts. Damit hat die Datei für die Oberfläche weniger als 1.500 Zeilen.

## v0.311.0 – 2026-12-13 · Du siehst, was der Flammenwerfer tut
- **Nach jeder Welle über dem Flammenwerfer:** Hat ein Flammenwerfer mindestens 3 Gegner zugleich in Brand gesetzt, steht nach der Welle ein Schild über ihm: „🔥 9 Gegner zugleich · 1.240 Schaden“. Es zeigt den Flammenwerfer mit dem größten Brand der Welle und bleibt etwa 9 Sekunden.
- **Im Turm-Fenster unter „Details“, für jeden Turm:** „Welle 20 · 2.091 Schaden“ (was dieser Turm in der letzten Welle getan hat) und „Je Gold · 6,1 Schaden · Armbrust 3,8“ (Schaden der letzten Welle je Gold, das in diese Turmart geflossen ist, neben der besten anderen Turmart). Beim Flammenwerfer mit dem größten Brand steht zusätzlich „Brand · 5 Gegner zugleich“.
- So erkennst du die Rolle jeder Waffe: Auf Vorposten liegt der Flammenwerfer bei kleinen Wellen unter der Armbrust und bei großen Gruppen weit darüber (Welle 21: 9,7 gegen 4,9 je Gold).

## v0.310.1 – 2026-12-13 · Aufräumen im Code (keine sichtbare Änderung)
- Was das Forschungsfenster zeigt (Knoten, Kosten, Sperren, FP je Minute), rechnet jetzt eine eigene Datei. Im Spiel ändert sich nichts.

## v0.310.0 – 2026-12-13 · Bergpass und Ausgeschöpft: Ein Gebirge statt eines Kegels
- **Das Massiv:** Der Gipfel in der Ecke hat jetzt zwei kleinere Nachbarn links und rechts. Sie stehen etwas höher, also weiter hinten. Aus einem einzelnen Kegel wird eine Bergkette. Das Massiv bleibt auf den Feldern des Gipfels: Kein Bauplatz geht verloren.
- **Der Hang ist ruhiger:** Die Bergstriche stehen nur noch in den oberen 2 Feldern unter der Hangkante, in versetzten Reihen. Darunter zeigt nur der Farbverlauf, dass es bergab geht. Vorher bedeckten gleich lange Striche den ganzen Hang und sahen aus wie Regen.
- Gilt bei Nacht und bei Tag. Die Regeln am Hang ändern sich nicht.

## v0.309.0 – 2026-12-12 · Der Flammenwerfer brennt heißer
- **Brand +50 %:** Ein Gegner im Feuer verliert jetzt 12 statt 8 Leben pro Sekunde. Der Flammenwerfer lohnt sich damit gegen Gruppen und Panzer: Er trifft alle Gegner im Kegel und setzt jeden in Brand.
- **Vorposten: Beide Wege tragen jetzt.** Hältst du die zwei Netze getrennt und baust Flammenwerfer mit dem Öl am HQ, endest du mit 14 Leben (vorher 7). Das verbundene Netz mit Granaten endet mit 16 Leben. Vorher war „getrennt“ nur die schwächere Wahl.
- Die übrigen Karten ändern sich nicht: Ihre Standard-Pläne bauen keine Flammenwerfer.

## v0.308.0 – 2026-12-12 · Polarnacht und Nordlager: Jetzt oder für den Boss
- **Zwei Zahlen, zwei Namen:** Über den Ausbau-Karten steht jetzt eine kleine Tabelle. Zeile 1 „Wirkung jetzt“ zeigt dieselbe Zahl wie die Karte darunter (z. B. „+65 %“). Zeile 2 zeigt die Wirkung gegen den Boss und nennt seine Welle: „Dampfkoloss (W25) +46 %“. Vorher sah man zwei Prozentzahlen für dieselbe Wahl und wusste nicht, welche gilt.
- **Die echte Wahl wird sichtbar:** In jeder Zeile ist die bessere Zahl grün. Beim Dampfmörser führt „Sprengkraft“ jetzt (+65 % gegen +40 %), „Taktik“ führt gegen den Boss (+66 % gegen +46 %). Du entscheidest: jetzt stärker oder bereit für Welle 25.
- Ist der Boss schon vorbei, steht in Zeile 2 nur sein Name.

## v0.307.0 – 2026-12-12 · Polarnacht und Nordlager: Eine Zeile vergleicht beide Ausbauten gegen den Boss
- **Die Wahl steht jetzt in einer Zeile:** Über den beiden Ausbau-Karten steht „Gegen Dampfkoloss, je Durchgang:“ und darunter je Karte eine Zahl, z. B. „Präzision +163 %“ und „Kadenz +67 %“. Die bessere Zahl ist grün. Vorher stand auf jeder Karte ein eigener grüner Absatz, und beide sahen gleich gut aus.
- Die Zahl zählt Schaden je Minute und die Zeit im Feuer zusammen (Schaden je Durchgang). Ein Unterschied unter 10 % zeigt keine grüne Zahl.
- Haftminen und Karten mit nur einem offenen Pfad zeigen weiter die Zeile auf der Karte.

## v0.306.2 – 2026-12-12 · Aufräumen im Code (keine sichtbare Änderung)
- Wie ein neues Gebäude aufsetzt und wie ein abgerissenes verschwindet, steuert jetzt eine eigene Datei. Im Spiel ändert sich nichts.

## v0.306.1 – 2026-12-12 · Nordlager: Die Finale-Zeile ist eine Zeile kürzer
- Steht dort „knapp“, ersetzt die Zeile „Ohne Bau: Wellen früh rufen hält · −9 ♥ · abwarten Niederlage“ jetzt die Zeile „wenn du nichts mehr baust“. So liest du vier statt fünf Zeilen.

## v0.306.0 – 2026-12-12 · Nordlager: Der Ausblick aufs Finale sagt „knapp“ und nennt den leeren Wald
- **Neues Urteil „knapp“:** Das Spiel rechnet das Finale jetzt zweimal: einmal mit abgewarteten Pausen, einmal mit früh gerufenen Wellen. Geht das eine gut und das andere nicht, steht dort „Finale (Welle 25): knapp“ und darunter z. B. „Wellen früh rufen: hält · −9 ♥ · abwarten: Niederlage“. Vorher stand dort „Niederlage“, obwohl du mit früh gerufenen Wellen gewinnen konntest.
- **Der Grund nennt jetzt den leeren Wald:** Geht das Holz aus, weil der Wald am Netz leer ist, steht dort „Armbrust leer – Feld mit Holz leer ab Welle 24, mehr Werke dort helfen nicht“. Vorher stand dort „mit voller Munition: hält“ – das hat dich zu einem Sägewerk verleitet, das nichts ändert.
- „Knapp“ klappt die Vorschau nicht von selbst auf. Nur ein sicher verlorenes Finale tut das.

## v0.305.2 – 2026-12-12 · Aufräumen im Code (keine sichtbare Änderung)
- Den Speicher für das Gelände-Bild und die Spielplatte verwaltet jetzt eine eigene Datei. Im Spiel ändert sich nichts.

## v0.305.1 – 2026-12-12 · Aufräumen im Code (keine sichtbare Änderung)
- Munitionsbalken der Türme, Lagerbalken der Werke und die Warnzeichen hungriger Türme zeichnet jetzt eine eigene Datei. Im Spiel ändert sich nichts.

## v0.305.0 – 2026-12-12 · Nordlager: Die Vorschau rechnet das Finale vor (Probe)
- **Ab Welle 20 zeigt die Wellen-Vorschau eine Zeile „Finale (Welle 25)“.** Das Spiel spielt dafür alle Wellen bis zum Ende im Voraus – so, als ob du nichts mehr baust und jede Pause abwartest. Die Vorschau der nächsten Welle sagt dir, ob du *diese* Welle hältst; die neue Zeile sagt dir, ob deine Linie auch das Finale hält, wenn die Lager über mehrere Wellen leer laufen.
- **Der Grund steht darunter:** „Armbrust leer – Bolzenwerkstatt bekommt zu wenig Holz · mit voller Munition: hält ohne Verlust“ heißt: Nicht die Türme sind zu schwach, der Nachschub geht aus. Sonst steht dort „Türme zu schwach“.
- **Was dein Gold heute kann:** Das Spiel probiert dein Gold als Ausbauten auf jedem der beiden Pfade aus und nennt den besseren, z. B. „Mit deinem Gold möglich: hält ohne Verlust · Ausbau: Sprengkraft ×2, Zünder ×2, Präzision“. Auf „Leicht“ führt ein Tipp zum ersten Turm des Plans. So siehst du, wofür das Gold auf dem Konto gut ist – und dass „Kadenz“ im Finale nur mehr Bolzen frisst.
- Verliert das Finale, öffnet sich die Vorschau einmal je Welle von selbst, auch wenn die nächste Welle „✓ hält“.
- Nur auf dem Nordlager (Probe). Auf allen anderen Karten ändert sich nichts.

## v0.304.1 – 2026-12-12 · Aufräumen im Code (keine sichtbare Änderung)
- Schatten, HQ-Schild und die Ringe des gewählten Gebäudes zeichnet jetzt eine eigene Datei. Im Spiel ändert sich nichts.

## v0.304.0 – 2026-12-12 · Salzküste: Du siehst, was die Säure für alle Türme tut
- **Die Regel steht jetzt dort, wo du dich entscheidest:** Auf der Forschungskarte „Kette E: Säure“ und im Bau-Hinweis des Säurewerfers steht: „Geätzte Gegner nehmen +40 % Schaden von allen Türmen – stelle die Säure vor deine Linie.“
- **Im Fenster des Säurewerfers steht die Zeile „Zersetzt“ jetzt oben** unter der Munition, nicht mehr unter „Details“. Sie zählt, wie viel Schaden deine Türme durch die Säure schon mehr gemacht haben.
- **Auf der Karte:** Geätzte Gegner haben einen grünen Rand am Lebensbalken. Der erste geätzte Gegner der Partie trägt 4 Sekunden lang das Schild „Geätzt: +40 % Schaden“.
- Nur auf der Salzküste (Probe „Säure zersetzt“). Auf allen anderen Karten ändert sich nichts.

## v0.303.1 – 2026-12-12 · Aufräumen im Code (keine sichtbare Änderung)
- Schüsse, Pfützen, Minen und Granaten zeichnet jetzt eine eigene Datei. Im Spiel ändert sich nichts.

## v0.303.0 – 2026-12-12 · Bei Tag stehen kleine Häuser auf der Karte
- **Auf Kohlental und Frostsee haben deine Gebäude jetzt ein Dach und eine Wand.** Bisher waren alle Gebäude gleich dunkle Kacheln mit einem Symbol. Jetzt siehst du die Rolle am Material: Werkhallen haben ein **Ziegeldach**, das Labor ein **Patina-Dach**, HQ und Vorposten ein **Schieferdach**. Unten an jedem Haus liegt ein dunkler Wandstreifen, oben und links eine helle Dachkante (auf Frostsee: Schnee).
- **Rohstoff-Plätze liegen flach:** Sie bekommen nur eine dunkle Unterkante.
- Das Messing-Feld, das Zahnrad und die Flagge des HQ bleiben, wie sie sind. Bei Nacht und auf allen anderen Karten ändert sich nichts.

## v0.302.0 – 2026-12-12 · Frostsee bei Tag: Die Flak-Sperre trägt Kreuze statt Gold
- **Wo deine Flak den Luftweg deckt, siehst du jetzt eine rote Linie mit dunklen Kreuzen** (alle 0,6 Felder) – wie eine Splitter-Sperre. Bisher lag dort bei Tag ein goldenes Band quer über dem HQ. Es sah aus wie eine Messing-Strecke deines Netzes.
- Beim Bau einer Flak pulsieren die Kreuze der Strecke, die sie neu deckt.
- Eine Flak ohne Schrapnell oder ohne Netz zeigt wie bisher rote kurze Striche. Bei Nacht bleibt das goldene Licht.

## v0.301.0 – 2026-12-12 · Probe: Säure zersetzt (Salzküste)
- **Probe auf der Salzküste – die Säure macht jeden Turm stärker:** Ein geätzter Gegner nimmt jetzt **40 % mehr Schaden von jedem Turm**, auch ohne Panzer. Bisher half die Säure nur gegen Panzerkäfer und Bosse. Jetzt lohnt sich der Säurewerfer vor jeder Armbrust-Linie: Stelle ihn vor deine Türme, dann trifft jeder Bolzen härter.
- **Die späten Wellen der Salzküste sind stärker** (Lebenspunkte ab Welle 15 bis ×0,85 statt ×0,7). Mit Säure und Nachbau hältst du ohne Verlust. Nur mit Armbrüsten fällt die Linie jetzt in Welle 23 (vorher hielt sie mit 8 ♥).
- **Du siehst, was die Säure bringt:** Das Turmfenster des Säurewerfers zeigt unter „Details“ die Zeile „Zersetzt: Geätzte nehmen +40 % Schaden · bisher +… für deine Türme“. Das Endfenster sagt „Säure zersetzte … Gegner (+40 %)“. Die Lernkarte „Neu: Salz und Säure“ erklärt es.
- Gemessen (Bots, Normal, Seeds 1–3): Säure mit Nachbau 20 ♥ (ohne die neue Regel verloren in Welle 23), ohne Nachbau verloren in Welle 24, nur Armbrüste verloren in Welle 23. Hafenfestung bleibt unverändert.

## v0.300.2 – 2026-12-12 · Nordlager: Stufe 3 entscheidet das Finale wirklich · Boss-Zeile ohne grüne Minus-Zahl
- **Nordlager:** Die Karte „Meisterstufe“ sagt: „Ohne Stufe 3 fällt die Linie in Welle 25.“ Das stimmte nicht – mit erforschter Meisterstufe, aber ohne Kauf hielt die Linie mit viel Gold. Jetzt sind die späten Wellen stärker (Lebenspunkte ab Welle 15 bis ×1,7 statt ×1,3). Mit Stufe 3 auf der harten Linie hältst du ohne Verlust, ohne Stufe 3 fällt die Linie in Welle 25. Die Karte rät jetzt auch: „Wähle die Linie, die hart trifft (Scharfschütze, Großkaliber).“
- **Keine Doppelschicht mehr im Nordlager:** Sie leert den Wald am Vorposten früher. Mit ihr ging das Finale verloren, auch mit Stufe 3 – eine Falle ohne Wahl.
- **Doppelschicht zeigt ihren Preis** (Karten mit endlichen Feldern): Im Forschungsbaum steht jetzt vor dem Tipp „Takt Werkstatt 2 → 1,6 s“ und „Holz-Feld leer in ~9 → ~7 Wellen“.
- **Boss-Zeile auf der Ausbau-Karte:** Bringt ein Ausbau mehr Reichweite oder bremst er den Boss, zeigt die Zeile jetzt den **Schaden je Durchgang** („≈ 631 → 1.049 Schaden je Durchgang (je Treffer 14 → 30) · 1,9× so lange im Feuer“). Bisher stand dort eine sinkende Zahl je Minute in Grün. Grün heißt jetzt immer: die Zahl steigt.

## v0.300.1 – 2026-12-12 · Ein Name für jede Sache: Trudeln
- **Die Kartenregel der Flieger heißt jetzt „Trudeln“** (Eisgang, Gletscher, Nordlager): Flieger weichen jedem zweiten Bolzen aus, nach einem Flak-Treffer trudeln sie 3 s. Bisher hieß die Regel „Sperrfeuer“ – so heißt aber auch die Stufe 3 des Mörsers. Im Nordlager gibt es beides. Lernkarte („Kette F und Trudeln“) und Turmfenster der Flak sagen jetzt „Trudeln“. Englisch: “Tumbling”.

## v0.300.0 – 2026-12-12 · Wintertag: Schneestangen zeigen, wo dein Netz endet
- **Probe Wintertag (Frostsee) nachgeschärft:** Bisher war dein Netz am HQ ein grauer, weicher Fleck auf hellerem Schnee. Jetzt ist es umgekehrt: Wo dein Netz reicht, liegt sauberer, heller Schnee. Draußen liegt ein kühler, bläulicher Schleier.
- **Schneestangen am Netz-Rand:** Kleine dunkle Stangen mit Messing-Kappe stehen am Rand deines Netzes, etwa alle 1,5 Felder. So siehst du ohne Netz-Ansicht, wo du bauen kannst. Ein neues Depot schiebt die Stangen mit seinem Licht nach außen. Auf dem Pfad der Gegner steht keine Stange.
- Nur bei Tag auf Frostsee (die Probe). Die Polarnacht bleibt Nacht mit ihrem Lampenlicht.

## v0.299.0 – 2026-12-12 · Meisterstufe im Nordlager
- **Im Nordlager gibt es jetzt die Meisterstufe** (wie im Finale Polarnacht): Erforsche sie im Labor, dann darf jeder Turm eine Ausbaulinie auf Stufe 3 bringen. Die Karte „Meisterstufe“ erklärt es nach Welle 10.
- **Die späten Wellen fragen wieder etwas:** Ab Welle 15 haben die Gegner mehr Lebenspunkte. Bisher lagen am Ende rund 2.500 Gold still. Jetzt kauft das Gold die Stufe 3 – ohne sie fällt die Linie in Welle 25, auch mit 2.000 Gold in der Kasse.
- Gemessen (Bots, Normal): Flak an der Gasse und Stufe 3 14 ♥ (35 Min., 168 Gold übrig), Eisern 4 ♥, Leicht 27 ♥. Ohne Stufe 3 verloren in Welle 25. Ohne Flak verloren in Welle 20, Flak am Eingang verloren in Welle 25.
- Polarnacht bleibt ohne Sperrfeuer: Dort trifft das Ausweichen nur die ersten Flieger (Welle 3 und 7), bevor eine Flak stehen kann.

## v0.298.0 – 2026-12-12 · Sperrfeuer am Gletscher
- **Am Gletscher weichen Flieger jetzt aus** (wie im Eisgang und im Nordlager): Jeder zweite Bolzen fliegt an einem Flieger vorbei. Nach einem Flak-Treffer trudelt er 3 s, dann trifft jeder Bolzen. Die Karte „Kette F und Sperrfeuer“ erklärt es nach Welle 2.
- **Zwei Flak im Vorfeld vor Welle 12:** Dann kommen 12 Flieger über das Vorfeld unter dem Gletscher. Mit Flak kostet die Welle kein ♥. Ohne Flak fällt die Linie jetzt in Welle 16 (vorher erst in Welle 20). Eine Flak an der Weststraße hilft nicht – die Flieger fliegen dort nicht vorbei.
- Gemessen (Bots, Normal): über das Eis 12 ♥ (40 Min.), am Rand 9 ♥, Leicht 30 ♥. Ohne Flak und mit Flak an der Weststraße verloren in Welle 16.

## v0.297.0 – 2026-12-12 · Sperrfeuer im Nordlager
- **Im Nordlager weichen Flieger jetzt aus** (wie schon im Eisgang): Jeder zweite Bolzen fliegt an einem Flieger vorbei. Nach einem Flak-Treffer trudelt er 3 s, dann trifft jeder Bolzen. Die Karte „Kette F und Sperrfeuer“ erklärt es nach Welle 2, vor den ersten Fliegern.
- **Die Flak an der Gasse beim Vorposten entscheidet:** Baue sie vor Welle 12 neben deine Armbrüste. Ohne Flak fällt die Linie jetzt (vorher hielt sie mit 10 ♥). Die Flak am Eingang hilft kaum (3 ♥ statt 20 ♥) – die Flieger biegen vorher ab.
- Gemessen (Bots, Normal): Flak früh an der Gasse 14 ♥ (35 Min.), Leicht 27 ♥. Ohne Flak verloren in Welle 23. Flak am Eingang 3 ♥.

## v0.296.0 – 2026-12-12 · HQ mit Weiche auf 5 Karten
- **Das HQ hat jetzt auf 5 Karten einen Ausbaupfad mit Wahl:** Kupferschlucht, Rostfluss, Eisenkessel, Gletscher und Nordlager. Beim ersten HQ-Ausbau wählst du **⇄ Leitstelle** (größeres, schnelleres Netz, jedes Depot reicht weiter) oder **✦ Zeughaus** (das Netz bleibt klein, alle Türme außer der Armbrust treffen härter). Je Weg 3 Stufen: 80, 140 und 320 Gold.
- **Mehr Ausbau auf diesen Karten:** Dort endete das HQ bisher auf Stufe II. Jetzt gibt es 3 Stufen nach der Wahl. Die erste braucht keine Forschung, die zwei weiteren brauchen „Depot II“. Die letzte Stufe (320 Gold) lohnt sich für Gold, das spät übrig bleibt.
- Gemessen (Bots, Normal, alt → Leitstelle / Zeughaus): Gletscher über das Eis 11 → 13 / 13 ♥, Kupferschlucht 18 / 18 ♥, Eisenkessel 16 / 16 ♥, Nordlager 20 / 20 ♥. Die Lektionen der Karten bleiben: Nur Armbrüste (Kupferschlucht), nur der Norden (Eisenkessel) und die lange Kette (Nordlager) verlieren weiter, auch mit dem Zeughaus.
- Die anderen Karten bleiben ohne HQ-Wahl, weil dort sonst eine Lektion kippt (Gründe im BACKLOG). Kohlental und Messingküste bleiben als Einstieg einfach.
- Läuft bei dir schon eine Partie auf einer dieser Karten und ist dein HQ schon ausgebaut, bleibt es bei den alten Stufen. Ein neues Spiel bietet die Wahl.

## v0.295.1 – 2026-12-12 · Tutorial: richtige Meldung außerhalb des Netzes
- Tippst du im Tutorial auf ein Feld außerhalb des Netzes, heißt es jetzt „Wähle ein Feld im hellen Bereich“. Vorher stand dort „Baue zuerst ein Depot“, obwohl die Bauleiste in diesem Schritt kein Depot anbietet. Im Depot-Schritt bleibt der Depot-Hinweis.

## v0.295.0 – 2026-12-12 · Die Leitstelle hat ihren Moment (Rostfluss)
- **Die Leitstelle macht jedes Depot größer:** Wählst du am HQ die Leitstelle, reicht jedes Depot 1 Feld weiter (auf der höchsten Stufe 2 Felder). Die Ausbau-Karte zeigt es als „Jedes Depot 0 → 1 Felder“.
- **Die HQ-Wahl kommt früh:** Die erste Stufe (Leitstelle oder Zeughaus, je 80 Gold) braucht keine Forschung mehr. Die Stufen danach brauchen weiter „Depot II“.
- **Eine echte Wahl:** Früh lohnt die Leitstelle – mit ihr reicht ein Depot am anderen Ufer bei (23,14) für Erz, Kohle und die Mörser im Südosten. So holst du den dritten Stern mit 4 Depots. Spät, wenn die schweren Türme stehen, lohnt das Zeughaus.
- Gemessen (Bots, Normal): Leitstelle früh, 4 Depots: gewonnen, 19 ♥, Stern ✓. Brücke mit 5 Depots und Zeughaus: 17 ♥, kein Stern. Fertiges Netz ab Welle 11 ohne weiteren Bau: Zeughaus 16 ♥, Leitstelle 3 ♥.

## v0.294.1 – 2026-12-12 · Spielstände noch sicherer (Codex #110)
- Unter der Haube: Spielstände aller 47 Versionen laden jetzt geprüft – auch mitten in einer Welle mit Gegnern und Lieferungen unterwegs. Nach dem Laden läuft die Partie genau so weiter wie ohne Pause. Im Spiel ändert sich nichts.

## v0.294.0 – 2026-12-12 · Probe „Wintertag“ auf dem Frostsee
- **Der Frostsee liegt jetzt im Tageslicht.** Heller Schnee, eine tiefe Wintersonne mit langen, bläulichen Schatten, Kiefern mit weißen Schneekappen, helles Eis mit dunklem Rand. Pfad, Gebäude, Türme und Gegner stehen dunkel auf dem Schnee und sind sofort zu erkennen.
- **Spur im Schnee:** Deine Wege hinterlassen eine Spur, die mit dem Verkehr wächst – erst Fußspuren, dann eine Furche, zuletzt ein geräumtes Gleisbett mit Schneewällen. So siehst du ohne Text, wo viel fährt.
- Außerhalb deines Netzes liegt ein heller, kühler Dunst; wo dein Netz reicht, ist der Schnee klar.
- Die Polarnacht (Finale) bleibt Nacht. Das ist eine Probe: Zusammen mit dem Kohlental bei Tag entscheidet Mauritz, ob das Spiel bei Tag oder bei Nacht aussieht.

## v0.293.19 – 2026-12-12 · Kapitel III bei Nacht: kühl statt schwarz
- **Die Winternacht ist blau, nicht schwarz.** Außerhalb deines Netzes liegt jetzt ein kühles Blau über dem Schnee statt fast Schwarz. Man sieht den Schnee, die Wälder und die Wege auch am Rand der Karte.
- **Schneewehen im Mondlicht:** kurze, helle Bögen auf dem Schnee. **Die Kiefern tragen hellere Schneekappen.**
- Dein Netz erkennst du weiter an der warmen Farbe des Lampenlichts.

## v0.293.18 – 2026-12-12 · Aufgeräumt: Alarm am Tor in eigener Datei
- **Im Spiel ändert sich nichts.** Der Alarm-Pfeil („Gegner am Tor“, „Front bricht“, „−2 ♥“) rechnet jetzt in derselben Datei wie die Rand-Schilder. Die Hauptdatei des Spiels ist damit 2.229 Zeilen lang (vorher 2.299).

## v0.293.17 – 2026-12-12 · Aufgeräumt: Front-Warnung, Abdeckung und Rand-Schilder in eigener Datei
- **Im Spiel ändert sich nichts.** Die Warnung „Front bricht“, die roten Striche ohne Turm-Abdeckung in der Bauphase und die Schilder am Bildschirmrand (Tore, Eingänge, Zeiger zum Boss) rechnet jetzt eine eigene Datei. Die Hauptdatei des Spiels ist damit 2.299 Zeilen lang (vorher 2.385).

## v0.293.16 – 2026-12-10 · Aufgeräumt: Boss-Karte, Boss-Leiste und Stern-Meldung in eigener Datei
- **Im Spiel ändert sich nichts.** Die Boss-Karte (Ankündigung und Auftritt), die Boss-Leiste oben, die Schicht-Marke im Endlos-Modus und die Meldung „Leben-Stern in Gefahr / verloren“ stehen jetzt in einer eigenen Datei. Die Hauptdatei des Spiels ist damit 2.385 Zeilen lang (vorher 2.441).

## v0.293.15 – 2026-12-10 · Balance: Das Arsenal lohnt sich beim frühen Rufen
- **Depot-Weiche, Arsenal:** Das Arsenal schlägt jetzt 8 statt 5 Güter je Sekunde um (Stufe III: 10 statt 6). Vorher verhungerte ein Turm-Haufen in der Welle am kleinen Durchsatz. Jetzt hat jeder Weg seinen Moment: **Wer früh ruft, braucht das Arsenal** (Eisgang mit frühem Rufen: Arsenal 11 ♥, Umschlag verliert in Welle 23; Bergpass 6 → 20 ♥; Hafenfestung 7 → 20 ♥). Ohne frühes Rufen und für ein weites Netz bleibt der Umschlag die Wahl (Bergpass 18 ♥ gegen 11 ♥).
- **Werk mit Weiche (Ausgeschöpft):** Läuft eine Werkstatt voll und kommt ihr Holz aus Wäldern, die versiegen, zeigt Tempo die Zeile „Hier“ jetzt rot: „gleich viel Bolzen aus dem Feld, nur früher – es versiegt“. Vorher stand dort grün „+45 Bolzen/min“ – wer dem folgte, hatte am Ende 6 statt 17 ♥.

## v0.293.14 – 2026-12-10 · Fix: Absturz in der Bauphase behoben
- **Fehler behoben:** Seit v0.293.12 zeigte das Spiel in der Bauphase „Etwas ist schiefgelaufen“, sobald die Wellen-Vorschau die Nachschub-Zeile zeigte. Zwei Bausteine der Anzeige fehlten nach dem Aufräumen. Jetzt läuft die Bauphase wieder; ein Test prüft das für alle verschobenen Bausteine.
- **Aufgeräumt (im Spiel ändert sich nichts):** Der Wellenbericht (Zahlen, Balken „Gold je Welle“, Haus-Zeile) und die Schilder am Bildschirmrand (Tore, Eingänge, Zeiger zum Boss) stehen in eigenen Dateien. Die Datei der Oberfläche ist damit 1.593 Zeilen lang (vorher 1.730).

## v0.293.13 – 2026-12-10 · Aufgeräumt: Die Anleitung der ersten Partie in eigener Datei
- **Im Spiel ändert sich nichts.** Die Anleitungs-Karte der ersten Partie mit dem Messing-Rahmen, den Signal-Lampen und dem Rahmen um das Tor steht jetzt in einer eigenen Datei. Die Datei der Oberfläche ist damit 156 Zeilen kürzer (1.886 → 1.730).

## v0.293.12 – 2026-12-10 · Aufgeräumt: Die Bausteine der Anzeigen in eigener Datei
- **Im Spiel ändert sich nichts.** Die kleinen Bausteine der Anzeigen (Symbole, Zahlenformat, Ausbau-Karten mit Vorher → Nachher, Kettenzeilen, Bedarfsbalken, Tempo-Knöpfe, Text für ungenutztes Gold) stehen jetzt in einer eigenen Datei. Die Datei der Oberfläche ist damit 485 Zeilen kürzer (2.371 → 1.886).

## v0.293.11 – 2026-12-10 · Aufgeräumt: Das Ziel der Partie in eigener Datei
- **Im Spiel ändert sich nichts.** Die Wellen-Leiste mit den Boss-Marken, die Sterne oben und die Ziel-Karte („Ziel: 22 Wellen überstehen · Boss in Welle 15: Dampfkoloss …“) stehen jetzt in einer eigenen Datei. Die Hauptdatei ist damit 61 Zeilen kürzer (2.502 → 2.441).

## v0.293.10 – 2026-12-10 · Aufgeräumt: Warnungen vor Saboteuren, Eisgang und Tross in eigener Datei
- **Im Spiel ändert sich nichts.** Die Warn-Zeilen auf der Karte („Saboteure in Welle 7“, „Funkloch in Welle 9: 2 Wege“, „Eisgang nach Welle 8: 1 Weg“, „Tross in Welle 4“) und die Ringe um das bedrohte Depot oder die bedrohte Verbindung stehen jetzt in einer eigenen Datei. Die Hauptdatei ist damit 126 Zeilen kürzer (2.628 → 2.502).

## v0.293.9 – 2026-12-10 · Aufgeräumt: Die Kamera hat eine eigene Datei
- **Im Spiel ändert sich nichts.** Startansicht, freie Fläche neben der Anzeige und die Kamerafahrten stehen jetzt in einer eigenen Datei. Die Hauptdatei ist damit 220 Zeilen kürzer (2.845 → 2.628). Geprüft: Auf allen 15 Karten zeigt die Startansicht dasselbe Bild wie vorher, kein Weg liegt unter der Anzeige.

## v0.293.8 – 2026-12-10 · Boss-Zeile rechnet Schaden je Minute
- **Behoben:** Die Zeile „Gegen Dampfkoloss“ auf den Ausbau-Karten nannte Kadenz und Rauch „bleibt gleich“. Sie zählte nur den Schaden je Treffer. Jetzt zählt sie, was gegen den Boss wirklich zählt: **Schaden je Minute** und **wie lange er im Feuer bleibt**. Beispiele (Polarnacht): Doppelmagazin „327 → 545 Schaden/min“, Rauch „780 Schaden/min · 1,7× so lange im Feuer“, Scharfschütze „2.602 → 2.308 Schaden/min (je Treffer 14 → 30) · 1,9× so lange im Feuer“.
- Grün heißt: Über die ganze Zeit im Feuer trifft der Turm den Boss stärker. „Bleibt gleich“ steht nur noch, wenn sich nichts ändert (z. B. Bolzenhagel: drei Ziele, aber ein Boss). Bei Haftminen steht „dazu Minen auf dem Pfad“. Auch auf Englisch.

## v0.293.7 – 2026-12-10 · Aufgeräumt: Menü, Einstellungen und Anleitung in eigener Datei
- **Im Spiel ändert sich nichts.** Das Menü (☰), die Einstellungen und die Anleitung „So spielst du“ stehen jetzt in einer eigenen Datei. Die Datei der Oberfläche ist damit noch 90 Zeilen kürzer (2.458 → 2.371). So bleibt das Spiel leichter zu pflegen.

## v0.293.6 – 2026-12-10 · Aufgeräumt: Das Gebäude-Fenster hat eine eigene Datei
- **Im Spiel ändert sich nichts.** Das Fenster eines Gebäudes (Kopf, Munition, Details, Ausbau-Karten, Depot- und Werk-Teile) steht jetzt in einer eigenen Datei. Die Datei der Oberfläche ist damit 400 Zeilen kürzer (2.857 → 2.458). So bleibt das Spiel leichter zu pflegen.

## v0.293.5 – 2026-12-09 · Aufgeräumt: Die Vorschau rechnet in eigener Datei
- **Im Spiel ändert sich nichts.** Die Prognose der nächsten Welle, die Probe des Bau-Rats, der Vergleich „Nachschub oder Feuerkraft“ und der Gold-Plan stehen jetzt in einer eigenen Datei. Die Hauptdatei ist damit 230 Zeilen kürzer (3.076 → 2.845). So bleibt das Spiel leichter zu pflegen.

## v0.293.4 – 2026-12-09 · Englisch: Das Ziel nach „Nochmal für den Stern“
- **Behoben:** Nach einem Sieg mit offenem Stern startet „Nochmal“ die Karte mit dem Ziel als Meldung. Auf Englisch stand dort noch „Sieg mit mindestens 9 Leben“. Jetzt: „Goal of this match: ★ Win with at least 9 lives“.

## v0.293.3 – 2026-12-09 · Ausgeschöpft: Kein Sägewerk mehr auf leerem Wald
- **Leere Felder sind gesperrt:** Auf einem ausgeschöpften Feld kannst du kein Rohstoffgebäude mehr bauen. Der Geist ist rot und sagt „Feld leer – 0 Holz“. So steckst du kein Gold mehr in tote Sägewerke.
- **Der Hinweis passt zur Karte:** Bei „Bolzen zu wenig“ schlägt der Bau-Hinweis nie mehr Sägewerke vor, als die Herausforderung erlaubt („höchstens 4“) oder als Wälder mit Vorrat Platz haben. Hilft kein Bau, nennt er, was noch hilft: „◆ Sparwerk an 2 Werkstätten · 140 Gold“, solange Holz ankommt, sonst „Depot zum nächsten Feld: Wald“.

## v0.293.2 – 2026-12-09 · Aufgeräumt: Die Einstellungen liegen in kleineren Dateien
- **Im Spiel ändert sich nichts.** Die Karten von Kapitel I, die Gebäude und die Animationswerte stehen jetzt in eigenen Dateien. Die große Einstellungsdatei ist damit um 40 % kürzer (1.883 → 1.087 Zeilen). So bleibt das Spiel leichter zu pflegen.

## v0.293.1 – 2026-12-09 · Polarnacht: Jede Ausbau-Karte rechnet gegen den Dampfkoloss
- **Probe „Meisterstufe im Finale“:** Auf der Polarnacht zeigt jetzt jede Ausbau-Karte eines Turms, was sie gegen den gepanzerten Dampfkoloss bringt – nicht erst die teure Stufe 3. Beispiel Armbrust: „Durchschlag“ (60 Gold) hebt den Treffer von 5,5 auf 14. Das ist der größte Schritt, und du siehst ihn jetzt schon ab Welle 1. „Kadenz“ sagt grau: „bleibt gleich“.

## v0.293.0 – 2026-12-09 · Das Gebirge hat Relief (ART U)
- **Berge statt Kringel:** In Kapitel II liegen keine 40 kleinen Höhenringe mehr über der Karte. Jede Gebirgskarte hat jetzt 2–3 große Kuppen, jede Küstenkarte 1–2 sanfte Hügel – mit geschlossenen Ringen und Licht von oben links. Die Kuppen liegen nie auf dem Weg, am Wasser oder am Hang. Im Tagebau (Ausgeschöpft) bleiben die Stufen das Relief.
- **Der Hang am Bergpass fällt sichtbar ab:** Statt Zäunen und Pfeilen zeigen kurze Bergstriche, wohin es bergab geht. Oben an der Hochebene sind sie hell und lang, unten im Tal kurz und blass. Eine helle Linie zeigt die Oberkante, drei Lawinenzäune stehen direkt darunter.
- **Die Hang-Lektion:** Wenn der Hang erklärt wird, läuft ein Lichtband die Bergstriche hinunter.
- **Kapitel II ist nachts klarer, nicht schwarz:** Der Boden außerhalb deines Netzes ist etwas heller. Das Netzlicht hebt sich weiter ab.

## v0.292.0 – 2026-12-09 · Flieger sind Segler (ART V)
- **Die Flieger sehen nicht mehr aus wie dein Netz.** Bisher waren sie Messing-Rauten – fast die Farbe deiner Verbindungen und Güter-Kisten. Jetzt ist jeder Flieger ein heller Segler aus Segeltuch mit einer roten Vorderkante und einem dunklen Rumpf. Messing gehört nur noch dir.
- **Getroffene Flieger erkennst du sofort:** Trifft die Flak einen Flieger (Probe „Sperrfeuer“, Eisgang), wird sein Tuch grau und die rote Kante blinkt. Das ist der Moment, in dem jeder Bolzen trifft.
- **Der Luftweg ist rot:** Die Strichlinie und die Rauten auf dem Weg der Flieger sind jetzt signalrot statt Messing – es ist der Weg der Gegner.

## v0.291.0 – 2026-12-09 · Probe „Werk mit Weiche“ im Tagebau (Ausgeschöpft)
- **Neu, nur auf Ausgeschöpft (Probe):** Werkstätten und Hütten haben zwei Ausbauwege. Beim ersten Ausbau wählst du einen Weg für dieses Werk, er gilt bis zum Abriss.
  - **» Tempo:** Das Werk arbeitet 1,5-mal (Stufe III: 2-mal) so schnell. Es braucht dann auch mehr Holz oder Erz.
  - **◆ Sparwerk:** Jeder 3. Durchlauf (Stufe III: jeder 2.) braucht keinen Rohstoff. Das Werk bleibt gleich schnell, aber aus demselben Holz werden mehr Bolzen.
  - Je Stufe 70 und 160 Gold.
- **Die Karte rechnet für dich:** Tippe auf ein Werk. Beide Wege stehen nebeneinander mit Vorher → Nachher, z. B. „Bolzen 90 → 135 /min · Holz 30 → 45 /min“. Die Zeile „Hier“ sagt, was der Weg an diesem Werk bringt: „Hier: +18 Bolzen/min aus demselben Holz“ oder „Hier: kaum mehr – das Werk wartet auf Holz“.
- **Du siehst den Weg am Werk:** Tempo macht die Halle breiter (mehr Dachzähne), Sparwerk macht den Schornstein höher (mit Kupferring je Stufe).
- **Die Wahl:** Wartet ein Werk auf Rohstoff, hilft Sparwerk. Läuft es voll und der Rohstoff reicht, hilft Tempo. Im Tagebau versiegen die Felder: Mit Tempo sind sie schneller leer.
- **Die späten Wellen auf Ausgeschöpft sind härter.** Wer nur weiterwandert, verliert dort viele Leben. Mit Sparwerk an den Werkstätten hält das Netz bis zum Ende.
- Eine Lernkarte nach Welle 6 erklärt die zwei Wege.

## v0.290.0 – 2026-12-09 · Probe „Sperrfeuer“ am Eisgang: Flak und Armbrust gehören zusammen
- **Neu, nur am Eisgang (Probe):** Flieger weichen Bolzen aus. Jeder zweite Bolzen fliegt an ihnen vorbei und kostet trotzdem Munition. Trifft die Flak einen Flieger, trudelt er 3 Sekunden lang. Dann trifft jeder Bolzen.
- **Du siehst es:** Ein ausgewichener Bolzen fliegt am Flieger vorbei. Ein trudelnder Flieger kippt hin und her und zieht Rauch hinter sich her.
- **Das Turm-Fenster sagt es (unter „Details“):** Die Armbrust zeigt „Flieger: weichen aus“. Die Flak zählt mit, wie viele Bolzen dank ihr trafen („Sperrfeuer: 120 Bolzen trafen trudelnde Flieger“).
- **Die Wahl:** Stell die Armbrüste dorthin, wo die Flak die Schwärme trifft. Armbrüste weit weg von der Flak verschießen gegen Flieger die Hälfte ihrer Bolzen.
- Die späten Wellen am Eisgang sind etwas zäher (die Flieger halten mehr aus), denn Flak und Armbrust zusammen sind stark.

## v0.289.0 – 2026-12-09 · Die Meisterstufe rechnet gegen den Boss
- **Polarnacht, Meisterstufe:** Die Karte für Stufe 3 sagt jetzt, was sie gegen den Dampfkoloss bringt. Beim Scharfschützen steht z. B. „Gegen Dampfkoloss (Panzerung 4): je Treffer 14 → 30“ in Grün. Beim Bolzenhagel steht „je Treffer 5,5 – bleibt gleich“, denn mehr Ziele helfen nicht gegen Panzerung. So entscheidet die Zahl im Turm-Fenster, nicht der Tipp aus der Karte nach Welle 10.

## v0.288.0 – 2026-12-09 · Depot mit Weiche auch am Frostsee und in der Hafenfestung
- **Zwölf von fünfzehn Karten haben jetzt die Depot-Weiche:** Auch am Frostsee und in der Hafenfestung wählst du beim ersten Depot-Ausbau ⇄ Umschlag (weiter und schneller) oder ▦ Arsenal (großes Lager für die Türme hier).
- **Drei Karten bleiben bei den alten Stufen, mit Absicht:** In der Salzküste würde Umschlag allein die Armbrüste so gut versorgen, dass die Säure nicht mehr nötig ist. Im Nordlager versiegen die Wälder. Umschlag holt das Holz schneller heraus, und im Finale fehlen dann die Bolzen. In der Polarnacht läuft gerade die Probe „Meisterstufe im Finale“. Eine zweite Neuerung würde ihr Ergebnis verfälschen.

## v0.287.0 – 2026-12-09 · Die Arsenal-Karte zeigt vor dem Kauf, was sich füllt
- **Ehrliche Wahl am Depot:** Bevor du ⇄ Umschlag oder ▦ Arsenal wählst, rechnet das Spiel eine Bauphase mit deinem Netz durch. Die Arsenal-Karte sagt dann z. B. „In einer Bauphase: Bolzen 48/48 ✓ · Spulen 16/48“. So siehst du vorher, ob deine Ketten genug Überschuss für ein großes Lager haben – oder ob Umschlag mit neuem Land hier besser ist.
- Die Rechnung läuft in der Bauphase. Kurz steht dort „Füllung wird gemessen …“. Hat das Depot noch keinen Turm, steht dort „Noch kein Turm an diesem Depot“.

## v0.286.1 – 2026-12-09 · Das Arsenal sagt, was voll wird – und was nicht
- **Der Rufknopf zählt je Munition:** statt „Arsenal 73/128“ steht dort jetzt „Arsenal: Bolzen ✓ · Spulen 9/64“. Du siehst sofort, ob sich das Warten noch lohnt.
- **Das Depot-Fenster sagt, warum ein Lager nicht voll wird:** Nach ein paar Sekunden Bauphase misst es, wie schnell sich jedes Lager füllt. Reicht das nicht bis zur Welle, steht dort z. B. „Spulen: nur +7 in dieser Bauphase. Das Lager wird nicht voll. Mehr Überschuss: +1 Kupfermine +1 Zeche +1 Wickelei“. Ein volles Lager zeigt „48 / 48 ✓“.
- **Korrektur zu v0.282.0:** Dort stand, das Arsenal werde in einer normalen Bauphase voll. Das stimmt nur, wenn deine Kette genug Überschuss hat. Auf der Kupferschlucht machen drei Wickeleien rund 22 Spulen in 30 Sekunden, und die Türme und das Labor nehmen auch davon.

## v0.286.0 – 2026-12-09 · Depot mit Weiche auch an der Messingküste
- **An der Messingküste wählt jedes Depot jetzt seinen Weg:** ⇄ Umschlag oder ▦ Arsenal. In der Kampagne ist dort bei Stufe II Schluss, im freien Spiel geht es bis Stufe III.
- **Tipp für die Kreuzung:** Die Flammenwerfer am Hals der Mole verbrauchen viel. Ein Arsenal-Depot neben ihnen füllt sich in der Bauphase und trägt sie durch lange Wellen.

## v0.285.0 – 2026-12-09 · Depot mit Weiche auch am Bergpass
- **Am Bergpass wählt jedes Depot jetzt seinen Weg:** ⇄ Umschlag (größeres Netz, mehr Durchsatz) oder ▦ Arsenal (großes Lager für die Türme dort).
- **Am Bergpass ist bei Stufe II Schluss:** Mit Stufe III reichte ein Netz unten am Fuß des Hangs bis zu den oberen Kehren. Dann musste niemand mehr über den Hang bauen – und genau das ist die Aufgabe dieser Karte. Das Depot-Fenster sagt „Höchste Stufe auf dieser Karte“.

## v0.284.0 – 2026-12-09 · Panzer spricht: Abprall oder Durchschlag
- **Du siehst, ob ein Treffer den Panzer durchschlägt:** Prallt ein Bolzen am Panzerkäfer oder am Dampfkoloss ab, fliegt ein grauer Querschläger zur Seite, ein kleiner Ring blitzt auf, und der Gegner leuchtet nicht auf – fast nichts kam durch. Schlägt ein harter Treffer durch, fliegen orange Funken hinten aus dem Gegner, und eine Panzerplatte fällt auf den Weg. Dazwischen (Kratzer) bleiben die goldenen Funken wie bisher.
- **Säure öffnet den Panzer – sichtbar:** Kippt die Säure einen Abprall in einen echten Treffer, steigen am Treffpunkt zwei grüne Blasen auf.
- **Der Turm sagt es selbst:** Prallen die meisten Treffer eines Turms ab, trägt er rechts oben ein graues Abprall-Zeichen (nur in der Welle). Tippst du ihn an, steht im Fenster „Bolzen prallen ab“. Dann hilft „Durchschlag“, ein schwerer Turm oder Säure.
- Weit herausgezoomt zeigt die Karte nur die Ringe und das Zeichen am Turm, damit das Bild ruhig bleibt.

## v0.283.0 – 2026-12-09 · Depot mit Weiche auf 8 Karten
- **Jedes Depot wählt seinen Weg – jetzt auf 8 Karten:** Kohlental, Kupferschlucht, Rostfluss, Eisenkessel, Ausgeschöpft, Vorposten, Eisgang und Gletscher. Beim ersten Ausbau wählst du: **⇄ Umschlag** (größeres Netz, mehr Durchsatz, kleines Lager) oder **▦ Arsenal** (großes Lager für die Türme dort, das Netz bleibt klein).
- **Eine Stufe mehr:** Auf diesen Karten wächst ein Depot jetzt bis Stufe III (90 Gold). Bisher war in der Kampagne bei Stufe II Schluss.
- Auf den übrigen Karten (Messingküste, Bergpass, Salzküste, Hafenfestung, Frostsee, Nordlager, Polarnacht) bleiben die alten Stufen, bis die Weiche dort neu gemessen ist.

## v0.282.0 – 2026-12-09 · Arsenal am Rufknopf (Rostfluss)
- **Du siehst, wie voll dein Arsenal ist:** Hast du ein Depot auf den Weg „Arsenal“ gebracht und es ist noch nicht voll, steht unter „Welle rufen“ zum Beispiel „+60 Gold · Arsenal 12/48“. So entscheidest du selbst: früh rufen und Gold holen – oder warten, bis das Lager voll ist.
- **Arsenal Stufe III füllt sich schneller:** Das Lager fasst jetzt 64 statt 96 je Munition. Es wird in einer normalen Bauphase voll.

## v0.281.2 – 2026-12-09 · Fix: Prognose und Niederlage nennen den Boss, der zu spät fällt
- **Die richtige Ursache:** Fällt ein Dampfkoloss (oder der Leviathan) erst nah am Tor, laufen seine Schwärme durch. Bisher sagten Prognose und Endfenster dann „Mörser leer“ oder „zu wenig Bolzen“ – obwohl der Nachschub gleich war wie bei einem Sieg. Jetzt steht dort „✗ Dampfkoloss fällt zu spät · −9 ♥“ und in der Vorschau „Dampfkoloss fällt zu spät: 12 Schwärme laufen durch“.
- **Der Schritt dazu:** „Schwere Treffer holen ihn früher vom Weg: „Großkaliber“, „Scharfschütze“.“ Ohne Meisterstufe nennt das Spiel „Splitter“ und „Durchschlag“.
- **Polarnacht, Welle 25:** Mit der breiten Linie (Bolzenhagel, Sperrfeuer) fällt der zweite Koloss erst kurz vor dem Tor; mit der harten Linie fällt er auf halbem Weg. Das Endfenster sagt jetzt genau das.

## v0.281.1 – 2026-12-09 · Fix: Die neuen Turmplätze bleiben auch nach dem Laden
- **Nach dem Neuladen sind die Turmplätze noch da:** Wählst du am HQ oder am Depot die Leitstelle oder den Umschlag, merkt sich der Spielstand die neuen Turmplätze. Schließt Safari die App im Hintergrund, stehen Messing-Punkte und „N neue Turmplätze ›“ nach „Weiterspielen“ wieder auf der Karte (bis zum Bau, höchstens 3 Wellen).

## v0.281.0 – 2026-12-09 · Kapitel II: Die späten Wellen fragen wieder etwas
- **Die Wellen vor dem Finale sind keine Füllwellen mehr.** Auf Bergpass, Salzküste, Ausgeschöpft und Vorposten bringt fast jede zweite späte Welle eine eigene Aufgabe – passend zur Karte:
  - **Bergpass:** Schwärme in Massen, Panzerkäfer-Kolonnen und ein Fliegerschwarm. Wer nach dem ersten Plan nichts mehr baut, verliert in Welle 20 mit über 700 Gold in der Tasche. Mit mehr Armbrüsten hältst du 18 ♥.
  - **Salzküste:** Käfer-Kolonnen für die Säure, ein Fliegerschwarm, den die Säure nicht trifft, zum Schluss Käfer mit Schildträgern. Ohne neue Türme fällt die Küste in Welle 23. Nur mit Armbrüsten bleiben dir 8 ♥ statt 20.
  - **Ausgeschöpft:** Störsender mit Käfern, Schwärme und Flieger, während die Wälder leer werden.
  - **Vorposten:** Saboteure und Sappeure an den Kreuzungen, dazu Käfer und Schildträger. Zwei getrennte Netze zahlen dafür (15 → 7 ♥), das verbundene Netz hält.
- **Dein Gold hat einen Zweck:** Die späten Wellen auf Bergpass und Salzküste sind stärker. Weiterbauen lohnt sich bis zum Finale.

## v0.280.1 – 2026-12-09 · Aufgeräumt: Hauptmenü und Kampagnen-Karten
- **Für dich ändert sich nichts.** Was das Hauptmenü und das Kampagnen-Fenster zeigen, rechnet jetzt eine eigene Datei mit eigenem Test. Das Spiel bleibt gleich; der Code ist leichter zu ändern.

## v0.280.0 – 2026-12-09 · Weiche: Die neuen Turmplätze bleiben sichtbar (Rostfluss)
- **Nach der Leitstelle findest du das neue Land wieder:** Wählst du am HQ (oder am Depot) den Weg mit mehr Netz, bleiben die neuen Turmplätze als Messing-Punkte mit einem leisen Ring auf der Karte – bis dort ein Gebäude steht, höchstens 3 Wellen lang.
- **Ein Tipp führt hin:** Unter der Wellen-Leiste steht „7 neue Turmplätze ›“. Ein Tipp schwenkt die Karte zu den Plätzen. So führt die Wahl direkt zum nächsten Bau, auch wenn du erst nach der nächsten Welle baust.

## v0.279.0 – 2026-12-09 · Probe: Meisterstufe im Finale (Polarnacht)
- **Neu nur auf Polarnacht (Probe):** Im Labor wartet die **Meisterstufe** (140 FP, nach Sparmunition). Dann darf jeder Turm eine Ausbaulinie auf Stufe 3 bringen: Scharfschütze, Bolzenhagel, Großkaliber, Sperrfeuer, Großflak, Zwillingsrohr. Eine Karte nach Welle 10 erklärt es.
- **Die späten Wellen sind härter.** Dein Gold hat jetzt einen Zweck: Ohne Stufe 3 fällt das Finale (Welle 25), obwohl über 1.000 Gold übrig sind.
- **Die Linie entscheidet:** In Welle 25 kommen zwei gepanzerte Dampfkolosse. Wer auf harte Treffer setzt (Scharfschütze, Großkaliber), gewinnt. Wer auf viele Treffer setzt (Bolzenhagel, Sperrfeuer), verliert.
- **Forschung:** Eine Reihe mit vier Knoten ist schmaler gesetzt, damit nichts übereinander liegt.

## v0.278.0 – 2026-12-09 · Wellen-Vorschau im neuen Bedienfeld
- **Wellen-Vorschau wie das Turm-Fenster:** gleiche Breite, gleicher Rahmen. Oben steht „Welle 9“ groß, daneben klein „34 Gegner“ – keine Großbuchstaben mehr. Auch die zugeklappte Zeile zeigt „Welle 9“ in normaler Schrift.
- **Prognose mit Balken:** Unter „Prognose: 10 von 20 ♥ bleiben“ zeigt ein Balken, wie viele Leben bleiben (grün: hält, rot: Verlust, leer: Niederlage).
- **Weniger Rot:** Nur die Prognose und die Sekunden „In Reichweite“ sind farbig. Der Rat darunter steht in normaler Schrift.
- **Drei Fronten (Hafenfestung):** Name und Zahl eines Gegners stoßen nicht mehr zusammen.
- **Bau-Reiter:** Der offene Reiter gehört sichtbar zur Baubar (Messing-Rahmen), die anderen treten zurück.

## v0.277.0 – 2026-12-09 · Neues Bedienfeld nach dem HUD-Entwurf
- **Kopfleiste:** eine feste Leiste oben. Gold und Leben stehen links als zwei Chips, die Welle steht in der Mitte (Zahl, ein Kästchen je Welle, Sterne), rechts stehen Pause, Tempo und Menü als gleiche Knöpfe.
- **Turm-Fenster in fester Reihenfolge:** Kopf mit großem Namen → Munition mit Balken und einem Wort („reicht“, „knapp“ unter der Hälfte, „leer“) → Details → Ausbau. Rang, Verbund und Zeughaus-Bonus stehen jetzt unter „Details“; ein Engpass bleibt unter der Munition.
- **Ausbau-Karten:** Name mit Stufen-Punkten, darunter der Name der nächsten Stufe, dann Vorher → Nachher groß, „Wirkung +69 %“ mit Balken. Der Knopf zeigt nur noch den Preis (und die Sperre, z. B. „🔒 Welle 4“).
- **Baubar:** gleiche Kacheln ohne Trennstriche, der Preis steht als Chip unter dem Namen.
- **Netz-Ansicht, Forschung und Wellen-Knopf** haben denselben Rahmen wie alle anderen Knöpfe. Während der Welle steht „18 Gegner übrig“ groß im Knopf.

## v0.276.1 – 2026-12-09 · Aufgeräumt: Meldungen und Eisgang-Karte
- Nichts Neues zum Sehen: Die kurzen Meldungen einer Partie (Feld leer, Saboteur, Sappeur, Störsender, erster Rang, Eisbruch, Trosswagen) und die Karte „Das Eis ist gebrochen“ werden jetzt in eigenen Dateien berechnet. Sie sehen aus und erscheinen wie vorher.

## v0.276.0 – 2026-12-09 · Die Weiche zeigt sich am Stück (Rostfluss)
- Den Weg von HQ und Depot siehst du jetzt am Gebäude, ohne das Fenster zu öffnen. Regel: **Weiter wächst nach außen, stärker nach innen und oben.**
- **Leitstelle:** ein Signalmast mit Lampe (Stufe II), zwei Signal-Arme (III), ein Schienen-Kranz um das HQ (IV). Die Lampe kreist, solange Träger am HQ fahren. **Zeughaus:** Kistenstapel neben der Halle (II), Zinnen auf der Halle (III), ein Schild mit gekreuzten Läufen über dem Tor (IV). Jeder Turm mit Zeughaus-Bonus trägt eine Kupfer-Kerbe je Stufe.
- **Umschlag:** Weichenzungen am Depot-Ring (2, dann 4). **Arsenal:** Kisten im Ring (4, dann 8).
- Vor der Wahl ist das neue Land der Leitstelle keine Fläche aus grünen Kacheln mehr, sondern eine weiche Form mit einem laufenden Messing-Rand und einem Punkt je neuem Turmplatz. Nach der Wahl blendet die Vorschau aus, und das neue Teil setzt mit Funken auf.

## v0.275.1 – 2026-12-09 · Aufgeräumt: das Gebäude-Fenster
- Nichts Neues zum Sehen: Was das Fenster eines Gebäudes zeigt (Zustand, Werte, Ausbau-Karten von Türmen, Depots und HQ), wird jetzt in einer eigenen Datei berechnet. Das Fenster sieht aus wie vorher.

## v0.275.0 – 2026-12-09 · Die Weiche zeigt, was sie hier bringt (Rostfluss)
- Im Fenster des HQ (und eines Depots) sagt jeder Weg jetzt, was er **auf dieser Karte** bringt: Die Leitstelle nennt ihr neues Land („Neues Land: +18 Felder · 10 Turmplätze · 4 Wald“), das Zeughaus die Türme, die härter treffen („Trifft härter: 1 Turm (Mörser)“).
- Solange beide Wege offen sind, leuchtet das neue Land auf der Karte grün, und die Türme des Zeughauses haben einen goldenen Ring. Ein Punkt vor jeder Zeile zeigt, welche Farbe zu welchem Weg gehört.
- So vergleichst du „neues Land“ mit „+15 % Schaden“ und nicht „nichts“ mit „+15 %“.

## v0.274.3 – 2026-12-09 · Aufgeräumt: die Gebäude
- Nichts Neues zum Sehen: Die Zeichnung der Gebäude und Türme (Sockel, Ausbaustufen, Hallen, Depots, HQ) hat jetzt eine eigene Datei. Sie sehen aus und bewegen sich wie vorher.

## v0.274.2 – 2026-12-09 · Aufgeräumt: das Gelände
- Nichts Neues zum Sehen: Die Zeichnung des Geländes (Boden, Wald, Felder, Wasser, Brücken, Weg mit Pfeilen, Tore) hat jetzt eine eigene Datei. Die Karten sehen aus wie vorher.

## v0.274.1 – 2026-12-09 · Aufgeräumt: die Gegner-Figuren
- Nichts Neues zum Sehen: Die Zeichnung der Gegner (Läufer, Käfer, Flieger, Bosse) hat jetzt eine eigene Datei. Sie sehen aus und bewegen sich wie vorher.

## v0.274.0 – 2026-12-09 · Probe: HQ mit Weiche (Rostfluss)
- **Neu auf Rostfluss: Beim ersten HQ-Ausbau wählst du einen Weg.** Beide Wege kosten gleich viel (80, 140 und 320 Gold) und haben drei Stufen.
  - **⇄ Leitstelle:** Das Netz wächst weiter und schneller (Radius 5 → 6 → 7, Durchsatz 10 → 16 → 22). Du erreichst mehr Land ohne neues Depot.
  - **✦ Zeughaus:** Das Netz bleibt bei Radius 4. Dafür treffen alle Türme außer der Armbrust härter: +15 %, +30 %, +45 % Schaden. Die Armbrust bekommt nichts – das Zeughaus lohnt sich für die zweite Kette.
- **Du siehst die Wahl vorher:** Das HQ-Fenster zeigt beide Wege nebeneinander mit Vorher → Nachher. Ein Mörser im Netz zeigt im Kopf seines Fensters „Zeughaus +15 % Schaden“. Am HQ sieht man den Weg: Pfeile (Leitstelle) oder Kisten (Zeughaus).
- **Die vierte Stufe ist für spätes Gold:** 320 Gold für viel Wirkung, wenn alle Türme stehen.
- Nur das Westufer mit Armbrüsten verliert weiterhin, auch mit Zeughaus. Der Weg über die Brücke gewinnt mit beiden Wegen.

## v0.273.1 – 2026-12-09 · Aufgeräumt: das Kampagnen-Fenster
- Nichts Neues zum Sehen: Das Kampagnen-Fenster (Feldzug-Karte) hat jetzt eine eigene Datei. Es sieht aus und funktioniert wie vorher.

## v0.273.0 – 2026-12-09 · Du siehst, wer eingezogen ist
- **Neu bewohnt:** Hältst du 3 Wellen ohne Verlust, zieht eine Familie in ein Haus nahe dem HQ. Jetzt steht dann 3 Sekunden das Schild „Neu bewohnt“ über dem Haus, und die Meldung nach der Welle sagt „⌂ neu bewohnt“.
- **Der Weg zum nächsten Haus:** Nach jeder gehaltenen Welle zeigt die Meldung, wie viele Häuser bewohnt sind und wann das nächste kommt, z. B. „⌂ 2 · nächstes in 1 Welle“. Die Regel steht im aufgeklappten Bericht.

## v0.272.0 – 2026-12-09 · Frostsee: das späte Gold hat einen Zweck
- **Die späten Wellen am Frostsee sind härter** (ab Welle 15 bis zum Finale): Bisher hast du nach Welle 9 kein Leben mehr verloren und hattest am Ende über 3.000 Gold übrig. Jetzt brauchst du dein Gold: Baue weitere Türme und Ketten, dann hältst du (gemessen: 17 ♥ auf Normal, 7 ♥ auf Eisern).
- **Ohne Flak reicht es nicht mehr:** Wer nur Armbrüste und Mörser baut, verliert spät deutlich mehr Leben (gemessen: 7 ♥ statt 17 ♥).
- Wer nach dem Aufbau nichts mehr baut, verliert das Finale. Die ersten 14 Wellen bleiben wie bisher.

## v0.271.1 – 2026-12-09 · Aufgeräumt: das Forschungsfenster
- Nichts Neues zum Sehen: Das Forschungsfenster hat jetzt eine eigene Datei. Es sieht aus und funktioniert wie vorher.

## v0.271.0 – 2026-12-09 · Meilensteine warten auf dich
- **Meilensteine im Endlos-Spiel stehen jetzt im Hintergrund** (Entscheidung des Gesellschafters): Nach jeder 10. Endlos-Welle hält das Spiel nicht mehr an, und kein Fenster springt auf. Unter der Wellen-Leiste wartet der Knopf „Meilenstein 10 wählen“. Du tippst ihn, wenn du Zeit hast. Bis dahin läuft die Partie normal weiter.
- Das Wahlfenster selbst ist gleich: 3 Vorteile mit ihrem Preis und der Wirkung auf deine Partie.

## v0.270.0 – 2026-12-09 · Klare Sicht: kein Wetter mehr
- **Das Wetter ist raus** (Entscheidung des Gesellschafters): Kein Kohlestaub-Dunst, keine Nebelbänke, kein Schneefall und kein Sturm mehr über dem Bild. Du siehst Gegner, Türme und Wege immer klar.
- **Einstellungen:** Der Schalter „Wetter“ ist weg. Es bleiben Sprache und Tipps.
- **Die Karten behalten ihr Gesicht:** Farben je Kapitel, Brandung und Leuchtturm an der Küste, Eis und Schneezäune im Winter bleiben. Die Gasflamme am Eisloch brennt jetzt immer, wenn das Gasloch arbeitet.

## v0.269.1 – 2026-12-09 · Aufgeräumt: das Endfenster
- Nichts Neues zum Sehen: Das Endfenster (Sieg, Niederlage, Endlos) hat jetzt eine eigene Datei. Es sieht aus und funktioniert wie vorher. So bleibt der Code übersichtlich, und neue Inhalte gehen schneller.

## v0.269.0 – 2026-12-09 · Die Schicht ist vorbei
- **Die Straße wird still:** Ist eine Welle gehalten, werden die Pfeile auf dem Pfad leiser. Sie bleiben leise bis zur nächsten Welle. Rufst du die Welle, kommen sie wieder.
- **Gewehr ab:** Zwischen den Wellen drehen die Türme ihren Lauf zurück zum nächsten Pfad. Die Flak schaut weiter in den Himmel.
- **Gold fürs frühe Rufen:** Rufst du eine Welle früh, fliegt der Bonus als eigene Münze mit grünem Ring vom HQ in deinen Gold-Zähler.

## v0.268.0 – 2026-12-09 · Das Land atmet auf
- **Die Karte zeigt, wie weit du die Front gehalten hast.** Alle 3 Wellen ohne verlorenes Leben zieht in ein Haus auf der Karte jemand ein: Das Fenster brennt, auch außerhalb deines Netzes, und vor dem Haus liegt ein kleines Beet. Das Haus nah am HQ kommt zuerst.
- Verlierst du in einer Welle Leben, zieht in dieser Welle niemand ein. Weg geht aber auch niemand.
- Das neue Licht geht an, wenn die Münzen der Welle fliegen. Im Endlos zieht alle 5 Wellen jemand ein.

## v0.267.0 – 2026-12-09 · Die Welle ist gehalten
- **Jede gehaltene Welle hat jetzt einen Moment auf der Karte.** Ist der letzte Gegner weg, läuft Licht vom HQ durch dein ganzes Netz: über jede Verbindung zu den Depots und weiter zu jedem Gebäude. Jedes Gebäude leuchtet kurz auf, wenn das Licht es erreicht.
- **Die Flagge am HQ:** Während einer Welle hängt sie tiefer. Ist die Welle gehalten, steigt sie wieder ganz nach oben und weht kurz schneller.
- **Das Gold kommt sichtbar an:** Der Lohn der Welle fliegt als Münzen vom HQ in deinen Gold-Zähler. Der Zähler zählt hoch, darunter steht kurz „+N“.
- Der Wellenbericht erscheint erst danach (nach 1,6 Sekunden). Rufst du die nächste Welle früher, kommt er sofort.

## v0.266.2 – 2026-12-09 · Kein Absturz mehr bei vollem Grafikspeicher
- **Fehler behoben: „Etwas ist schiefgelaufen“ auf dem iPad** (gemeldet auf Eisgang, Welle 7). Wahrscheinliche Ursache: Safari gibt den Speicher alter Kartenbilder spät frei. Nach vielen Bauten und Zoom-Wechseln war kein Platz für ein neues Kartenbild mehr, und das Spiel brach ab.
- Das Spiel gibt alte Kartenbilder jetzt sofort frei. Ist der Speicher trotzdem voll, zeichnet es die Karte für einen Moment etwas weniger scharf und spielt weiter.

## v0.266.1 – 2026-12-09 · Das Fehlerfenster nennt die Ursache
- **„Etwas ist schiefgelaufen“ nennt jetzt den Fehler in einer grauen Zeile** (Art, Datei und Version). Ein Screenshot reicht, damit wir ihn finden und beheben.
- **Ein harmloser Safari-Hinweis öffnet das Fenster nicht mehr** (der Browser meldet ein beschäftigtes Layout als Fehler, das Spiel läuft aber richtig weiter).

## v0.266.0 – 2026-12-08 · Der Turm zeigt seine Front
- **Beim Setzen eines Turms steht über dem Geist, welche Front er trifft:** „Trifft Nord + Süd“, wenn seine Reichweite beide Pfade erreicht, sonst „Trifft nur Nord“. So siehst du den Kessel im Eisenkessel direkt auf der Karte.
- Das gilt auf allen Karten mit mehreren Fronten: Eisenkessel, Messingküste, Hafenfestung und Polarnacht. Der Mörser zählt seine Mindestreichweite mit.
- **„Trifft keinen Weg“** (gelb) warnt auf jeder Karte, wenn ein Turm keinen Pfad erreicht.
- Fehler behoben: Die Warnung „verfehlt die Herausforderung“ stand im Englischen auf Deutsch.

## v0.265.0 – 2026-12-08 · Polarnacht mit eigenem Gesicht
- **Der Fjord läuft jetzt von Nord nach Süd mitten durch die Karte.** Links steht dein HQ, rechts der Vorposten. Vorher waren es zwei Schlangen über und unter dem Fjord, wie in der Hafenfestung.
- **Gegenverkehr am Eis:** Die Westfront kommt am Westufer herab, die Ostfront läuft am Ostufer hinauf. Danach biegt jede Front in einem Haken in ihr Land und läuft zu ihrem eigenen Tor (Westtor, Osttor).
- **Ein Mörser direkt am Eis trifft beide Fronten.** Zwischen Pfad und Eis liegt an jedem Ufer ein schmaler Streifen – der beste Platz für Mörser und Flak.
- **Erz liegt nur am Ostufer, gegenüber vom HQ.** Bis Welle 8 trägt das Eis zwei Depots hinüber. Danach führt nur die Brücke in der Mitte über den Fjord.
- **Saboteure kappen den Weg vom HQ ans Ufer.** Jede Verbindung vom HQ zum Eis kreuzt den Westpfad. Zwei Wege halten, mit nur einem verlierst du die Partie.
- **Flieger kommen den Fjord herab** bis zur Brücke und biegen dann schräg über das Westland zum Westtor. Die Flak gehört an das Ufer und an diese Biegung.
- Eine laufende Partie auf der Polarnacht beginnt neu (gleiche Schwierigkeit und Regeln), weil alte Gebäude jetzt im Eis stehen.

## v0.264.1 – 2026-12-08 · Sofort rufen zeigt den Preis
- **Die Vorschau zeigt keine alte Zeile mehr:** Direkt nach dem Bericht stand in den ersten Sekunden noch die Zeile der letzten Welle (z. B. „! Munition knapp“ in Gelb), obwohl die neue Welle alle ♥ kostete. Jetzt steht dort grau „… Prognose rechnet“, bis die Prognose für die neue Welle fertig ist.
- **Der Rufknopf zeigt, was der Ruf jetzt kostet:** Kostet die nächste Welle ♥, steht im Knopf rot „jetzt ✗ −18 ♥“ (oder „jetzt ✗ Niederlage“) neben dem Gold-Bonus. Früh rufen für Gold bleibt eine Wahl – aber jetzt siehst du ihren Preis.

## v0.264.0 – 2026-12-09 · Messingküste mit eigenem Gesicht
- **Die Messingküste ist jetzt ein Hafenbecken:** Dein HQ steht draußen auf der Mole. Über und unter der Mole liegt ein schmaler Wasserarm, rechts die Einfahrt zum Meer. Vorher waren es zwei gespiegelte Schlangen wie im Kohlental.
- **Die Gegner laufen an den Kais entlang:** Vom Nordsteg geht es erst durch einen Bogen im Norden, dann am Nordkai entlang. Vom Südsteg kommen sie von unten herauf und laufen am Südkai entlang. Am Hals der Mole treffen sich beide Wege und ziehen in einem großen Bogen durch das Westland zum Tor.
- **Türme auf der Mole erreichen die Kais über das Wasser.** Eine Armbrust am Rand deckt ihren Kai, ein Mörser in der Mitte der Mole deckt beide.
- **Der beste Platz ist knapp:** Westlich vom Hals der Mole liegt ein kleines T zwischen den Pfaden. Ein Turm dort trifft alle Gegner. Genau dort liegen aber auch die 3 Kohlefelder.
- Erz liegt am Anfang der Mole, Öl oben im Bogen des Nordwegs, Kupfer im Westland.
- Eine laufende Partie auf der Messingküste beginnt neu (gleiche Schwierigkeit und Regeln), weil alte Gebäude jetzt im Wasser stehen.

## v0.263.0 – 2026-12-08 · Eisenkessel mit eigenem Gesicht
- **Die Fronten greifen jetzt wie eine Zange um dein HQ:** Die Nordfront kommt von oben, die Südfront von unten. Beide drehen sich um das HQ wie ein Windrad und laufen zu ihrem eigenen Tor: die Nordfront nach Westen, die Südfront nach Osten. Vorher waren es zwei gespiegelte Schlangen wie im Kohlental.
- **Der Kessel:** Die Nordfront läuft direkt über dem HQ vorbei, die Südfront direkt darunter. Die Felder links und rechts neben dem HQ erreichen beide Fronten. Es sind nur wenige: Türme, Werkstätten und Labor streiten um den Platz.
- **Erz liegt oben in der Schleife der Nordfront, Kohle unten in der Schleife der Südfront.** Für Mörser baust du Depots in beide Richtungen.
- Dritter Stern bleibt „Höchstens 8 Türme“: 8 Türme im Kessel halten mit 18 ♥, dieselben 8 Türme in den Schleifen nur mit 3 ♥.
- Eine laufende Partie im Eisenkessel beginnt neu (gleiche Schwierigkeit und Regeln), weil alte Gebäude jetzt auf den Pfaden stehen.

## v0.262.0 – 2026-12-08 · Ausgeschöpft: Man sieht den Tagebau
- **Die Grube hat jetzt Stufen:** Jede Stufe des alten Tagebaus ist ein eigenes Band über die ganze Karte. Je tiefer die Stufe, desto dunkler. Unter jedem Absatz des Wegs liegt eine helle Kante mit einem Schatten darunter.
- So liest du die Karte auf einen Blick: Die Gegner laufen oben am Rand jeder Stufe entlang und nehmen die Rampe hinab zur nächsten. Ganz unten liegt die Grubensohle.
- Das Spiel selbst ändert sich nicht: gleiche Wege, gleiche Felder, gleiche Balance.

## v0.261.0 – 2026-12-08 · Eisgang: Das Eis bricht sichtbar
- **Du siehst auf der Karte, dass das Eis bricht:** Nach Welle 5 bekommt das Eis feine, lange Risse. Nach Welle 6 werden sie breit und dunkel, darunter sieht man das Wasser. Nach Welle 7 ist der Fluss offen.
- So weißt du zwei Bauphasen vorher, welche Wege über das Eis verschwinden, und baust rechtzeitig zur Brücke.
- **Der Weg zurück nennt den Stern auch in der Warnzeile:** „Brücken-Weg kostet ★ · oder aufgeben ›“. Vorher war der Hinweis am Ende der ersten Zeile abgeschnitten.

## v0.260.1 – 2026-12-08 · Eisgang: Der Weg zurück nennt den Stern
- **Kein stiller Sternverlust mehr:** Ist dein Depot-Limit für den dritten Stern voll, sagt jetzt jeder Hinweis zum Weg zurück, was er kostet. Die Zeile oben zeigt „Weg kostet ★“, die Geister-Depots zeigen „kostet ★“, und das Panel sagt „Mehr Depots kosten den dritten Stern.“
- Das Fenster „Das Eis ist gebrochen“ zeigt es auf beiden Seiten: beim Brücken-Weg „★ verfehlt: Höchstens 14 Depots“, beim Aufgeben „★ bleibt“.
- Hast du noch Platz für die Depots, ändert sich nichts.

## v0.260.0 – 2026-12-08 · Gletscher mit eigenem Gesicht
- **Der Gletscher ist jetzt die Mitte der Karte:** Eine breite Eiszunge kommt von oben herab. Unter ihrer Spitze liegt ein Schmelzsee, darunter dein HQ im Vorfeld.
- **Die Straße führt rund um das Eis:** Die Gegner kommen rechts unten herein, steigen am Ostrand hinauf, überqueren oben das Eis und laufen am Westrand an deinem HQ vorbei zum Tor links unten.
- **Erz liegt nur in einer Tasche oben am Ostrand.** Dort führt die Straße viermal vorbei: Mörser in der Tasche sind die besten Türme der Karte. Aber sie brauchen Nachschub.
- **Zwei Wege zur Tasche:** über das Eis (sicher, aber langsam) oder auf dem schmalen Streifen am Ostrand (schnell, aber direkt neben der Straße: Saboteure kappen ihn ab Welle 7).
- **Die Flieger fliegen gerade über das Vorfeld.** Die Flak gehört unter die Gletscherzunge, nicht an die Straßen. Auch sie braucht Eisen aus der Tasche.
- Dritter Stern: höchstens 9 Depots (ein Weg zur Tasche, nicht zwei).
- Eine laufende Partie auf dem Gletscher beginnt neu (gleiche Schwierigkeit und Regeln), weil alte Gebäude jetzt auf Straße oder Eis stehen.

## v0.259.1 – 2026-12-08 · Design-System: Tor-Schilder und Startbild
- **Tor-Schilder passen wieder genau:** Das Schild am Bildrand misst den Namen jetzt in derselben Schriftgröße, in der es ihn zeigt. Lange Namen stoßen nicht mehr an den Rahmen.
- Das Startbild beim Laden nutzt dieselbe Schrift-Skala und dieselben Abstände wie das Spiel. Der Titel springt nicht mehr von groß auf klein, wenn das Menü erscheint.

## v0.259.0 – 2026-12-08 · Design-System: Abstände im 8er-Raster
- **Ruhigere Panels:** Alle Abstände in Panels, Knöpfen und Fenstern nutzen jetzt sechs feste Werte (4, 8, 12, 16, 24, 32 px). Vorher gab es über 20 verschiedene. Gleiche Dinge stehen jetzt gleich weit auseinander.
- Panels haben ringsum etwas mehr Rand (24 px). Die Knopfleiste unten in langen Fenstern schließt weiter bündig ab.

## v0.258.0 – 2026-12-08 · Design-System: eine Schrift-Skala, drei Rundungen
- **Die Oberfläche spricht eine Sprache:** Alle Texte nutzen jetzt sieben feste Schriftgrößen (vorher 20 verschiedene). Zahlen und Preise in Panels sind 15 px groß, Kleinschrift 13 px, nur Preise auf Knöpfen 12 px.
- **Drei Rundungen statt vieler:** klein für Chips und Balken, mittel für Knöpfe und Karten, groß für Panels. Runde Dinge sind rund.
- Der Titel im Hauptmenü und auf der Bühne am Ende ist etwas kleiner und ruhiger (28 px).

## v0.257.0 – 2026-12-08 · Eisgang mit eigenem Gesicht
- **Eisgang sieht nicht mehr aus wie das Kohlental:** Der gefrorene Fluss macht ein großes Knie. Er kommt oben herab und biegt nach Westen ab. Dein HQ steht im Knie.
- **Die Gegner laufen am anderen Ufer entlang:** erst am Ostufer hinab, dann am Südufer nach Westen. Dort biegen sie nach Süden ab und kommen in einer Schleife nach Osten zum Tor zurück.
- **Deine Türme stehen am Ufer im Knie.** Sie treffen die Gegner über das Eis. An der Ecke des Knies sieht ein Turm beide Wege.
- **Erz liegt nur am anderen Ufer:** am Westufer (über das Eis, 3 Depots) und am Ostufer (über die Brücke oben, 7 Depots). Nach Welle 7 bricht das Eis. Dann führen nur die zwei Brücken hinüber: oben am Nordarm und ganz links am Westarm.
- **Die Karte zum Eisgang zeigt den kürzeren Weg:** Die Geister-Depots führen zur nahen Brücke im Westen, auch wenn dein Netz schon am Ostufer steht.
- **Flieger folgen dem Fluss** durch das Knie und kürzen dann über die Schleife ab. Ohne Flak am Ufer verliert der Bot, mit Flak hält er 12 ♥. Die späten Wellen kosten wieder Leben.
- Für den dritten Stern darfst du jetzt 14 Depots bauen. Eine laufende Partie auf Eisgang beginnt beim Laden neu (die alten Gebäude stünden im Fluss). Deine Sterne bleiben.

## v0.256.0 – 2026-12-08 · Frostsee mit eigenem Gesicht
- **Der Frostsee sieht nicht mehr aus wie das Kohlental:** Der Weg läuft als Ring um den gefrorenen See. Die Gegner kommen von unten herauf, laufen einmal um den See und gehen im Osten über ihren eigenen Weg hinaus. An dieser Kreuzung siehst du sie zweimal.
- **Dein HQ steht in der Nordost-Ecke des Rings,** genau dort, wo die Gegner abbiegen. Türme an der Ecke treffen zwei Wege.
- **Flieger kürzen schräg über den See ab,** von der Nordost-Ecke zur Südwest-Ecke (gestrichelte Linie). Eine Flak an der Ecke und eine am Nordufer treffen sie.
- **Der Süden des Rings ist weit:** Dein Netz erreicht ihn nur am Ostufer entlang. Kohle liegt links vom HQ, Erz unter dem HQ am Ostufer, Gas am Nordufer des Sees (ein Depot).
- **★ Vorrang bleibt die Antwort auf den Frost:** Mit ★ hält der Bot 19 ♥. Ohne ★, mit einer zweiten Schmelze statt ★ oder mit ★ immer beim Flakwerk verliert er.
- Die Niederlage nennt jetzt nur die Türme, um die es geht („3 von 3 Flak waren leer“, nicht alle leeren Türme als Flak).
- Eine laufende Partie auf dem Frostsee beginnt beim Laden neu (die alten Gebäude stünden auf dem Weg). Deine Sterne bleiben.

## v0.255.0 – 2026-12-08 · Ausgeschöpft mit eigenem Gesicht
- **Ausgeschöpft sieht nicht mehr aus wie das Kohlental:** Die Karte ist ein alter Tagebau. Die Gegner steigen von links oben in fünf Stufen nach rechts unten hinab. Dann laufen sie auf der Grubensohle zurück und verlassen die Grube links unten.
- **Dein HQ steht im Tal unter den Stufen.** Rechts oben liegt ein Grubensee, daneben ein großer Wald.
- **Neue Lage für deine Türme:** Auf der Treppe sieht kein Turm zwei Wege. Du verteidigst Stufe für Stufe. Gegen den Schwarm in Welle 7 hilft „Kadenz“ an den Stufen-Türmen.
- **Dein Netz wandert die Stufen hinab:** erst zum Wald im Westen, dann in die Tasche unter der vierten Stufe, zuletzt über den Weg zum großen Wald hinter der zweiten Stufe.
- Die Gegner haben etwas weniger Lebenspunkte als vorher (die Treppe ist schwerer zu halten). Eine laufende Partie auf Ausgeschöpft beginnt beim Laden neu (die alten Gebäude stünden auf dem Weg). Deine Sterne bleiben.

## v0.254.0 – 2026-12-08 · Probe „Tag“: Das Netz bringt die Farbe (Kohlental)
- **Kein gelber Fleck mehr um das HQ:** Bei Tag hat die Wiese in deinem Netz genau ihre eigene, satte Farbe.
- **Außerhalb des Netzes liegt ein heller Dunst.** Er macht die Wiese heller, nicht schmutzig. Baust du ein Depot, weicht der Dunst in einer halben Sekunde: Du siehst sofort, wie weit dein Netz reicht.
- **Der Weg der Gegner sieht überall gleich aus**, im Netz und außerhalb. Du siehst die Gegner kommen.
- **Kleine warme Lampen** am HQ und an den Depots statt eines großen Scheins.
- **Keine grauen Halden mehr bei Tag.** Man hielt sie für Vorkommen.
- **Flieger haben bei Tag eine dunkle Kontur und einen Schatten** auf der Wiese. Du erkennst sie auch über hellem Gras.
- Häuser und Schuppen sind heller (Holz statt fast Schwarz). Ihre dunklen Fenster leuchten auf, wenn dein Netz sie erreicht.

## v0.253.0 – 2026-12-08 · Salzküste mit eigenem Gesicht
- **Die Salzküste sieht nicht mehr aus wie das Kohlental:** Der Küstenweg läuft wie ein Hufeisen um eine große Lagune. Dein HQ steht auf der Nehrung nördlich der Lagune.
- **Die Gegner landen an einem Steg im Nordosten.** Sie ziehen das Ostufer hinab, über den Südstrand um eine kleine Bucht mit Erz und das Westufer hinauf zum Ausgang neben deinem HQ.
- **Deine Wahl:** Das Westufer liegt nah am HQ. Das Ostufer, wo die Gegner landen, erreichst du nur über die Nehrung, denn Träger kommen nicht über die Lagune. Ein zweiter Wald auf der Nehrung versorgt eine Werkstatt auf dem Weg dorthin.
- **Die Saline steht direkt am HQ** an der Lagune. Säurewerfer am Westufer und an der Südwest-Ecke ätzen die Panzerkäfer für die Armbrüste dahinter.
- Der Stern bleibt: Kein Tor verliert mehr als 1 ♥. Eine laufende Partie auf der Salzküste beginnt beim Laden neu (die alten Gebäude stünden in der Lagune). Deine Sterne bleiben.

## v0.252.0 – 2026-12-08 · Bergpass mit eigenem Gesicht
- **Der Bergpass sieht nicht mehr aus wie das Kohlental:** Die Gegner ziehen in fünf engen Kehren über eine Hochebene. Ein steiler Hang trennt sie vom Tal mit deinem HQ. Erst am Fuß des Hangs biegt der Weg ins Tal und läuft zum Ausgang.
- **Deine Wahl:** Über den Hang ist der Weg kurz, aber deine Träger sind dort 40 % langsamer. Am Fuß des Hangs ist der Boden flach. Von dort führt der flache Rand der Hochebene hinauf zu den Kehren. Das kostet ein Depot mehr, versorgt aber schneller.
- **Zwischen zwei Kehren trifft eine Armbrust beide Wege.** Ein Wald oben auf der Hochebene erlaubt ein Sägewerk und eine Werkstatt direkt bei den Kehren.
- Der Stern bleibt: Gewinne mit höchstens 4 Depots. Die Lernkarte nennt den Weg am Fuß des Hangs und die Kehren.
- Eine laufende Partie im Bergpass beginnt beim Laden neu (die alten Gebäude stünden auf dem neuen Weg). Deine Sterne bleiben.

## v0.251.0 – 2026-12-08 · Probe: Depot mit Weiche (Rostfluss)
- **Auf Rostfluss wählst du beim Ausbau eines Depots einen Weg (Probe):** Das Depot-Fenster zeigt zwei Karten nebeneinander, beide 50 Gold.
  - **⇄ Umschlag:** Netzradius 4, Durchsatz 10. Das Lager bleibt bei 12 je Munition. Für Depots, durch die viel Ware fließt, und um das Netz weit zu ziehen.
  - **▦ Arsenal:** Lager 48 je Munition, der Netzradius bleibt 3. Das Arsenal füllt sich in der Bauphase und versorgt in der Welle die Türme an diesem Depot, auch wenn der Nachschub stockt.
- **Jeder Weg hat eine zweite Stufe** (90 Gold): Umschlag Radius 5 und Durchsatz 16, Arsenal Lager 96. Die Wahl gilt für dieses Depot bis zum Abriss.
- **Du siehst den Weg auf der Karte:** Ein Umschlag-Depot hat zwei Messingpfeile links und rechts, ein Arsenal einen Stapel Kisten (eine Kiste mehr auf Stufe III).
- Alle anderen Karten bauen Depots wie bisher aus.

## v0.250.0 – 2026-12-08 · Kapitel III: Staffeln am Himmel
- **Die späten Wellen in Eisgang, Gletscher und Polarnacht bringen Staffeln:** 24 bis 32 Flieger fliegen dicht zusammen, dazu mehr Luftschiffe. Eine Flak trifft mit jedem Schuss die ganze Gruppe. Deine Flak macht dort jetzt rund doppelt so viel Schaden wie bisher.
- **Gletscher und Polarnacht werden zum Ende härter:** Die Gegner der späten Wellen haben bis zu 30 % mehr Leben. Wer nach Welle 15 nicht weiter baut, verliert dort Leben.
- Frostsee und Nordlager bleiben, wie sie sind.

## v0.249.0 – 2026-12-08 · Säure: weniger Aufwand, frisst überall Panzer
- **Die Säurekette ist kürzer:** Das Säurewerk braucht nur noch Salz, keine Kohle mehr. Kette E ist jetzt Saline und Säurewerk. Der Kettenplan baut sie mit einem Tipp, ohne Zeche.
- **Der Säurewerfer kostet 80 Gold** statt 95.
- **Säure frisst Panzer jetzt auch in der Hafenfestung:** Ein geätzter Gegner hat 3 Panzerung weniger, auch gegen deine Armbrüste und Mörser. Im Turmfenster steht „Frisst Panzer“, die Lernkarte sagt es dir.

## v0.248.0 – 2026-12-08 · Probe: Kohlental bei Tag
- **Kohlental liegt jetzt im Tageslicht (Probe):** Heller, warmer Wiesenboden statt dunkler Nacht. Wald, Erzfelder und Kohlehalden heben sich klar ab. Der Pfad ist ein dunkler Erdweg, darauf sieht man jeden Gegner.
- **Gebäude stehen auf dem Land:** Türme, Werkstätten und das HQ werfen weiche Schatten nach unten rechts. Die Häuser, Zäune und Loren der Szenerie sind bei Tag gut zu sehen, mit eigenem Schatten.
- **Das Netzlicht bleibt:** Um HQ und Depots liegt ein warmer Schein. So siehst du weiter, wie weit dein Netz reicht.
- Nur Kohlental. Alle anderen Karten bleiben bei Nacht, bis du eine Richtung wählst.

## v0.247.0 – 2026-12-08 · Das Land lebt im Netzlicht
- **Die Platte ist nicht mehr leer:** Auf jeder Karte stehen kleine Modellbahn-Gruppen: Arbeiterhaus, Lattenzaun und Kohlelore im Kohlental, Fischerhütte, Trockenmauer und Boot an der Küste und im Gebirge, Hütte mit Schneedach, Holzstapel und Zaun im Schnee. Höchstens 8 Gruppen je Karte, immer mit Abstand zum Pfad.
- **Dein Netz bringt das Licht:** Außerhalb des Netzes sind die Fenster dunkel. Wächst dein Netz über ein Haus, geht sein Fenster an, eins nach dem anderen von innen nach außen. Kappt ein Saboteur dein Depot, gehen die Fenster wieder aus.
- Die Szenerie ist dunkel und still. Sie sieht nie aus wie etwas, das du bauen kannst. Baust du auf ihr Feld, verschwindet sie unter deinem Gebäude.

## v0.246.0 – 2026-12-08 · Bauen hat Wirkung
- **Jeder Bau wird hingestellt:** Vier Messing-Ecken markieren den Bauplatz. Das Gebäude kommt von oben auf die Platte, sein Schatten bleibt am Boden. Beim Aufsetzen läuft ein Staubring nach außen.
- **Das Netz schließt an:** Ein Lichtpunkt läuft vom Depot oder HQ zum neuen Gebäude, die Linie wächst hinter ihm.
- **Ein Moment Leben:** Eine neue Fabrik zeigt ihre erste Rauchwolke. Ein neuer Turm blickt einmal zum nächsten Pfad.
- **Ausbau mit Gewicht:** Beim Turm-Ausbau fällt ein Messing-Ring auf den Sockel. Danach Funken und ein Ring-Puls. In der Baupause dreht sich die Waffe einmal ganz.
- **Abriss:** Das Gebäude hebt sich und verblasst, seine Verbindung verlischt zum Depot, dann folgt der Staubring.
- Alles dauert höchstens 1,2 Sekunden und läuft auch bei Tempo 3× gleich lang.

## v0.245.0 – 2026-12-08 · Kettenplan mit einem Tipp
- **Eine neue Waffe ohne Suchen:** Wählst du einen Turm, dessen Kette noch fehlt (zum Beispiel den Mörser), stehen die fehlenden Gebäude als blasse Geister mit Nummern auf der Karte: Mine, Zeche, Schmelze, Gießerei und die Depots bis zu den Feldern.
- **Ein Tipp baut alles:** Im Bau-Hinweis steht „Kettenplan für Granaten · 6 Bauten · 270 Gold“ und der Knopf „Kette bauen ✓“. Danach setzt du nur noch den Turm. Fehlt Gold, sagt der Knopf, wie viel. Fehlt Forschung, nennt der Plan sie.
- **Auch über den Fluss:** Liegen die Felder hinter Wasser (Rostfluss), führt der Plan die Depots über die Brücke.

## v0.244.0 – 2026-12-08 · Sturm auf ein Tor: Die Vorschau sagt es, die Karte zeigt es
- **Die kleine Vorschau nennt den Sturm:** Vor einem Sturm, der Leben kostet, steht in der zugeklappten Zeile rot „✗ Sturm Nordtor · −15 ♥“ statt „! Munition knapp“. Aufgeklappt steht zuerst „Sturm am Nordtor: 36 Schildträger“, die Nachschub-Ursache steht unter „Details“.
- **Die Karte zeigt das bedrohte Tor:** In der Bauphase vor einem Sturm steht am Tor eine rote Zahl, zum Beispiel „36 ▶“. Du siehst die Front ohne die Vorschau aufzuklappen.
- **Der erste Sturm lehrt:** Welle 16 schickt 34 Panzerkäfer ans Nordtor. Ohne Bau kostet das 3–4 ♥, zwei Türme am Tor halten ihn. So lernst du die Regel, bevor der große Sturm in Welle 18 kommt.
- **Das Endfenster nennt den Sturm:** „Durchbruch: Sturm am Nordtor – 36 Schildträger stürmten nur das Nordtor.“ Danach folgt die Ursache wie bisher.

## v0.243.0 – 2026-12-08 · Probe: Sturm auf ein Tor (Hafenfestung)
- **Die späten Wellen fragen wieder etwas:** Auf der Hafenfestung stürmt ab Welle 16 in manchen Wellen eine große Gruppe nur ein Tor – 30 Panzerkäfer ans Südtor, 34 Schildträger ans Nordtor. Die Wellenvorschau zählt die Gegner je Front, zum Beispiel „2 | 2 | 32“.
- **Dein freies Gold hat ein Ziel:** Wer vor der Welle Mörser oder Armbrüste am bedrohten Tor baut, hält den Sturm. Wer nur zuschaut, verliert dort Leben. Eine Karte vor Welle 16 erklärt die Probe.
- **Das Finale zielt:** Der Eiserne Leviathan greift jetzt das Mitteltor am HQ an.

## v0.242.1 – 2026-12-08 · Kleiner Download
- **Das Spiel lädt weniger:** 20 alte Entwurfsbilder für den App Store (12 MB) sind aus dem Spielordner raus. Die Bilder entstehen neu, wenn das Spiel in den Store geht.

## v0.242.0 – 2026-12-08 · Vorposten: Beide Wege gewinnen, und Panzer heißen Panzer
- **Getrennte Netze tragen bis zum Ende:** Auf „Vorposten“ liegt die Ölquelle jetzt neben deinem HQ, und Kette C (Brandöl) ist von Anfang an offen. Hältst du die Netze getrennt, baust du am HQ Flammenwerfer. Mit „Panzerbrecher“ halten sie die Panzerkäfer ab Welle 14. Verbindest du die Netze, bekommst du wie bisher Granaten. Der Kartentext sagt beide Wege.
- **Die Vorschau nennt die richtige Ursache:** Prallen deine Bolzen an der Panzerung ab, steht in der Vorschau „✗ Bolzen prallen ab“ statt „Bolzen fehlen“. Das Endfenster sagt dasselbe: „Durchbruch: Bolzen prallen ab“, wie viel Schaden die Panzerung schluckte, und der Rat „Baue ‚Durchschlag‘ an deinen Armbrüsten“.

## v0.241.0 – 2026-12-08 · Depots speichern: jedes Depot hat ein Lager
- **Depots lagern Munition:** Ein Depot hält jetzt einen Vorrat für die Türme an diesem Depot. Das Lager füllt sich in der Bauphase aus dem Überschuss deiner Werke. In der Welle versorgt es seine Türme zuerst.
- **Du siehst das Lager:** Unter dem Depot zeigt ein kleiner Balken den Füllstand. Im Depot-Fenster steht die Zahl je Munition, zum Beispiel „12 / 12 Bolzen“.
- **Das Lager wächst mit dem Depot:** Stufe I fasst 12 je Munition, Stufe II 24, Stufe III 40. Der Ausbau zeigt „Lager 12 → 24“ vor dem Kauf.
- **Du steuerst es:** Der Knopf „Lager an“ im Depot-Fenster schaltet das Lager aus und wieder an. Ein ausgeschaltetes Lager nimmt nichts mehr an und gibt den Rest an die Türme. Neue Depots starten mit Lager. Depots aus alten Spielständen starten ohne – schalte sie im Depot-Fenster an.

## v0.240.0 – 2026-12-08 · Aufgeräumt: Feedback-Knopf und Spielstand-Code sind raus
- **Kürzere Menüs:** Der Knopf „Feedback“ ist aus dem Hauptmenü und aus dem Menü ☰ verschwunden.
- **Einstellungen ohne Spielstand-Code:** „Exportieren“ und „Importieren“ gibt es nicht mehr. Dein Spielstand speichert sich weiter von selbst.

## v0.239.0 – 2026-12-08 · Länger und tiefer: Kapitel II mit 21–24 Wellen, Kapitel III mit 25
- **Längere Partien:** Jede Karte in Kapitel II hat jetzt 21 bis 24 Wellen (vorher 14 bis 17). Jede Karte in Kapitel III hat 25 Wellen (vorher 15). Eine Partie dauert 30 bis 45 Minuten.
- **Die späten Wellen verlangen eine zweite Waffe:** Vor dem Boss kommen gemischte Wellen mit Panzerkäfern, Schildträgern, Fliegern und in Kapitel III Luftschiffen. Armbrüste allein verlieren jetzt Salzküste, Vorposten und Frostsee. Mit Mörser, Säure oder Flak hältst du 15 bis 20 ♥.
- **Mehr Gold für den Ausbau:** In den späten Wellen sammelst du genug Gold für eine zweite und dritte Kette und ihre Ausbaustufen.
- **Ketten C und D früher:** Die Forschung „Kette C: Brandöl“ kostet 100 statt 160 FP, „Kette D: Spulen“ 140 statt 220 FP. Der Flammenwerfer brennt stärker (8 statt 6 Schaden je Sekunde).
- **Versiegende Felder halten länger:** Auf Ausgeschöpft und im Nordlager reichen die Felder für die längere Partie.

## v0.238.0 – 2026-12-08 · Tagesbefehl raus, Absturz behoben
- **Fehler behoben:** In v0.237.0 brach das Spiel beim Zeichnen der Netz-Wege sofort ab („Etwas ist schiefgelaufen“). Die Karte zeichnet wieder normal.
- **Kein Tagesbefehl mehr:** Der Knopf „Tagesbefehl“ im Hauptmenü, das Telegramm, die Tafel, Gastkarten und das Teilen von Ergebnis-Codes sind weg (Entscheidung des Gesellschafters). Das Hauptmenü zeigt nur noch Weiterspielen oder Nächste Karte, Kampagne, Einstellungen.
- **Alte Spielstände:** Eine laufende Tagesbefehl-Partie geht als normale Partie weiter. Nach dem Sieg darfst du jetzt auch dort ins Endlos-Spiel.

## v0.237.0 – 2026-12-08 · Seilbahn raus
- **Keine Seilbahn mehr:** Die Seilbahn ist aus der Bauleiste verschwunden (Entscheidung des Gesellschafters). Das Netz läuft jetzt überall über Depots.
- **Bergpass:** Die Steigung umgehst du mit Depots. Der Tipp sagt: „Ein Umweg mit einem Depot mehr ist oft schneller als der Weg über den Hang.“ Der dritte Stern zählt nur noch Depots (höchstens 4).
- **Gletscher:** Zwei Wege zum Erz – über das Eis (sicher, langsam) oder durch das Tal (schnell, aber Saboteure).
- **Neue Lieferung „Pass-Trupp“:** Wer den Bergpass gewinnt, schickt ein Depot und eine Erzmine als Bausatz zur nächsten Karte.
- **Alte Spielstände:** Eine gebaute Seilbahn wird beim Laden abgerissen, du bekommst 70 % ihres Preises zurück.

## v0.236.0 – 2026-12-08 · Kommandant raus
- **Kein Kommandant mehr:** Der Talentbaum ist weg (Entscheidung des Gesellschafters). Im Hauptmenü stehen nur noch „Nächste Karte“ (oder „Weiterspielen“) und „Kampagne“. Sterne zählen weiter für Kampagne und neue Karten, geben aber keine Talentpunkte mehr.
- **Eine Partie, gleiche Regeln für alle:** Startgold, Türme, Träger und Abriss (70 %) folgen nur noch Schwierigkeit, Karte und Forschung. Die Karten waren schon ohne Talente ausbalanciert – die Bot-Tests (passiv verliert, Hauptbot gewinnt) bleiben grün.
- **Alte Spielstände:** Eine laufende Partie mit Talenten lädt ohne sie weiter.

## v0.235.0 – 2026-12-08 · Keine Welle ohne Wahl (Vorposten und Hafenfestung)
- **Vorposten fragt nach Panzerung:** In Welle 10, 12 und 14 kommen Panzerkäfer mit den Sappeuren. Armbrüste allein prallen ab – du brauchst „Präzision“, Stufen oder Mörser. Stellst du alle Türme auf Ziel „Netz“, laufen die Käfer durch: Setze nur die Türme an den Kreuzungen auf „Netz“.
- **Hafenfestung fragt an jeder Front:** Welle 12 bringt eine Kolonne aus 12 Panzerkäfern an eine Front, Welle 14 eine Wand aus 20 Schildträgern, Welle 15 Käfer zu den Bossen. Baust du nichts Neues, kosten diese Wellen 3 bis 8 ♥. Damit fragt ganz Kapitel II spätestens jede 4. Welle nach einer neuen Antwort.

## v0.234.0 – 2026-12-08 · Keine Welle ohne Wahl (Ausgeschöpft)
- **Ausgeschöpft fragt in der Mitte:** Welle 7 bringt einen großen Schwarm (mehr Armbrüste oder „Kadenz“), Welle 9 eine Kolonne aus 11 Panzerkäfern (Bolzen prallen ab – „Durchschlag“ oder Mörser), in Welle 14 kommen zu den Störsendern 9 Flieger (Mörser treffen sie nicht). Baust du nichts Neues, kosten diese Wellen 5 bis 7 ♥.

## v0.233.1 – 2026-12-08 · Die Vorschau sagt, warum die Flak leer bleibt
- **Leere Türme mit Grund:** Bleibt ein Turm in der Prognose die ganze Welle leer, nennt die Vorschau die Ursache beim Hersteller: „Flak leer – Flakwerk bekommt zu wenig Eisen“ (Frostsee vor Welle 8). Vorher stand dort „Bolzen 33 % öfter leer“.
- **Dein Bau antwortet ehrlich:** Baust du einen Turm, der in der Prognose keine Munition bekommt, zeigt er „+0 ♥ · Flak ohne Munition“ in Rot – statt nichts.
- **Die Gefahrenzeile rät nicht mehr:** Sie nennt nur die Gefahr, keinen Bau. Bei Fliegern steht jetzt, welche Türme dieser Karte sie treffen: „nur Armbrüste und Flak treffen sie“ (Armbrüste treffen Flieger – „Boden-Türme treffen sie nicht“ war falsch).

## v0.233.0 – 2026-12-08 · Keine Welle ohne Wahl (Bergpass)
- **Bergpass:** Ab Welle 6 fragt jede 3. Welle nach einer anderen Antwort: Welle 6 ein großer Schwarm (mehr Armbrüste), Welle 9 eine Kolonne aus 7 Panzerkäfern (Bolzen prallen ab – „Durchschlag“ hilft), Welle 12 ein Schwarm aus 11 Fliegern. Baust du nichts Neues, kostet jede dieser Wellen 4 bis 6 ♥.

## v0.232.0 – 2026-12-08 · Keine Welle ohne Wahl (Salzküste, Frostsee)
- **Die Mitte der Karte fragt wieder:** Auf der Salzküste verlangt ab Welle 6 jede 3. Welle eine andere Antwort: Welle 6 ein großer Schwarm, Welle 9 die ersten Panzerkäfer (Säure!), Welle 12 ein Fliegerschwarm (Säure trifft keine Flieger), Welle 15 eine lange Käfer-Kolonne. Baust du nichts Neues, kostet jede dieser Wellen 4 bis 8 ♥.
- **Frostsee:** Nach der großen Luft-Welle 8 kommt in Welle 10 eine Käfer-Kolonne statt Luftschiffe (★ für die Gießerei), in Welle 12 Luftschiffe und Panzerkäfer zugleich und in Welle 13 ein Schwarm aus 60 Gegnern. Ein ★ reicht in Welle 12 nicht für beide – ein Mörser mehr schon.
- **Die Vorschau nennt die Gefahr:** Bei einer neuen Gegnerart steht jetzt zuerst, was sie gefährlich macht: „Bolzen prallen ab“, „Boden-Türme treffen sie nicht“, „Einzelschüsse kommen nicht nach“. Kommt eine bekannte Art in viel größerer Zahl, trägt sie das Zeichen „mehr“ und dieselbe Zeile. Die Antwort wählst du.

## v0.231.1 – 2026-12-07 · Ein Wort für „hält“
- **Die Wellen-Vorschau sagt es überall gleich:** Hält die nächste Welle, steht offen wie zugeklappt „✓ hält“. Reicht die Munition, aber die Türme nicht, heißt es „Munition reicht · Türme zu schwach“ – nicht mehr einmal „Nachschub“ und einmal „Munition“.
- **Ruhiger Boden im Kohlental:** Die dunklen Flecken auf der leeren Platte sind höchstens noch ein Feld groß und kaum heller oder dunkler als der Boden. Die Karte sieht nicht mehr wie ein Tarnmuster aus.
- **Türme zeigen ihren Schuss auch von weitem:** Zoomst du heraus, schnappt der Armbrust-Bogen weiter vor, die Zündflamme des Flammenwerfers wird größer und die Flak schlägt weiter zurück, jeweils etwas länger. In der Normal-Ansicht bleibt alles wie bisher.

## v0.231.0 – 2026-12-07 · Das Licht geht an
- **Die erste Partie bleibt ein Abend, keine Nacht:** Im Tutorial ist die Karte um den Sucher nur noch leicht abgedunkelt, in der Dämmerfarbe des Kohlentals statt in Schwarz. Pfad, Wald und Felder bleiben gut zu sehen.
- **Das HQ ist deine erste Lampe:** Um das HQ liegt im Kapitel I ein warmer Lichtkreis von fast 2 Feldern. Der Boden direkt neben dem HQ ist hell und warm.
- **Das Licht geht an:** Beginnst du eine neue Partie, geht das HQ-Licht in gut einer halben Sekunde an, der erste Rauch steigt auf. Erst danach zeigt der Stellwerker im Tutorial auf den Pfad.

## v0.230.0 – 2026-12-07 · Rest der Welle mit 3×
- **Kein Warten mehr am Wellenende:** Ziehen die letzten Gegner (höchstens 8) weit weg von deinen Türmen über die Karte, und erreicht sie 3 Sekunden lang kein Turm, leuchtet der Tempo-Knopf oben rechts: „Rest 3×“. Ein Tipp, und der Rest der Welle läuft schnell. Danach läuft die nächste Welle wieder mit deinem alten Tempo.
- Ein Turm, der den Gegner nie treffen kann (Mörser gegen Flieger), zählt dabei nicht. Kommt ein Gegner in die Nähe eines Turms, verschwindet das Angebot wieder.

## v0.229.1 – 2026-12-07 · Gelb, wenn die zweite Reihe hält
- **Die Front bricht nur noch, wenn es Leben kostet:** Ziehen Gegner an einem leeren Turm vorbei, prüft das Spiel jetzt ihren weiteren Weg. Wartet dort ein Turm mit Munition, der sie treffen kann, zeigt die Zeile unten links gelb: „Flak leer – 9 Gegner an der ersten Reihe vorbei“, darunter der Schritt für die leeren Türme. Rot „Front bricht: 3 durch“ zählt nur die Gegner, die kein Turm mehr erreicht. Die rote Markierung am Kartenrand zeigt sich nur noch bei echtem Durchbruch.
- **Flak und Mörser zählen richtig:** Ein Mörser schießt nicht in die Luft. Er hält darum keinen Flieger auf, auch nicht als zweite Reihe.
- **Der Fingerzeig weicht dir aus:** Wählst du ein Gebäude, tippst du ein Feld an oder öffnest du einen Turm, verschwindet „Ein Finger ziehen / Zwei Finger spreizen“ sofort. Bau-Geist und „✓ Bauen“ bleiben frei. Der Fingerzeig kommt später noch einmal, wenn du nichts gewählt hast.

## v0.229.0 – 2026-12-07 · Jeder Schuss hat seine Geste
- **Armbrust schnappt:** Nach jedem Schuss schnellen die Bogenarme kurz nach vorn, die Sehne steht gerade. Du siehst an jedem Turm, ob er gerade schießt.
- **Flammenwerfer zündet:** Solange der Feuerstrahl läuft, brennt die Zündflamme an der Düse doppelt so groß.
- **Säure bleibt liegen:** Der Säurewerfer hinterlässt vor sich eine grüne Lache auf dem Boden. Sie bleibt 3 Sekunden. So siehst du, wo die Säure gerade arbeitet.
- **Das Boss-Auge erlischt zuletzt:** Fällt ein Boss, leuchtet sein Auge noch, während Zahnräder und Teile wegfliegen. Dann geht es aus.
- **Leuchtturm bleibt auf der Karte:** Der Lichtkegel endet am Kartenrand und streicht nicht mehr über den Tisch.

## v0.228.1 – 2026-12-07 · Rot heißt: jetzt kostet es Leben
- **Leerer Turm vor der Welle ist gelb:** In der Bauphase zeigt ein Turm ohne Munition ein gelbes Warndreieck und einen gelben Balken. Rot wird er erst, wenn die Welle läuft und er dich wirklich Leben kostet. So siehst du auf einen Blick, was jetzt brennt und was du noch vor der Welle richten kannst.

## v0.228.0 – 2026-12-07 · Flieger über der Kolonne
- **Flieger fliegen über den Läufern:** Flieger und Luftschiffe schweben jetzt sichtbar über ihrer Bahn, ihr Schatten liegt darunter am Boden. Teilen sie den Weg mit den Läufern (Frostsee), siehst du zwei Reihen statt eines Klumpens. Bolzen, Flak-Granaten und Abstürze folgen dem Flieger.
- **Sturm mit Wind:** Im Sturm der Boss-Welle ziehen helle Böen über die Karte. Der graue Schleier ist viel dünner, das Gefecht bleibt gut lesbar.

## v0.227.0 – 2026-12-07 · Jeder Knoten hat seine Form
- **Seilbahn mit Seil:** Von der Seilbahn führt jetzt ein Stahlseil in der Luft zum nächsten Knoten, mit Masten und einem Schatten am Boden. Darauf hängen kleine Gondeln mit dem Gut. Auf einen Blick siehst du: Hier fährt nichts über den Hang. Die Seilbahn selbst hat links und rechts eine Seilrolle.
- **Wartungshalle als Zahnkranz:** Die Wartungshalle hat einen Ring mit Zähnen. So verwechselst du sie nicht mehr mit einem Depot – auch nicht in der Bauleiste.
- **Kette A und B leichter zu trennen:** Die Holz-Kette ist jetzt hell-cremefarben, die Eisen-Kette ein dunkleres Stahlgrau. Die Farben an Hallen, Türmen und Bauleiste unterscheiden sich auch weit herausgezoomt.

## v0.226.1 – 2026-12-07 · Worte statt Vorzeichen
- **Graue Antwort in Worten:** Statt „+6 % leer“ steht jetzt „Bolzen 6 % öfter leer“ oder „Bolzen 6 % seltener leer“.
- **Endfenster:** „Zum Hauptmenü“ und „Karte ansehen“ stoßen nicht mehr an den Knopfrand.

## v0.226.0 – 2026-12-07 · Die Säure kommt ins Spiel
- **Salzküste: Kette B ist dabei.** Eisen und Granaten bringst du von den Karten davor mit. Für die Säure fehlt nur noch ⚗ Kette E (40 FP) – sie kommt jetzt um Welle 5, nicht erst nach Welle 11. So hast du vor der Wand in Welle 10 eine echte Wahl: Säurekette jetzt oder mehr Armbrüste.
- **Die Lernkarte sagt, was zuerst kommt:** „Neu: Salz und Säure“ zeigt die Zeile „Zuerst ⚗ Forschung: Kette E (40 FP)“. Der Knopf Forschung leuchtet, bis Kette E erforscht ist.
- **Leben-Stern verloren – sofort:** Fallen die ♥ unter die Stern-Grenze, steht „★ Leben-Stern verloren“ sofort oben, auch mitten in der Welle. Die alte Warnung „noch 2 ♥“ kommt danach nicht zurück.
- **Kein „−2 ♥“ nach einem Ausbau, der nicht schadet:** Ein Bau, ein Ausbau oder eine Forschung zeigt nur noch dann rot „−N ♥“, wenn deine Türme danach wirklich leer stehen, und sagt warum („braucht mehr Bolzen“). Schwankt die Prognose nur, kommt die graue Antwort, und der nächste Ausbau zählt vom besseren Wert.

## v0.225.0 – 2026-12-07 · Die Modellplatte von Weitem
- **Sägewerke fällen Bäume:** Ein Sägewerk steht jetzt auf einer Lichtung. Unter dem Gebäude wachsen keine Kronen mehr, in den freien Ecken stehen Baumstümpfe. Ist ein Wald leer gesägt („Feld leer“ auf Ausgeschöpft und in Endlos), zeigt er nur noch Stümpfe. Wächst er nach, kommen die Bäume zurück.
- **Kapitel-Schild lesbar:** Das Messing-Schild „I · KOHLENTAL“ am unteren Rand der Platte bleibt beim Herauszoomen lesbar (Schrift mindestens 11 px).
- **Holztisch statt Schwarz:** Der Tisch unter der Platte ist jetzt dunkles Nussholz mit sichtbarer Maserung, auch ganz herausgezoomt.
- **Gletscher hebt sich ab:** Die Eiszunge auf dem Gletscher ist blauer, ihre Fließbögen sind doppelt so kräftig. Sie sieht beim Start nicht mehr wie Wasser aus.

## v0.224.1 – 2026-12-07 · Eine Antwort je Ausbau
- **Turm-Ausbau:** Die grüne Zahl der Prognose („+2 ♥“) steigt jetzt eine Zeile über „Stufe II“ auf, nicht mehr auf dem Wort. Die Meldung „Ausgebaut: …“ oben entfällt – Turm und Prognose sagen es schon.

## v0.224.0 – 2026-12-07 · Auf Abstand spricht nur, was du jetzt tun musst
- **Detailstufen für die Übersicht:** Je weiter du herauszoomst, desto weniger Zeichen trägt die Basis. Nah bleibt alles wie bisher. Mittel: ein Rang-Winkel je Veteran, Munitionsbalken nur unter halb voll, Verbund-Klammern blasser. Fern: keine Winkel, keine Balken, keine Klammern.
- **Ein rotes Zeichen je Problem:** Stehen mehrere leere Türme nah beieinander, trägt auf Abstand nur der Turm, der am längsten leer steht, das Warndreieck. Die anderen leeren Türme bekommen einen kleinen roten Punkt. „Munition knapp“ zeigt sich auf Fern nicht mehr. So findest du den leeren Turm sofort.
- **Rang-Winkel wachsen nicht mehr:** Beim Herauszoomen werden die Winkel mit dem Turm kleiner, statt so groß wie der Turm zu werden.
- **Ruhe am HQ:** Bricht die Front, färbt sich die Straße nicht mehr rot. Zwei dünne rote Randlinien zeigen das Stück ohne Schutz – die roten Gegner darauf bleiben gut sichtbar.
- **Front-Namen lesbar:** „Nordfront“ und „Südfront“ sind in der Übersicht mindestens so groß wie die Tor-Schilder.

## v0.223.0 – 2026-12-07 · Jeder Bau bekommt eine Antwort
- **Sägewerk, Werkstatt und Co. antworten:** Ändert ein Bau in der Bauphase keine ♥, steigt über dem Gebäude jetzt eine graue Zahl auf: was sich sonst ändert. Zuerst die Munition, die deine Kette macht („Bolzen +60/min“), sonst die Zeit, in der Türme leer stehen („−6 % leer“). Dieselbe Zahl steht kurz in der Wellen-Vorschau. Ändert sich ♥, bleibt es beim grünen „+5 ♥“.

## v0.222.6 – 2026-12-07 · Ein Bolzen-Rat nur, wenn er ♥ rettet
- **Wellen-Vorschau:** Bevor die Vorschau „Zu wenig Bolzen: +3 Sägewerke“ sagt, rechnet sie den Bau in einem Probelauf nach. Rettet er kein ♥, sagt sie „Mehr Bolzen allein rettet kein ♥“ und nennt den nächsten Schritt: das Depot oder HQ, das zu langsam liefert, ein Depot nahe den Türmen, oder „Türme zu schwach“. Der Knopf führt zu diesem Schritt.
- **Niederlage:** Das Endfenster nennt denselben Schritt wie die Vorschau vor der Welle, nicht wieder die Sägewerke.
- Der Rat springt nicht mehr hin und her, während die Vorschau in der Bauphase neu rechnet.

## v0.222.5 – 2026-12-07 · Hält die Welle, sagt die Vorschau „✓ hält“
- **Wellen-Vorschau:** Kostet die nächste Welle kein ♥, steht oben „Prognose: ✓ hält“ – auch wenn Türme kurz leer laufen. Darunter steht eine kleine Zeile: „Bolzen 4 % der Zeit leer · kostet kein ♥“. Vorher stand dort „Prognose: 4 % leer“ mit einem Bau-Rat, der nichts änderte.
- **Kein Rat ohne Wirkung:** Hält die Welle ohne Verlust, schlägt die Vorschau keinen Bau vor. Du entscheidest selbst, wofür du dein Gold ausgibst.
- **Tipp in der ersten Partie:** „Deinen Türmen fehlt Munition“ kommt nur noch, wenn die Welle wirklich ♥ kostet, weil Munition fehlt. Sind die Türme zu schwach, nennt der Tipp mehr Türme und Ausbauten.

## v0.222.4 – 2026-12-07 · Der Weg zurück Depot für Depot
- **Eisgang (und jede Karte mit Netz-Lücke):** Wählst du „Brücken-Weg“ oder „Depot-Weg“, steht nach jedem gebauten Depot sofort das nächste als Vorschau da. Du tippst nur noch ✓, bis der Weg steht – vorher musstest du die Marken ab dem zweiten Depot selbst suchen. Reicht dein Gold nicht mehr, endet die Kette.
- **Meilensteine im Endlos-Spiel:** Jede Wahl hat jetzt ein gezeichnetes Bild wie die Bauleiste (Herz, Depot, Boss, Mine, Münze, Schicht) statt eines kleinen Zeichens. Alle Karten sind gleich hoch. „Feldlazarett“ sagt kürzer: „+1 Leben je 5 Endlos-Wellen“.

## v0.222.3 – 2026-12-07 · Das Tutorial endet mit einem Signal
- **Letzter Schritt:** Am Ende des Tutorials blinken alle zehn Signallampen einmal gemeinsam auf, dann schließt die Karte. So siehst du ohne Text: geschafft.
- **Neue Gebäude zeigen, wo sie stehen:** Öffnet eine Lernkarte ein neues Gebäude (z. B. „Neu: Labor und Forschung“), umrahmen die Messing-Ecken des Tutorials seinen Knopf in der Bauleiste, solange die Karte offen ist.
- **Kleinere Tutorial-Karte:** Jede Karte ist höchstens 330 × 190 Pixel groß und deckt weniger von der Karte. Drei Texte sind kürzer (Armbrust, Träger, Depot), in Deutsch und Englisch.

## v0.222.2 – 2026-12-07 · Das Labor kommt, wenn du es brauchst
- **Kohlental:** Die Lernkarte „Neu: Labor und Forschung“ kommt jetzt nach Welle 5 statt nach Welle 2. Am Anfang baust du Armbrüste und Depots, danach kommt jede Welle eine neue Karte: Veteranen (3), Turm-Ausbau (4), Labor (5), Verbund (6). Die Karte sagt dir, warum die Forschung jetzt zählt: Ab Welle 8 kommen Panzerkäfer.
- **Balance:** Weil die Forschung später kommt, wachsen die Gegner auf Kohlental bis Welle 12 nur noch auf das 1,14-Fache (vorher 1,15). Ein guter Aufbau mit Labor hält die Karte wie bisher ohne Verlust.

## v0.222.1 – 2026-12-07 · Vorschau und Niederlage sagen dasselbe
- **Eine Ursache:** Vorher sagte die Vorschau auf Kohlental vor Welle 10 „✗ Bolzen fehlen“, das Endfenster nach der Niederlage aber „Türme zu schwach“. Jetzt gilt für beide dieselbe Regel: Die Munition ist erst die Ursache, wenn die Türme mehr als 30 % der Zeit leer stehen oder mehr als ein Drittel der Türme leer ist. Sonst sagt die Vorschau „✗ Türme zu schwach“ und darunter „Bolzen: nur 10 % der Zeit leer“.

## v0.222.0 – 2026-12-07 · Dein Bau zählt
- **Die Prognose antwortet auf deinen Bau:** Baust du in der Bauphase einen Turm, baust du aus oder forschst du, rechnet die Vorschau die nächste Welle neu. Ändert sich das Ergebnis, steigt über dem Gebäude eine Zahl auf: „+5 ♥“ in Grün, „−2 ♥“ in Rot, dazu „Welle hält“ oder „Partie gerettet“. Neben der Prognose steht die Zahl 5 Sekunden lang. So probierst du selbst aus, was hilft.
- **Normal und Eisern: Du entscheidest, wohin das Gold geht.** Die Vorschau sagt nur noch, was dein Gold kann („Dein Gold kann die Welle halten“), nicht mehr, welche Türme du ausbauen sollst. Auf Leicht bleibt der Plan mit „Turm ›“. Nach einer Niederlage nennt das Endfenster den Plan wie bisher.

## v0.221.3 – 2026-12-07 · Die Notiz kennt deine Partie
- **Tagesbefehl:** Nach einem Versuch steht im Telegramm unter der Werkmeister-Notiz auch deine eigene teuerste Welle: „Dich kostete Welle 4 am meisten: −3 ♥ · STOP“. So siehst du, ob du an derselben Stelle wie der Werkmeister scheiterst oder woanders.

## v0.221.2 – 2026-12-07 · Die ★-Frage sagt eine Zahl
- **Eine Zahl für „ohne ★“ (Frostsee):** Vor einer Luft-Welle fragt die Vorschau „★ Flakwerk?“. Vorher standen dort zwei verschiedene Zahlen für denselben Fall („3 von 17 ♥“ in der Prognose, „ohne ★ 2 ♥“ in der Frage). Jetzt gilt die Prognose, und die Frage sagt nur noch, was ★ rettet: „★ rettet bis Welle 9: +14 ♥“.
- **„★ geben“ bestätigt in ♥:** Die Meldung nach dem Tipp sagt „★ Vorrang: Flakwerk zuerst · ★ rettet bis Welle 9: +14 ♥“.
- **Kein ★ ohne Wirkung:** Die Schmelze hat keinen ★-Schalter mehr. Kein anderes Werk nimmt ihr Erz, also änderte ★ dort nichts.
- **Feldzug:** Der Lieferzug hält vor dem Namen der neuen Karte, nicht mehr darauf („Bras⊕oast“).
- **Meldungen:** Zahl und Einheit bleiben in einer Zeile („+10 %“, „17 ♥“, „12 s“).

## v0.221.1 – 2026-12-07 · Dein Sieg bleibt sichtbar
- **Sieg auf Leicht steht im Feldzug:** Nach dem ersten Sieg auf Leicht öffnet „Weiter“ den Feldzug auf Normal. Vorher stand dort die gewonnene Karte mit ☆☆☆ und „★ 0 / 45“ – der Sieg schien weg. Jetzt leuchtet die Karte als gewonnen, ihre Sterne stehen blass mit „L“ darunter, die Karte unten sagt „★★☆ auf Leicht“ und oben rechts steht „★ 2 / 45 · Leicht“, bis du auf Normal Sterne hast.
- **Überall dieselbe nächste Karte:** Hauptmenü, Endfenster und Feldzug nennen jetzt dieselbe Karte – die neueste offene Front. Vorher zeigte das Menü nach dem Neuladen wieder „Kohlental · Normal“, weil schon das Öffnen des Feldzugs als Wahl eines Grades zählte. Nur ein Tipp auf Leicht, Normal oder Eisern wählt jetzt den Grad.

## v0.221.0 – 2026-12-07 · Vorrang und Frost sieht man am Werk
- **★ Vorrang am Gebäude (ART K1):** Ein Werk mit Vorrang trägt oben links ein großes Abzeichen (dunkle Scheibe, goldener Stern) und einen goldenen Rahmen. Vorher war es ein kleiner ★ an der Ecke, den man suchen musste. Beim Umschalten springt das Abzeichen kurz auf, und ein Lichtpunkt fährt vom Lieferanten (z. B. der Schmelze) zum Werk. Verliert ein Werk den Vorrang, schrumpft das Abzeichen weg.
- **Frost an der Schmelze (ART K2, Frostsee):** Die Schmelze im Frost hat Reif auf den Dachzähnen, ein Schneeband am Fuß und drei Eiszapfen. Ihr Rauch kommt seltener und steht träge über dem Schornstein. So sieht man ohne Panel, welches Werk langsam ist.

## v0.220.1 – 2026-12-07 · Proben sind fest, Fingerzeig frei
- **Drei Proben gehören jetzt fest zum Spiel:** Werk-Vorrang ★ im Frost (Frostsee), „Säure frisst Panzer“ (Salzküste) und die Sieg-Fahrt. Nach einem Sieg öffnet „Weiter“ immer den Feldzug mit der nächsten Karte; der Schalter dafür ist weg.
- **Fingerzeig verdeckt nichts mehr:** Das Fenster „Ein Finger ziehen / Zwei Finger spreizen“ steht jetzt über der Reiter-Zeile der Bauleiste im freien Teil der Karte. Vorher lag es 8 s lang auf „Rohstoffe · Verarbeitung · Türme · Netz“.

## v0.220.0 – 2026-12-07 · Die Läufer sind Aufzieh-Automaten
- **Neuer Läufer (ART M1):** Der häufigste Gegner ist kein roter Fleck mehr. Er hat ein dunkles Gesicht, ein Messing-Auge und oben einen Aufziehschlüssel aus Messing, der sich dreht – jeder Automat in seinem eigenen Takt. Rot bleibt nur als Rand. Eine Kolonne von 20 Läufern zeigt rund zwei Drittel weniger rote Fläche und liest sich als Uhrwerk, nicht als Perlenkette.
- **Schildträger passt dazu:** Sein Körper ist derselbe Automat, die gebogene Platte vorn bleibt.

## v0.219.2 – 2026-12-07 · Hauptmenü und Kampagne aufgeräumt
- **Hauptmenü nach einer Partie:** „Letzte Partie“ ist kein großer Knopf mehr. Eine kleine Zeile unter „Nächste Karte“ nennt das Ergebnis („Letzte Partie · Niederlage · Hafenfestung · Welle 3/15 ›“). Tippen öffnet sie wie bisher.
- **Feedback an einer Stelle:** Der Knopf steht im Hauptmenü und im Menü ☰, nicht noch einmal in den Einstellungen.
- **Kampagne, Karten-Zeile:** „Sieg: 1.420–1.800 Punkte“ steht unter dem Text der Karte, nicht mehr allein rechts. Der Rekord ist grau und kleiner.
- **Lieferung und Erschwernisse ganz lesbar:** Statt „Lieferung: Schmel…“ bricht der Knopf in zwei Zeilen um.
- **Lieferpfeil frei:** Kommt eine Lieferung von unten (z. B. Rostfluss → Eisenkessel), steht die Pfeilspitze unter Name und Sternen der Karte. Vorher lag sie auf dem Namen und war verdeckt.
- **Endfenster ohne Schild am Rand:** Das Schild „Durchbruch: …“ am Tor wartet, solange das Endfenster offen ist. Mit „Karte ansehen“ steht es wieder am Tor.

## v0.219.1 – 2026-12-07 · Das Endfenster zeigt alles
- **„Hergestellt“ zeigt alle Güter:** Bisher standen nur die 4 häufigsten da. Auf der Salzküste fehlten Salz und Säure. Jetzt stehen bis zu 8 Güter da.
- **Stern-Beschriftung lesbar:** „Sieg“, „Leben“ und „Herausforderung“ stehen auf einem dunklen Schild, 12 px statt 11 px. Ein verfehlter Stern ist blass, nicht mehr durchgestrichen.
- **Der Sieg-Stern erklärt sich:** Tippen zeigt „Karte gewonnen (Normal)“ statt nur „Sieg“.
- **Leben-Diagramm ohne Schriftsalat:** Liegen zwei Boss-Wellen nah beieinander („Boss 13“, „Boss 15“), steht nur die letzte da. Kein Etikett liegt mehr auf einem anderen.

## v0.219.0 – 2026-12-07 · Jeder Tagesbefehl ist zu schaffen
- **Keine Wand mehr im Tagesbefehl:** Ab dem 08.12. kommt nur ein Befehl, bei dem der Werkmeister mindestens 4 von 10 ♥ (Eisern) oder 8 von 20 ♥ (Normal) behält. Sonst gilt an diesem Tag die nächste Erschwernis. Beispiel: Eisenkessel · Eisern kommt mit „Teurere Depots“ (Werkmeister 6 ♥) statt mit „Schnellere Gegner“ (2 ♥). Der Befehl von heute bleibt, damit eure Codes gelten.
- **Telegramm: „Karte Eisenkessel · Schwierigkeit Eisern“** – im Englischen stand „Map Iron Cauldron · Iron“, und der Grad las sich wie ein Teil des Namens.
- **Endfenster des Tagesbefehls zählt wie du:** Statt „Werkmeister hat 4 Wellen + 2 ♥ mehr“ (bei „Welle 12 von 15“) steht dort jetzt „Werkmeister: Sieg mit 2 ♥“ oder „Jonas: bis Welle 13“.
- **Weniger Fachwörter für Neulinge:** Die Wellen-Vorschau sagt „Türme zu schwach“ statt „Feuerkraft fehlt“ und „Munition knapp“ statt „Nachschub knapp“. Nach einem Sieg heißt der Knopf „+2 Talentpunkte verteilen ›“, das Hauptmenü „2 Talentpunkte frei“ (vorher „TP“).

## v0.218.9 – 2026-12-07 · Schilder auf der Karte verdecken nichts mehr
- **Karten-Schilder liegen nie unter einem Fenster oder Knopf:** „8 Turmplätze“ an den Depot-Vorschlägen, das Schild der Depot-Vorschau und das rote „Kein Weg zum HQ – …“ rücken neben das Fenster, die Warnzeile oder die Bauleiste. Am Bildrand rücken sie ganz ins Bild („Turmplätze · 1 Wald · 2 Kohle“ war links abgeschnitten). Ist neben dem Fenster kein Platz, fehlt das Schild – das Fenster sagt dasselbe.
- **Diese Schilder liegen oben:** Sie stehen über Gebäude-Zeichen, Gegnern und Marken, auch über dem Turm-Symbol neben dem HQ (Eisgang, Welle 7). Zwei Schilder liegen nie übereinander; die Vorschau des gewählten Felds hat Vorrang.
- **Rand-Schilder über Gegnern werden durchsichtig:** Laufen Gegner unter „Anmarsch“, einem Tor-Schild oder dem roten Alarm („Front bricht“, „Gegner am Tor“), siehst du sie durch das Schild. Der Alarm wird auch über dem HQ durchsichtig. Tippen geht weiter.
- **Weniger Schilder am Rand:** „Anmarsch“ und die Steg-Namen stehen nur in den ersten 2 Wellen am Rand – danach weißt du, wo die Gegner kommen. Bringt eine Front einen Boss, steht ihr Schild wieder da. Hafenfestung zeigt so 3 statt 6 Schilder.
- Neue Prüfung `tests/sign-cover.mjs` (7 Szenen, Deutsch und Englisch): vorher 2 Befunde, jetzt 0.

## v0.218.8 – 2026-12-07 · Die Wellen-Vorschau zeigt ihr Urteil ganz
- **„✗ Munition fehlt · −14 ♥“ ist nie mehr abgeschnitten:** Ist ein Gebäude-Fenster offen, steht die Wellen-Vorschau als eine Zeile über dem Wellen-Knopf. Mit Boss-Welle war dort kein Platz, und das Urteil endete in „Munition fe…“. Jetzt steht es in einer zweiten Zeile, wenn es nicht passt.
- **Große Zahlen mit Tausender-Punkt überall:** „1.650 Gold“ statt „1650 Gold“ in jeder Zeile, auch in Endfenster, Lieferungen und Tagesbefehl (Englisch: „1,650 gold“).
- Englisch: Das Diagramm im Wellen-Bericht heißt jetzt „Gold per wave · red: lives lost“ (war noch Deutsch).

## v0.218.7 – 2026-12-07 · Knöpfe auf der Karte sind deckend
- **Durch den Wellen-Knopf scheint nichts mehr durch:** Der Knopf „Welle rufen“ war nur leicht getönt. Lag ein Gebäude mit Vorrats-Zahl darunter (zum Beispiel auf Ausgeschöpft), las man die Zahl mitten im Knopf. Jetzt hat er einen festen dunklen Grund – genauso „Netz-Ansicht“ (an), „Forschung“ (bereit) und die goldenen Haupt-Knöpfe.
- **Die Startleiste der Kampagne ist deckend:** Unter ihr scheint das Netz nicht mehr durch.

## v0.218.6 – 2026-12-07 · Kein Knopf liegt unter einem anderen
- **„Auswahl aufheben“ liegt nicht mehr auf „Forschung“:** Auf Karten mit sechs Gebäuden in der Bauleiste (zum Beispiel Bergpass) schob sich der Knopf über „Forschung“. Wenn der Platz nicht reicht, zeigt er jetzt nur das rote ✕ – er bleibt 56 px breit und gut zu treffen.
- **Das Wellen-Banner ist immer lesbar:** Rufst du Welle 1 früh, lag die Start-Meldung („★ Herausforderung: …“) auf „Welle 1 · Läufer“. Jetzt wartet die Meldung, bis das Banner weg ist, und kommt dann mit ihrer Restzeit zurück.
- Geprüft auf allen 15 Karten (Lernkarte offen, Werkzeug gewählt, Bauvorschau mit ✓, Forschungsfenster, Ausgeschöpft Welle 10): kein Knopf und kein Text liegt mehr unter einem anderen.

## v0.218.5 – 2026-12-07 · Die Boss-Leiste lässt die Karte durch
- **Unter der Boss-Leiste siehst du deine Gebäude:** Die Leiste ist jetzt halb durchsichtig, die Schrift hat einen Schatten und bleibt lesbar. Vorher deckte sie in Bosswellen (zum Beispiel Eisenkessel Welle 15) Türme und Pfad am oberen Kartenrand ganz zu.

## v0.218.4 – 2026-12-07 · „Ohne Forschung“ ist zu schaffen
- **Der Werkmeister spielt „Ohne Forschung“ richtig:** Bisher wartete er auf Forschung und Depot-Ausbau, die es in diesem Befehl nicht gibt, und baute dann nichts mehr. Jetzt lässt er Labor, Forschung und alles, was Forschung braucht, weg. Sein Ergebnis ist darum ein echtes Ziel: zum Beispiel Hafenfestung 15 ♥ (bisher verloren in Welle 14), Frostsee 17 ♥, Nordlager 14 ♥, Eisenkessel 11 ♥.
- **Kein Befehl „Ohne Forschung“ mehr, der auf Normal nicht zu gewinnen ist:** Auf Kohlental, Messingküste, Bergpass, Salzküste und Vorposten braucht die Abwehr Forschung. Dort kommt an diesem Tag die nächste Erschwernis (zum Beispiel „Kurze Bauphase“).

## v0.218.3 – 2026-12-07 · Eisern und Normal im Wechsel
- **Der Tagesbefehl wechselt jeden Tag die Schwierigkeit:** Bisher kam 90 Tage am Stück Eisern, dann 90 Tage Normal. Ein neuer Spieler hätte bis März nur Eisern bekommen. Jetzt folgt auf Eisern immer Normal. In 30 Tagen kommt jede Karte einmal auf Normal und einmal auf Eisern.
- Heute (07.12.) bleibt Eisern, deine Ergebnis-Codes von heute gelten weiter.

## v0.218.2 – 2026-12-07 · Kein Schwarz neben der Platte
- **Die Kamera bleibt auf der Karte:** Beim Ziehen, beim Zoomen und bei „Vordersten zeigen“ siehst du neben dem Kartenrand höchstens 1,5 Felder Tisch. Vorher war am Kartenrand bis zu einem Drittel des Bildschirms schwarz. Ist die Karte kleiner als der Bildschirm (weit herausgezoomt), steht sie in der Mitte.

## v0.218.1 – 2026-12-07 · Der Tagesbefehl passt aufs Blatt
- **„Zurück“ ist im Tagesbefehl immer zu sehen:** Auf 1180 × 820 lag der Knopf unter dem Fensterrand, das Fenster musste scrollen. Das Telegramm ist jetzt breiter, die kleinen Knöpfe („Ergebnis eines Mitspielers prüfen“, „Zurück“) stehen nebeneinander.
- **Der Preis des Gegenmittels steht in einer eigenen Zeile:** „Mörser braucht Erz + Kohle, ≈ 280 Gold · spare ab Welle 3“ klebt nicht mehr am „STOP“ der Warnung.
- **Lieferung zum Start mit nur einem Angebot:** Statt „Du wählst einen“ steht dort jetzt zum Beispiel „Hafenfestung liefert dir einen Bausatz für deine Eröffnung. Nimm ihn oder starte ohne.“
- Deutsch und Englisch.

## v0.218.0 – 2026-12-07 · Die Karte ist frei
- **Kein Pfad mehr unter der Bauleiste:** Die Start-Ansicht jeder Karte prüft jetzt, ob ein Pfad-Feld, ein Tor oder das HQ unter Bauleiste, Wellen-Knopf, Wellen-Vorschau, Netz-Ansicht oder der oberen Leiste liegt. Wenn ja, verschiebt sich die Kamera ein Stück oder zoomt ein wenig. Vorher lagen auf 9 von 15 Karten bis zu 17 Pfad-Felder verdeckt (Rostfluss, Eisgang, Gletscher, Polarnacht), jetzt auf keiner (1180 × 820 und 1366 × 1024).
- **Die Kamera zeigt kein Schwarz neben der Platte:** Die Start-Ansicht zeigt höchstens 1,5 Felder Tisch neben dem Kartenrand.
- **Weiterspielen zeigt die Karte richtig:** Nach dem Laden stand die Kamera bisher auf dem rohen Kartenpunkt mit Zoom 1 (Frostsee: Boss und Käfer liefen unter Gold und Leben). Jetzt gleitet sie kurz auf die freie Start-Ansicht.

## v0.217.0 – 2026-12-07 · Jede Zeile sagt, was es kostet
- **Das Telegramm nennt den Preis des Gegenmittels:** Kommt auf einer Gastkarte ein Gegner früher als gewohnt, steht jetzt dabei, was die Abwehr kostet und ab wann du sparen solltest. Beispiel Rostfluss: „Mörser braucht Erz + Kohle, ≈ 280 Gold · spare ab Welle 2“.
- **Jede Lieferung zum Start nennt ihren Wert:** nicht nur die Holzkette. Eine Weiche gratis zählt ihren Preis in FP („Wert 100 FP“), das Labor mit Akte „Wert 60 Gold + 80 FP“.
- **Forschung:** Eine erfüllte Bedingung zeigt „✓ Fließband“ statt „Braucht: Fließband oder …“. Die geschlossene Seite einer Weiche nennt, was du gewählt hast („Weiche: „Fließband“ gewählt“).
- **Lernkarten und Tipps passen zur Lage:** Der Wald-Tipp nennt im Winter „die Felder mit verschneiten Kiefern“ und trennt den Ort mit Doppelpunkt („… Kiefern: klein am HQ, groß beim Vorposten“). Die Saboteur-Karte verspricht den violetten Ring nur, wenn eine Verbindung nahe am Pfad liegt. Die Warnung „Saboteure in Welle 11“ nennt jetzt das Ziel „Netz“.
- **Ein Name je Ding:** Der Bildschirm heißt wie der Menü-Knopf „Kampagne“. Englisch heißt das Ereignis auf Eisgang überall „Thaw“.
- Deutsch und Englisch.

## v0.216.1 – 2026-12-07 · Knöpfe bleiben frei
- **„Zurück zum Spiel“ ist in der Forschung immer zu sehen:** Ist der Forschungsbaum höher als der Bildschirm (z. B. Hafenfestung auf 1180 × 820), bleibt der Knopf fest am unteren Rand des Fensters. Der Baum scrollt darunter durch.
- **Der Wellen-Knopf deckt den Labor-Knopf nicht mehr:** Mit vielen Bau-Knöpfen (Bergpass) war „8 Gegner übrig · Vordersten zeigen ›“ in einer Zeile so breit, dass er über dem Labor lag. Wird es eng, stehen die beiden Teile jetzt in zwei Zeilen.
- Deutsch und Englisch.

## v0.216.0 – 2026-12-07 · Die erste Partie ohne Stolpern
- **Kein „Gebaut: Armbrust“ mehr:** Dein Blick ist beim neuen Gebäude, das reicht als Bestätigung. Der Platz unter der Zielleiste bleibt frei für die Meldungen, die zählen (Stern in Gefahr, Front bricht). Nur ein neuer Verbund meldet sich weiter mit seinem Bonus.
- **„Überspringen“ fragt einmal nach:** Im Tutorial heißt der Knopf nach dem ersten Tippen „Wirklich? Nochmal tippen“. Erst der zweite Tipp innerhalb von 3 Sekunden beendet das Tutorial. Ein versehentlicher Tipp lässt dich nicht mehr ohne Aufgabe vor der Karte stehen.
- **Das ⚠ in Welle 1 ist erklärt:** Die Tutorial-Karte sagt jetzt: „Ein ⚠ heißt: Bolzen werden knapp.“
- **Weniger Fachwörter:** Der Wellen-Knopf sagt „wartet auf dich“ statt „Countdown steht“. Der Forschungs-Knopf zeigt „FP“ erst, wenn du Forschungspunkte hast.
- **Die Sperre sagt, ob sie lohnt:** Sperrst du eine Verbindung, kommt das Urteil zuerst: „entlastet HQ 100 % → 70 %“ oder „lohnt nicht: kein Depot wird frei · Umweg +1 Depot“.
- Deutsch und Englisch.

## v0.215.0 – 2026-12-07 · Das Wellen-Banner bleibt lesbar
- **Rufbonus im Banner:** Rufst du eine Welle früh, steht der Bonus jetzt im Wellen-Banner: „Welle 1 · Läufer · +75 Gold fürs frühe Rufen“. Vorher lag eine Meldung „Rufbonus: +75 Gold“ genau über dem Banner, und du hast nicht gesehen, welche Welle kommt. Das Wort „Rufbonus“ erklärt sich jetzt selbst.
- **Keine veraltete Tempo-Meldung mehr:** „Bauphase läuft mit 1×“ verschwindet, sobald die Welle startet. Vorher kam sie mitten in der Welle zurück, obwohl die Welle schon wieder mit 3× lief.
- Deutsch und Englisch.

## v0.214.0 – 2026-12-07 · Karte ziehen und zoomen
- **Ab Karte 2 zeigt ein Fingerzeig die Gesten:** Die Karten ab Messingküste sind größer als der Bildschirm, darum startet die Kamera weit herausgezoomt. Beim ersten Start einer solchen Karte zeigt ein Feld über der Bauleiste: „Ein Finger ziehen: Karte verschieben“ und „Zwei Finger spreizen: zoomen“, mit kleinen Fingern, die es vormachen.
- Der Fingerzeig kommt nur einmal. Er geht weg, sobald du die Karte ziehst oder zoomst, sonst nach 8 Sekunden. Hast du schon einmal gezogen oder gezoomt, kommt er nie. Er liegt nicht über Menü, Lernkarte oder Fenster und fängt keine Taps ab.
- Deutsch und Englisch.

## v0.213.0 – 2026-12-07 · Dein Gold hält die Welle
- **Welle 10 auf Kohlental ist keine Wand mehr:** Vor einer Welle, die dich Leben kostet, rechnet die Vorschau jetzt aus, was dein freies Gold als Turm-Ausbauten bringt. Sie zeigt zum Beispiel „Dein Gold hält die Welle · 16 Ausbauten an 4 Türmen (520 Gold) · dann ohne Verlust“. Gemessen: 11 Armbrüste ohne Ausbau verlieren auf Normal die Partie, mit demselben Gold als Ausbauten hält die Welle.
- **Ein Tap auf „Turm ›“** zeigt den Turm, der zuerst ausgebaut werden soll. Sein Fenster zeigt die Ausbau-Knöpfe.
- Die Vorschau probiert zwei Wege (das Gold auf die stärksten Türme oder verteilt) und zeigt den besseren. Sie zeigt den Plan nur, wenn er mindestens die Hälfte der verlorenen Leben rettet oder die Niederlage verhindert. Auf Leicht ist der Plan dann der eine Rat; der Bau-Schritt steht hinter „Details“.
- **Niederlage und Vorschau sagen dasselbe:** Verlierst du eine Welle, obwohl die Vorschau „Dein Gold hält die Welle“ gezeigt hat und das Gold noch da war, nennt das Endfenster denselben Plan mit denselben Zahlen.
- Deutsch und Englisch.

## v0.212.0 – 2026-12-06 · Eine Meldung zur Zeit
- **Alle Meldungen an einem Platz:** Meldungen stehen jetzt oben in der Mitte unter der Zielleiste, wo auch Tipp und Wellen-Banner stehen – nicht mehr mitten auf der Karte. Sie haben denselben Messingrahmen wie der Tipp. Lebt ein Boss, steht die Meldung unter seiner Leiste.
- **Nacheinander statt übereinander:** Meldet das Spiel etwas von selbst (Rang, Saboteur, Feld leer, Welle geschafft), wartet die nächste Meldung, bis die erste fertig ist. Während eine Lernkarte, das Wellen-Banner oder die Boss-Karte offen ist, warten diese Meldungen auch.
- **Deine Taps zuerst:** Die Antwort auf deinen Tap („Gebaut“, „Außerhalb des Netzes“) steht sofort da. Eine unterbrochene Meldung kommt danach mit ihrer restlichen Zeit zurück.
- Während eine Meldung steht, wartet der Tipp und kommt danach wieder.
- **Erste Partie ohne Herausforderungs-Meldung:** Die Herausforderung meldet sich ab deiner zweiten Partie. Der Stern in der Zielleiste zeigt sie weiter.
- Der Hinweis zum Bau-Tempo (2× und 3× nur in den Wellen) kommt nicht mehr, solange eine Lernkarte offen ist.
- Leistung geprüft (`scripts/perf-sl.mjs`): Die Spiel-Logik kostet auf Eisenkessel Endlos W18 unter 2 % der Bildzeit; der Rest ist das Malen des Geländes, das auf dem iPad die Grafikkarte übernimmt.

## v0.211.3 – 2026-12-06 · Kleine Stolpersteine weg
- **Telegramm:** „· STOP“ steht immer in derselben Zeile wie das letzte Wort, auch in der Zeile „Zu schlagen … = 2 Wellen mehr · STOP“.
- **Gegenmittel klar benannt:** Statt „baue Mörser oder „Durchschlag““ steht jetzt „baue Mörser oder Armbrust „Durchschlag““ – „Durchschlag“ ist ein Ausbau der Armbrust, kein Gebäude.
- **Zahlen mit Tausender-Punkt:** „du hattest 1.650 Gold übrig“ im Endfenster, in der Durchbruch-Zeile und in den Gold-Tipps.
- **Englisch:** „1 enemy left“ statt „1 enemies left“; Lieferungen schreiben Waren klein („+40 iron in the HQ“).
- **Feldzug:** Das Fenster „Lieferung zum Start“ hat jetzt einen Knopf „Zurück“. Deine alte Wahl bleibt.
- Die Politur-Liste ist halbiert (118 → 58 Zeilen) und nach Wirkung für den Spieler sortiert; das Backlog „Jetzt“ hat 6 statt 62 Zeilen.

## v0.211.2 – 2026-12-06 · Englisch ohne Lücke
- **Englisch:** Nach einem Sieg in Kapitel I nennt der Knopf „Next“ die Idee der nächsten Karte jetzt auf Englisch („New: 2 jetties, mortar and flamethrower“, „New: River and bridges“ …). Bisher stand dort für Messingküste, Kupferschlucht, Rostfluss und Eisenkessel ein deutscher Satz.
- Geprüft: alle Texte der Versionen v0.194–v0.211 (Tafel, Telegramm, Gastkarte, ★-Preis, Dauerforschung) haben einen englischen Text. Ein neuer Test durchsucht jetzt jeden Text der Spiel-Einstellungen auf Englisch nach deutschen Wörtern.

## v0.211.1 – 2026-12-06 · Endlos ruckelt nicht mehr
- **Flüssiges Bild auch mit vielen Gebäuden:** Das Licht deines Netzes (Glanz, Dämmerung, Raster) liegt jetzt als ein fertiges Bild auf dem Gelände, statt in jedem Bild bis zu siebenmal neu gemalt zu werden. Hallen, Rohstoff-Platten und Turmsockel werden einmal gezeichnet und dann nur noch kopiert. Gebäude und Gegner außerhalb des Bildschirms werden nicht gemalt.
- So sieht das Spiel gleich aus, läuft aber deutlich leichter. Messung (`scripts/perf-sl.mjs`, 1180 × 820): bei Bildschärfe 1 und normaler CPU Eisenkessel Endlos W18 p95 **33 → 17 ms**, Messingküste und Polarnacht **33 → 17 ms**; bei Bildschärfe 2 und 4-fach gebremster CPU W18 p95 **417 → 117 ms** (14 → 53 Bilder in 5 s).
- Zeichenbefehle je Bild auf Eisenkessel W18: ≈ 1.090 → ≈ 710. Während du mit zwei Fingern zoomst, malt das Spiel wie bisher; sobald die Ansicht steht, nimmt es wieder die fertigen Bilder.

## v0.211.0 – 2026-12-06 · Der Fluss hat Tiefe
- **Rostfluss und Eisgang nach dem Eisbruch:** Der Fluss hat jetzt eine dunkle Rinne in der Mitte und hellere Ränder am Ufer. Statt der „~“-Zeichen zeigt je Feld ein feiner Strömungsstrich, wohin das Wasser fließt.
- Damit ist das Gelände-Paket „Wasser, Eis und Gletscher“ fertig: Ein Blick genügt für Fluss, Küste und Gletscher.

## v0.210.0 – 2026-12-06 · Der Gletscher ist Eis
- **Gletscher (Karte 13) als Eiszunge:** Statt einer blassen Fläche mit Strichen liegt jetzt eine blaugraue Eiszunge auf der Karte. Flache Fließbögen zeigen, wohin das Eis fließt; an beiden Rändern liegt Geröll (Seitenmoräne), dort reißen kurze Spalten. Nur wo die Zunge im Tal endet, liegt ein Schneesaum.
- Das warme Licht deines Netzes färbt den Gletscher nur schwach: Er bleibt auch im Licht blau und sieht nicht mehr aus wie ein Bretterboden.

## v0.209.0 – 2026-12-06 · Ufer sind gewachsen
- **Weiche Ufer auf allen Karten mit Wasser:** Fluss, Meer und Eis haben keine Lineal-Kanten mehr. Das Land greift in sanften Bögen ins Wasser, dazu ein schmaler Saum (Schlamm im Kohlerevier, Kies an der Küste, Schnee im Winter) und eine helle Gischt- bzw. Schneelinie auf der Wasserseite.
- Die Brandung an der Küste läuft jetzt die Bögen entlang statt als gerade Linie. Brücke, Furt, Steg und Kaimauer bleiben gerade: Sie sind Bauwerke.
- Der zugefrorene See auf dem Gletscher hat keinen hellen Rahmen mehr.

## v0.208.0 – 2026-12-06 · Gastkarte: Das Telegramm warnt vor der Überraschung
- **Tagesbefehl auf einer Gastkarte:** Das Telegramm nennt jetzt die Gegner, die auf dieser Karte früher kommen, als du sie kennst – mit Welle und Gegenmittel. Beispiel Rostfluss für einen neuen Spieler: „Welle 5: Panzerkäfer · sonst erst ab Welle 8 · baue Mörser oder „Durchschlag““. Gegner, die du noch nie hattest, heißen „neu für dich“. Höchstens 2 Zeilen.
- So weißt du vor dem Start, wofür du Gold sparst, statt in Welle 5 die halben Leben zu verlieren.

## v0.207.2 – 2026-12-06 · Tagesbefehl endet mit seinem Ergebnis
- **Fehler behoben:** Nach einem Sieg im Tagesbefehl bot das Endfenster „Endlos“ an. Die Endlos-Punkte zählten aber weder für die Tafel noch für den Rekord. Jetzt endet der Tagesbefehl mit seinem Ergebnis: Das Endfenster zeigt die Punkte für die Tafel, ohne „Endlos“. Endlos gibt es weiter nach jedem Sieg im Feldzug.

## v0.207.1 – 2026-12-06 · Kein alter Hinweis über dem Endfenster
- **Fehler behoben:** Der Hinweis „★ Leben-Stern verloren“ lag nach einer Niederlage über dem Endfenster und kam nach „Zum Hauptmenü“ über Hauptmenü und Telegramm zurück. Jetzt schließt jeder Hinweis der Partie, wenn das Endfenster aufgeht.
- Der kopierte Text des Tagesbefehls schreibt die Punkte wie das Telegramm („1.820 Punkte“). Englisch: Der Vergleich schreibt „Points“ groß wie „Wave“.

## v0.207.0 – 2026-12-06 · Tagesbefehl: wirklich dieselbe Karte für alle
- **Der Tagesbefehl gilt jetzt für alle gleich:** Ist die Karte des Tages bei dir noch nicht frei, spielst du sie als **Gastkarte**. Bisher bekam ein neuer Spieler stattdessen Kohlental – dann passte sein Code nicht zur Tafel seiner Mitspieler.
- Das Telegramm sagt „Gastkarte · zählt nicht für den Feldzug“. Nach dem Sieg zeigt das Endfenster die Sterne der Partie („Gastkarte: 3 von 3 Sternen, sie zählen nur für den Tagesbefehl“). Sterne, Rekord und Freischaltung im Feldzug bleiben, wie sie sind.
- Der Werkmeister steht auch auf der Tafel jeder Gastkarte.

## v0.206.0 – 2026-12-06 · Tagesbefehl: Der Werkmeister steht auf jeder Tafel
- **Auch allein hast du jetzt ein Ziel:** Auf jeder Tafel steht der Werkmeister ⚙ – der Hauptbot des Studios hat den Befehl des Tages gespielt. Das Telegramm sagt „Zu schlagen: Werkmeister mit 2.028 Punkten“, das Endfenster „Tafel heute: Platz 1 von 2“.
- **Werkmeister-Notiz:** Das Telegramm nennt die Wellen, die den Werkmeister die meisten ♥ kosten („Welle 10 kostet die meisten ♥“). So weißt du vor dem Start, wo der Befehl schwer wird.
- Bei Gleichstand stehst du über dem Werkmeister. Er zählt nur auf der Tafel, nie als Mitspieler.
- „Serie: 1 Tag“ statt „1 Tage“ (auch Englisch).

## v0.205.0 – 2026-12-06 · Tagesbefehl: Der Abstand in Spielsprache
- **Der Vergleich sagt jetzt, was der Abstand bedeutet:** „Jonas liegt 78 Punkte vorn = 3 ♥ mehr.“ oder „= 1 Welle mehr“. Bei Sieg gegen Niederlage: „= 2 Wellen + 2 ♥ mehr“. So weißt du beim nächsten Versuch, worauf du achten musst.
- **Telegramm:** Hast du heute ein Ergebnis, steht der Abstand auch im Ziel: „Zu schlagen: Jonas mit 2.132 Punkten = 3 ♥ mehr“.
- **Endfenster:** Unter „Tafel heute: Platz 2 von 3“ steht, wer vorn liegt und wie viel er mehr hat.

## v0.204.1 – 2026-12-06 · Tafel nimmt nur mögliche Ergebnisse
- **Die Tafel prüft jetzt, ob ein Ergebnis zum Befehl passt.** Welle, ♥, ★ und Punkte müssen zu Karte, Schwierigkeit und Regel des Tages passen. Ein Sieg hält alle Wellen, eine Niederlage endet mit 0 ♥. Sonst sagt das Spiel: „Dieser Code passt nicht zum Befehl.“ Der Code kommt dann nicht auf die Tafel.
- Gespeicherte Zeilen, die nicht passen, verschwinden von der Tafel.

## v0.204.0 – 2026-12-06 · Tagesbefehl: Tafel und Vergleich mit Mitspielern
- **„Ergebnis kopieren“ schickt jetzt einen Link mit.** Tippt ein Mitspieler auf den Link, öffnet das Spiel die Prüfung mit deinem Code. Ein Server ist nicht nötig.
- **Neuer Knopf „Ergebnis eines Mitspielers prüfen“ im Tagesbefehl:** Setze die ganze Nachricht ein, gib einen Namen ein (optional) und tippe „Prüfen“. Das Spiel prüft den Code und zeigt den Vergleich: Punkte, Welle, ♥ und ★ nebeneinander, der bessere Wert in Gold, darunter „Du liegst 80 Punkte vorn“ oder wer vorn liegt.
- **Tafel heute auf dem Telegramm:** Alle geprüften Ergebnisse des heutigen Befehls stehen mit Platz, Welle, ♥ und Punkten auf dem Telegramm. Deine Zeile ist Messing. Bis zu 8 Mitspieler, am nächsten Tag beginnt eine neue Tafel.
- **„Zu schlagen: Jonas mit 2.140 Punkten“:** Bist du nicht auf Platz 1, nennt das Telegramm das Ziel. Das Endfenster des Tagesbefehls zeigt deinen Platz auf der Tafel.
- Ein Code von einem anderen Tag oder einer anderen Karte (anderer Kampagnen-Stand) kommt nicht auf die Tafel. Das Spiel sagt warum.

## v0.203.0 – 2026-12-06 · Das Tutorial zeigt mit der Lampe
- **Der Fokus im Tutorial ist jetzt ein Sucher aus 4 Messing-Ecken mit warmem Licht** statt eines gestrichelten Kastens. Er atmet leicht und fährt beim nächsten Schritt zum neuen Ziel. Das Tor hat dieselben Ecken in Rot.
- **Fortschritt als Signallampen:** Statt „TUTORIAL 1/10“ zeigt die Karte eine Reihe Lampen. Erledigte Schritte leuchten, der aktuelle Schritt hat einen Ring. Daneben steht „1 / 10“.
- **Jeder erledigte Schritt rastet ein:** Die Lampe springt an, am Ziel sprühen 6 Funken.
- **Die Karte zeigt ein Zeichen zum Thema** (Gegner, Gebäude, Welle) und das Schlüsselwort in Gold, z. B. „Sägewerk“. Der Haupt-Knopf ist Messing gefüllt.

## v0.202.0 – 2026-12-06 · Felder sind Gelände, die Karte ist eine Modellplatte
- **Felder haben keine Quadrate mehr:** Wald, Erz, Kohle, Kupfer und Öl liegen als weiche Flächen mit runder Kante auf der Karte. Ein Wald ist eine zusammenhängende Fläche.
- **Wald ist ein Blätterdach:** Im Kohlerevier stehen 2 bis 4 Laubbäume je Feld mit Licht und Schatten, an der Küste und im Gebirge Kiefern. Im Winter bleiben die verschneiten Kiefern.
- **Rohstoffe sehen aus wie Gelände:** Erz und Kupfer als Geröll mit Erzfleck, Kohle als glänzende Brocken, Öl als dunkle Lachen. Halden stehen nie neben einem Kohlefeld.
- **Die Karte liegt als Modellplatte auf einem Holztisch:** Holzkante mit Messing-Leiste, Schatten, vier Messing-Winkel an den Ecken. In der Kampagne trägt die Unterkante ein Messing-Schild mit Kapitel und Karte (z. B. „II · SALZKÜSTE“). Wenn du herauszoomst, siehst du Tisch statt Schwarz.

## v0.201.1 – 2026-12-06 · „Höchste Stufe“ passt ins Turm-Panel
- **Ist ein Pfad mit dem Meisterstück voll ausgebaut, steht „Höchste Stufe“ jetzt ganz im Panel.** Bisher lief der Text rechts aus dem Panel („Höchste S…“).

## v0.201.0 – 2026-12-06 · Die ★-Frage nennt ihren Preis (Probe Frostsee)
- **Unter der Frage „Luft-Welle: ★ Flakwerk?“ steht jetzt, was ★ an den Türmen ändert:** zum Beispiel „Mit ★: Flak leer 1 → 0 · Preis: keiner“.
- **Wird ein anderer Turm durch ★ leer, steht er rot dabei:** zum Beispiel „Mörser leer 0 → 2“. So wägst du Luft gegen Boden ab.
- Als „leer“ zählt ein Turm, der im Probelauf 20 Sekunden oder länger keine Munition hat.

## v0.200.0 – 2026-12-06 · Die ★-Frage rechnet vor (Probe Frostsee)
- **Die Frage „Luft-Welle: ★ Flakwerk?“ in der Wellen-Vorschau zeigt jetzt beide Wege mit Zahlen:** zum Beispiel „Bis Welle 9: ohne ★ 2 ♥ · mit ★ 16 ♥“. Das Spiel spielt dazu beide Wahlen vorher durch.
- **Die Frage kommt jetzt eine Welle früher, wenn das nötig ist:** Vor einer Boden-Welle mit einer großen Luft-Welle danach fragt sie „Welle 14 ist eine Luft-Welle: ★ Flakwerk schon jetzt?“. Das Flakwerk braucht Zeit, bis die Flak voll ist.
- **Bringt ★ nichts, fragt die Vorschau nicht.** Zum Beispiel ohne Flak-Turm oder wenn das richtige Werk schon zuerst dran ist.

## v0.199.1 – 2026-12-06 · Meilenstein-Preise ohne doppeltes Minus
- **„Kriegsanleihe“ und „Lange Schicht“ lesen sich jetzt klar:** „− Gold am Wellenende 30 % weniger“ statt „− Gold am Wellenende −30 %“ (auch auf Englisch).

## v0.199.0 – 2026-12-06 · Das Endlos-Ende zeigt deinen Weg
- **Das Endfenster im Endlos nennt jetzt deine Meilensteine**, mit Zeichen: zum Beispiel „♥ Feldlazarett · ● Kriegsanleihe“. Ohne Wahl steht dort „keine“.
- **Darunter steht deine Dauerforschung mit Stufe:** zum Beispiel „Turmschaden Stufe 2 · Förderung Stufe 1“.
- So siehst du nach der Partie, womit du so weit gekommen bist, und kannst beim nächsten Mal anders wählen.

## v0.198.0 – 2026-12-06 · Du siehst, was die Säure öffnet (Probe Salzküste)
- **Am geätzten Panzerkäfer steht jetzt ein grünes Schild „−3“.** Es zeigt: Dieser Gegner hat 3 Panzerung weniger, solange die Säure wirkt. Jeder Turm trifft ihn jetzt härter.
- **Das Endfenster zählt die Arbeit der Säure:** „Säure öffnete 38 Panzer (−3) · +475 Schaden der anderen Türme · 38 davon besiegt“. Diese Käfer fielen bisher nur der Armbrust zu.
- Nur auf der Salzküste (Probe „Säure frisst Panzer“). Die Balance bleibt gleich.

## v0.197.0 – 2026-12-06 · Dauerforschung spürst du
- **Jede Stufe der Dauerforschung bringt jetzt 10 % statt 5 %** (Förderung, Umschlag, Turmschaden im Endlos). Eine Stufe ist ein Schritt, den du in der nächsten Welle merkst.
- **Dafür steigt der Preis je Stufe stärker:** 120 → 192 → 307 FP statt 120 → 162 → 219 FP.
- **Die Karte zeigt die ganze Wirkung:** „Gesamt: +10 % → +21 %“ steht vor dem Kauf, darunter die Zahl am Turm (zum Beispiel „Schaden Armbrust 7,7 → 8,47“).
- Testplan im Endlos mit Dauerforschung: Eisenkessel Welle 35 → 45, Hafenfestung 42 → 48, Vorposten 44 → 46.

## v0.196.2 – 2026-12-06 · Jedes Kapitel endet mit seiner schwersten Karte
- **Kapitel I und II steigen jetzt von Karte zu Karte an.** Das Finale ist die schwerste Karte des Kapitels, nicht mehr eine Karte in der Mitte.
- **Eisenkessel (Finale Kapitel I) ist etwas schwerer:** Gegner haben 1 % mehr Leben. Der Testplan verliert jetzt 4 Leben statt 1.
- **Kupferschlucht ist etwas schwerer:** Gegner haben 3 % mehr Leben. Sie ist nicht mehr leichter als die Messingküste davor.
- **Ausgeschöpft ist etwas leichter:** Gegner haben 3 % weniger Leben. Die Karte war die knappste von Kapitel II.
- **Hafenfestung (Finale Kapitel II) ist schwerer:** Gegner haben 5 % mehr Leben. Bisher hielt der Testplan dort fast jede Stärke der Gegner.
- Die Salzküste bleibt, wie sie ist: Mit Säurewerfern vor den Armbrüsten verlierst du dort kein Leben. Ohne Säure verlierst du 5.
- Auf Eisern bleibt jede Karte gewinnbar.

## v0.196.1 – 2026-12-06 · Geätzte Käfer sieht man
- **Gepanzerte Gegner liegen jetzt über den Läufern:** Panzerkäfer, Luftschiffe und Bosse verschwinden nicht mehr unter roten Läufern.
- **Der grüne Ring „geätzt“ liegt über allen Gegnern** (Salzküste). Du siehst auf einen Blick, welcher Käfer seine Panzerung verloren hat.

## v0.196.0 – 2026-12-06 · Der Tagesbefehl kommt als Telegramm
- **Das Tagesbefehl-Fenster ist ein Telegramm:** helles Papier, Schreibmaschinen-Zeilen mit „STOP“, oben rechts ein roter Stempel mit dem Datum.
- **Die Erschwernisse des Tages sind Messing-Medaillons** mit ihrem Zeichen, ihrem Namen und ihrem Faktor (zum Beispiel „×1,3“).
- **Vor dem Start steht, was ein Sieg bringt:** „Sieg bringt 1.846–2.080 Punkte · STOP“. Nach einem Versuch steht dort „Dein Bestes heute: … Punkte“.

## v0.195.0 – 2026-12-06 · Rekorde in Punkten
- **Jede Karte merkt sich deine besten Punkte**, je Schwierigkeit. Im Feldzug steht auf der Karte zum Beispiel „Sieg: 1.520–1.900 Punkte · Rekord: 1.880 Punkte (Sieg mit 19 Leben)“.
- **Ein neuer Rekord rastet auf dem Ende-Bildschirm ein:** Nach den Sternen erscheint neben den Punkten der Stempel „★ Neuer Rekord · vorher 1.600“. Ohne neuen Rekord steht dort klein „Rekord 1.880“.
- Im Endlos zählt der Rekord aus der Zeit vor der Partie. So siehst du am Ende, ob die lange Schicht sich gelohnt hat.
- Deine alten Rekorde bleiben gültig: Sie bekommen Punkte aus Welle und Leben.

## v0.194.0 – 2026-12-06 · Punkte für jede Partie
- **Jede Partie hat jetzt Punkte:** 100 je gehaltene Welle, 20 je Leben am Ende, mal dem Faktor deiner Erschwernisse. Der Ende-Bildschirm zeigt sie groß unter dem Titel, zum Beispiel „1.740 Punkte · Erschwernisse ×1,3“. Eine verlorene Welle zählt nicht.
- **Vor dem Start siehst du, was ein Sieg bringt:** Auf der Karte im Feldzug steht „Sieg: 1.520–1.900 Punkte“ (mit 1 Leben bis mit allen Leben).
- **Erschwernisse zeigen ihren Faktor:** Jede Karte im Fenster trägt „×1,3“, der Knopf sagt „Erschwernisse: 2 · Punkte ×1,56“.
- Der Tagesbefehl rechnet mit denselben Punkten (vorher nur Wellen × 100).

## v0.193.0 – 2026-12-06 · Das Meisterstück glänzt
- **Nur das Meisterstück hat eine goldene Waffe.** Stahl und Eisen der Waffe werden Messing, Bogen und Kugel werden hell. Unter der Waffe liegt ein breiter Goldkranz mit 8 Spitzen, unter dem Turm ein warmer Schein. So findest du deine Meisterstücke auch im Pulk sofort.
- **Ohne Munition wird das Meisterstück matt:** kein Schein, der Kranz halb durchsichtig, die Waffe ohne Glanz. Du siehst, dass es doppelt so viel Munition braucht.
- Beim Kauf läuft einmal ein Goldring mit 8 Funken nach außen.

## v0.192.0 – 2026-12-06 · Endlos: Die lange Schicht
- **Im Endlos wird es Nacht.** Alle 10 Endlos-Wellen wechselt das Licht: Abend → Nacht → Tiefe Nacht → Morgengrauen. Außerhalb des Netzes wird es dunkler, die Lampen des Netzes leuchten stärker, am Bildrand liegt ein dunkler Rand. Im Morgengrauen wird es heller, oben liegt ein warmes Band, Dunst und Nebel werden dichter. Im Kapitel III schneit es in der Tiefen Nacht stärker. Ab Endlos-Welle 41 beginnt „Tag 2“.
- Der Wechsel kommt, wenn du den Meilenstein gewählt hast. Das Licht gleitet in 6 Sekunden, unter der Wellen-Leiste steht kurz „Schicht 3 · Tiefe Nacht“.
- **Phasen-Zeichen in der Wellen-Leiste:** Halbe Sonne, Sichel, Ring mit Punkt oder Sonne mit Strahlen zeigen die Schicht. Tippe auf die Leiste: Die Karte nennt die Schicht und die Welle des nächsten Wechsels.
- **Ende-Bildschirm im Endlos:** Das Kapitelbild ist so dunkel wie die erreichte Schicht. Unter dem Titel steht zum Beispiel „Tiefe Nacht erreicht“.
- Gegner, Güter, Tor-Schilder und Warnungen bleiben in jeder Schicht gleich hell. Die Netz-Ansicht zeigt die Karte ohne Schicht-Licht.

## v0.191.0 – 2026-12-06 · Frostsee: Die Wellen-Vorschau fragt nach dem ★ Vorrang
- **Kein Suchen mehr vor jeder Welle.** Will die nächste Welle das andere Werk zuerst, zeigt die Wellen-Vorschau oben eine Zeile: „Luft-Welle: ★ Flakwerk?“ oder „Boden-Welle: ★ Gießerei?“. Darunter steht, wer das Eisen jetzt bekommt. Ein Tipp gibt dem Werk ★ Vorrang, das andere Werk verliert seinen ★.
- Die Vorschau klappt bei dieser Frage einmal je Welle von selbst auf. Hat das richtige Werk schon Vorrang, bleibt die Zeile weg.
- Die Entscheidung bleibt bei dir: Die Vorschau fragt nur, sie schaltet nichts um.

## v0.190.1 – 2026-12-06 · Frostsee: Die Niederlage nennt den Vorrang
- **Die Niederlage nennt jetzt die echte Ursache.** Bisher stand nach einer Niederlage auf dem Frostsee oft „Deine Türme hatten Munition“ und „Baue Flak“, obwohl alle Flak leer war. Jetzt steht dort: „Durchbruch: Flakwerk ohne Eisen. 2 von 2 Flak waren in Welle 10 leer. Das Flakwerk bekam zu wenig Eisen, denn die Gießerei ist vorher dran. Tippe vor Luft-Wellen das Flakwerk an und gib ihm ★ Vorrang.“
- Leere Flak zählt jetzt auch dann, wenn die Armbrüste voll waren und Flieger die meisten Leben gekostet haben. Die Karte markiert dann die leere Flak. Der zweite Tipp „Baue Flak“ entfällt.

## v0.190.0 – 2026-12-06 · Polarnacht: Saboteure im Finale
- **Das Finale prüft jetzt auch das Netz.** Auf der Polarnacht kommen ab Welle 9 Saboteure – direkt nach dem Eisbruch. Der Vorposten liegt zwischen zwei Gassen. Jede Kette zu ihm kreuzt den Südpfad. Ein Saboteur kappt die erste Verbindung über den Pfad für 50 s.
- **Die Antwort: zwei Wege über den Südpfad.** Verbinde das Eis-Depot und das Brücken-Depot am Ufer (zwei Depots). Ist ein Weg gekappt, trägt der andere, und die Mörser im Süden bleiben voll.
- **Eine Lernkarte kommt nach Welle 8:** „Saboteure am Südpfad“. Die Wellen-Vorschau zeigt wie gewohnt, welche Verbindung die Saboteure zuerst angreifen.
- Gemessen: Mit zwei Wegen 25 · 15 · 5 ♥ (Leicht · Normal · Eisern), wie bisher. Mit nur einem Weg verloren in Welle 13 (Normal) und Welle 11 (Eisern). Die Gegner haben dafür etwas weniger Leben (Faktor 0,82 → 0,78).

## v0.189.0 – 2026-12-06 · Probe: Frost und Werk-Vorrang (Frostsee)
- **Auf dem Frostsee ist Eisen jetzt knapp.** Im Frost braucht die Schmelze 2,5-mal so lange. Das Eisen reicht nicht für Gießerei und Flakwerk zugleich. Bisher bekam das Werk, das du zuerst gebaut hast, das Eisen zuerst – meist die Gießerei. Dann blieb die Flak in den großen Luft-Wellen leer.
- **Neu: ★ Vorrang für Werke.** Tippe ein Werk an und gib ihm Vorrang. Es bekommt seine Güter vor den anderen Werken. Vor einer Luft-Welle gibst du dem Flakwerk Vorrang, vor einer Boden-Welle der Gießerei. Die Wellen-Vorschau zeigt, was kommt. Ein ★ auf der Karte zeigt das Werk mit Vorrang.
- **Das Panel sagt, wer das Eisen nimmt:** „Eisen geht zuerst an: Gießerei. ★ Vorrang holt es hierher.“ Wartet das Werk, steht oben: „Eisen ist knapp. Zuerst bekommt es: Gießerei. Gib diesem Werk ★ Vorrang.“ Die Schmelze zeigt die Zeile „Frost: braucht 2,5-mal so lange“.
- **Eine Lernkarte kommt mit deinem ersten Flakwerk:** „Frost: Eisen ist knapp“.
- Gemessen (Normal): Vorrang nach der Wellen-Vorschau 17 ♥, immer Flakwerk 11 ♥, eine zweite Schmelze statt Vorrang 6 ♥, ohne Vorrang verloren in Welle 10. Auf Leicht gewinnt man auch ohne Vorrang. Nur auf dem Frostsee.

## v0.188.1 – 2026-12-06 · Eisgang: Der Brücken-Weg nach dem Eisbruch hält
- **Fehler behoben (Sackgasse):** Wer auf Eisgang nur übers Eis ging und nach dem Eisbruch den Brücken-Weg baute, verlor auf Normal trotzdem in Welle 10. Welle 10 ist jetzt weniger dicht (28 statt 36 Läufer, mehr Abstand, dazu 3 Panzerkäfer). Der Brücken-Weg gewinnt knapp. Wer die Brücke schon vor dem Eisbruch plant, gewinnt weiter klar besser. Nichts tun und Aufgeben verlieren weiter.

## v0.188.0 – 2026-12-06 · Eisgang: Die Karte nennt die Folgen für die Abwehr
- **Beide Wege zeigen jetzt, was mit deinen Türmen passiert.** Liefert das Ufer dein einziges Erz, steht beim Aufgeben rot „Ohne Erz: 2× Mörser, 1× Flak laufen leer“ (mit Turm-Symbolen). Beim Brücken-Weg steht dieselbe Zeile grün: „bleiben versorgt“.
- **Die Karte nennt anderes Erz auf der Karte:** „Erz gibt es noch: 1 Feld außerhalb – Depots nötig“ (z. B. an der Nordbrücke) oder „1 freies Feld im Netz“, wenn dein Netz es schon erreicht.
- **Beide Seiten zeigen die nächste Welle und dein Gold für Türme danach:** „Welle 9: 38 Gegner – dann 0 Gold für Türme“. Reicht das Gold nicht mehr für einen Turm, steht die Zeile rot.

## v0.187.0 – 2026-12-06 · Eisgang: Entscheidungskarte nach dem Eisbruch
- **Wenn das Eis bricht, zeigt eine Karte beide Wege mit deinen Zahlen.** Links der Brücken-Weg: wie viele Depots du bis über die Brücke brauchst, was sie kosten und ob dein Gold reicht („7 Depots · 280 Gold – dir fehlen 146“). Rechts „Ufer aufgeben“: wie viel Gold zurückkommt („Gold 134 → 190“) und welche Gebäude du verlierst.
- **Die Karte sagt, was das Ufer wert ist.** Liefert die Erzmine dort dein einziges Erz, steht es rot: „Erz fehlt dann ganz“. Hast du noch andere Werke, steht „Erz: noch 1 Werk im Netz“.
- Ein Tipp auf den Brücken-Weg setzt das erste Depot zur Vorschau. Aufgeben braucht zwei Tipps. „Später entscheiden“ schließt die Karte; die Zeile „… am anderen Ufer“ öffnet sie wieder.
- **Fehler behoben:** Die Depot-Markierungen zur Brücke hörten an der Brücke auf. Jetzt führen sie über die Brücke weiter bis zum abgeschnittenen Ufer.

## v0.186.0 – 2026-12-06 · Probe: Sieg-Fahrt im Feldzug
- **Nach einem Sieg geht es über den Feldzug weiter.** „Weiter: <Karte> ›“ öffnet den Feldzug mit der neuen Karte. Oben steht „Neue Front: <Karte>“, die Fahne steht auf der neuen Karte. Die neuen Gleise wachsen aus dem Ring, den du gerade gewonnen hast. Danach fährt der Zug mit deiner Lieferung zur neuen Front.
- **Du wählst die Lieferung selbst.** Bisher startete „Weiter“ die nächste Karte sofort mit der Standard-Lieferung, und du hast die Wahl nie gesehen. Jetzt steht die Lieferung der gewonnenen Karte schon bereit: ein Tipp auf „<Karte> starten“ reicht. Ein Tipp auf ein anderes Schild wählt eine andere.
- „‹ Menü“ führt von hier ins Hauptmenü.

## v0.185.0 – 2026-12-06 · Endlos: Meilensteine zeigen ihre Wirkung auf deine Partie
- **Jede Meilenstein-Karte rechnet für dich.** Unter Vorteil und Preis steht, was sich in deiner Partie ändert: „♥ 4 → 5 nach Welle 35“, „Gold 2.000 → 2.400“, „Gold je Welle 110 → 77“, „2 Depots · nächstes 40 → 56 Gold“, „8 Werke: 200 → 250 Güter/min“, „Boss-LP 1.824 → 2.371 (Welle 20)“, „Zeit im Turmfeuer 12,4 → 11,8 s“.
- **Deine Zahlen stehen im Fenster:** Unter dem Titel stehen Leben, Gold, Depots und FP. Du siehst sie, auch wenn der Schleier die Leiste oben verdeckt.

## v0.184.1 – 2026-12-06 · Endlos: leere Felder richtig erklärt
- **Im Endlos rät ein leeres Feld nicht mehr zum Abriss.** Das Werk zeigt „Feld leer · +58 je Welle“ (gelb), wie die Vorrat-Zeile. Die Meldung sagt: „Es wächst nach jeder Welle um 12 % nach. Mehr Holz bringt ein zweites Feld.“ In der Kampagne bleibt der Rat „Reiß die Werke dort ab“.
- **Der Meilenstein „Akkord“ heißt jetzt „Raubbau“** (Englisch: Strip mining). „Akkord“ ist nur noch die Forschung (Fabriken 30 % schneller). Ein Begriff hat eine Bedeutung.

## v0.184.0 – 2026-12-06 · Probe: Säure frisst Panzer (Salzküste)
- **Probe auf der Salzküste (Karte 7): Säure frisst Panzer.** Ein geätzter Gegner hat 3 Panzerung weniger – für jeden Turm. Eine Armbrust trifft einen geätzten Panzerkäfer doppelt so hart (6 statt 3 Schaden). Der Säurewerfer ist damit kein schwacher Flächenturm mehr, sondern öffnet Panzer für die Türme hinter ihm.
- Du siehst es auf der Karte: Ein geätzter Gegner mit Panzer trägt einen gebrochenen grünen Ring. Das Turmfenster des Säurewerfers zeigt unter „Details“ die Zeile „Frisst Panzer“.
- In Welle 12 und 15 kommen auf der Salzküste je eine kleine Kolonne Panzerkäfer (3 und 4). Mit Säurewerfern vor den Armbrüsten behält der Testbot 20 ♥ (ohne die Regel 16 ♥). Der Hauptbot ohne Säure gewinnt unverändert mit 15 ♥.
- Die Lernkarte „Salz und Säure“ sagt jetzt, wie du die Säure einsetzt. Auf der Hafenfestung bleibt die Säure wie bisher.

## v0.183.1 – 2026-12-06 · Frostsee leichter zum Einstieg
- **Frostsee (Karte 11) ist etwas leichter:** Gegner haben 5 % weniger Leben. Die erste Winterkarte bringt Kette F, Flak und den Luftweg auf einmal und war bisher die schwerste Karte von Kapitel III. Jetzt steigt Kapitel III von Karte zu Karte an.
- Ohne Flak verlierst du auf dem Frostsee weiter deutlich mehr Leben: Die Lektion bleibt.

## v0.183.0 – 2026-12-05 · Endlos II: Felder wachsen nach
- **Endlos auf Ausgeschöpft und Nordlager geht weiter:** Im Endlos wächst jedes Feld nach jeder Welle um 12 % seines Startvorrats nach (nie über den Start hinaus). Bisher war dort 3 bis 5 Wellen nach dem Sieg alles leer, und du hast sicher verloren. Jetzt hält der Testbot auf Nordlager bis Welle 36 statt 18.
- Ein leeres Feld zeigt im Endlos „Feld leer · +58 je Welle“. Beim ersten Nachwachsen sagt dir ein Hinweis, was passiert.
- Die Lehre der Karten bleibt: Ein Feld trägt nur wenige Werke. Verteile deine Werke auf mehrere Felder.
- **Messung Endlos II:** Ein neuer Testbot spielt wie ein Mensch weiter und baut mit dem Gold Türme, Kette und Depots aus. Mit Endlos II (Meisterstück, Boden, Meilensteine, Dauerforschung) kommt er 3 bis 19 Wellen weiter als ohne, im Mittel etwa 10.

## v0.182.0 – 2026-12-05 · Boss-Zeile mit Preis und Ankunft
- **Was kostet der Boss, wann ist er da?** Jede Boss-Zeile oben zeigt jetzt unter dem Balken „♥ −10 · HQ in 3:32“: so viele Leben kostet er, wenn er durchkommt, und so lange braucht er noch bis zum Tor.
- **Rot = kein Turm mehr am Weg:** Hat der Boss den letzten Turm hinter sich, der ihn treffen kann, wird die Zeile rot: „Kein Turm mehr am Weg · ♥ −10 · HQ in 0:40“. Jetzt lohnt sich ein Turm an seinem Restweg – auch mitten in der Welle.

## v0.181.0 – 2026-12-05 · Endlos II: Wiederholbare Forschung
- **Forschung ohne Ende:** Im Endlos hat jeder Ast der Forschung unten einen neuen Knoten mit Doppelring. Du kannst ihn immer wieder erforschen. Jede Stufe kostet etwa ein Drittel mehr FP (120, 162, 219 …).
- **Förderung:** Alle Betriebe arbeiten 5 % schneller, je Stufe. **Umschlag:** Träger laufen 5 % schneller, HQ und Depots schlagen 5 % mehr um, je Stufe. **Turmschaden:** Alle Türme machen 5 % mehr Schaden, je Stufe.
- Die Scheibe zeigt die erreichte Stufe, die Karte die nächste Wirkung vorher → nachher („Schaden Armbrust: 7,35 → 7,72“) und den Knopf „Stufe 2 · 162 FP“.
- Deine FP verfallen im Endlos nicht mehr ungenutzt. Ein Mix aus Feuer und Nachschub bringt am meisten: In der Messung hält der Hauptbot 4 bis 12 Wellen länger.
- Tippst du einen Knoten, bleibt seine Karte mit dem Knopf im Bild (auch auf 1180 × 820).

## v0.180.0 – 2026-12-05 · Endlos II: Meilenstein-Wahl
- **Alle 10 Endlos-Wellen ein Meilenstein:** Nach Endlos-Welle 10, 20, 30 … hält das Spiel an und bietet dir 3 Vorteile. Du wählst einen. Jeder hat seinen Preis, beides steht auf der Karte (grün und rot).
- **6 Vorteile:** Feldlazarett (+1 Leben nach jeder 5. Endlos-Welle, Gegner 5 % schneller), Normteile (Depots 40 % billiger, Bauphase 20 % kürzer), Kopfgeld (+80 FP je Boss, Bosse 30 % mehr LP), Akkord (Rohstoffe 25 % schneller, Depots 40 % teurer), Kriegsanleihe (+400 Gold sofort, Gold am Wellenende −30 %), Lange Schicht (Bauphase 50 % länger, Gold am Wellenende −25 %). Was du gewählt hast, kommt nicht noch einmal.
- Das Angebot bleibt im Spielstand: Lädst du neu, fragt das Spiel sofort wieder.

## v0.179.0 – 2026-12-05 · Endlos II: Meisterstück für Türme
- **Mehr Ausbau im Endlos:** Spielst du nach dem Sieg im Endlos weiter, öffnet jede Ausbaulinie Stufe III – auch auf Kampagnen-Karten, ohne Forschung. (In Klassisch braucht Stufe III weiter „Meisterstufe“.)
- **Neu: das Meisterstück.** Ab Endlos-Welle 3 bekommt die Ausbaulinie auf Stufe III eine vierte Stufe: Schaden ×2,2, aber jeder Schuss braucht doppelte Munition. Es lohnt sich nur, wenn deine Kette mitwächst – die Karte zeigt den Preis in Munition. Kosten: Stufe III × 1,5.
- **Neues Aussehen:** Ein Turm mit Meisterstück trägt einen goldenen Ring mit 4 Spitzen um den Sockel. Im Ausbau-Baum ist die vierte Stufe ein Stern.
- **Keine Gratis-Welle mehr:** Die erste Endlos-Welle ist nie schwächer als die Boss-Welle der Karte. Sie bringt mindestens so viele Gegner und mindestens dieselbe Stärke, danach wächst der Boden um 4 % je Welle.

## v0.178.0 – 2026-12-05 · Lieferungen in Kapitel II und III
- **Jede Karte liefert jetzt:** Alle 15 Karten des Feldzugs sind verbunden, auch über die Kapitel-Grenzen. Vor jedem Start wählst du eine Lieferung von einer gewonnenen Nachbarkarte – jetzt auch in Küste und Gebirge und an der Winterfront.
- **10 neue Bausätze, je einer zur Lektion der Karte:** Seilbahn-Bausatz (Bergpass), Küstenbatterie (Salzküste: ein geladener Mörser), Grubentrupp (Ausgeschöpft: 2 Minen), Feldlager (Vorposten: Depot und Armbrust), Ingenieur-Stab (Hafenfestung: ein Labor), Flak-Batterie (Frostsee), Bohrtrupp (Eisgang: Gasbohrung und Flakwerk), Erzschlitten (Gletscher), Granat-Werk (Nordlager), Winterkorps (Polarnacht: Armbrust und Mörser). Ab 2 Sternen liefert die Karte mehr.
- **Die Seilbahn reist mit:** Der Seilbahn-Bausatz bringt eine Seilbahn auch auf Karten ohne Berg (7 Felder Reichweite, nur 2 Lieferungen je Sekunde).
- **Passt ein Bausatz nicht, kommt Gold:** Kann die Karte ein Gebäude nicht bauen oder ein Gut nicht nutzen, bekommst du seinen Wert in Gold. Die Wahl zeigt das vorher („+135 Gold statt Schmelze, Zeche“).
- Gasbohrung, Flakwerk und Flak aus einem Bausatz kommen wie immer erst mit ihrer Lektion (nach Welle 2 oder 3).

## v0.177.0 – 2026-12-05 · Ende-Bildschirm mit Bühne
- **Sieg oder Niederlage auf einen Blick:** Oben im Ende-Fenster steht jetzt eine Bühne mit dem Bild des Kapitels. Bei einem Sieg leuchtet sie, der Titel ist Messing. Bei einer Niederlage wird das Bild grau, darunter liegt eine rote Linie.
- **Die Sterne rasten ein:** Rechts auf der Bühne stehen die Stern-Plätze „Sieg“, „Leben“ und „Herausforderung“. Gewonnene Sterne rasten nacheinander mit Funken ein, neue tragen „neu“. Verfehlte Sterne bleiben leer. Tippe auf einen Stern, dann steht darunter, wofür er zählt. Nach einer Niederlage zeigen die leeren Plätze, welche Sterne die Karte noch hat.
- **Kapitel gewonnen:** Gewinnst du Eisenkessel, Hafenfestung oder Polarnacht zum ersten Mal, wird die Bühne groß und zeigt das Bild des gewonnenen Kapitels mit „Kapitel I gewonnen“.
- Alle Bewegung ist nach 2 Sekunden vorbei. Ein Tippen ins Fenster überspringt sie. Die Leben-Kurve ist nach einem Sieg Messing statt grün.

## v0.176.0 – 2026-12-05 · Boss-Auftritt II: Du spürst ihn kommen
- **Das Tor-Schild warnt:** Bringt die Welle einen Boss, trägt das Schild seiner Front am Bildrand die Kuppel des Bosses. Beim ersten Erscheinen in der Welle pulst der rote Rand zweimal.
- **Der Auftritt:** Betritt ein Boss die Karte, steigt am Tor ein Staubring auf, und der Bildrand glüht einmal kurz rot (höchstens einmal je Welle).
- **Zeiger am Rand:** Ist ein Boss außerhalb des Bildes, zeigt ein runder Zeiger mit seiner Kuppel am Bildrand auf ihn. Tippe darauf, dann fährt die Kamera hin. Der Zeiger weicht den Tor-Schildern aus.
- **Schwere Schritte:** Bosse hinterlassen Fußspuren auf dem Weg, die nach 4 Sekunden verblassen. Der Koloss stößt weißen Dampf aus, der Leviathan dunklen Rauch links und rechts. Weit herausgezoomt fällt beides weg.
- **Der Fall:** Wo ein Boss fällt, bleibt 6 Sekunden ein großer Brandfleck.

## v0.175.0 – 2026-12-05 · Boss-Auftritt I: Leiste und schwere Körper
- **Jeder Boss hat seine Leiste:** Oben unter der Wellen-Leiste steht für jeden lebenden Boss eine Zeile mit Icon, Name, Lebenspunkten und Panzerung, darunter sein Balken. Kommen zwei Kolosse und der Leviathan, siehst du alle drei. Ein Treffer hinterlässt einen hellen Rest im Balken, der kurz danach nachläuft: So siehst du, wie viel deine Türme gerade abziehen.
- **Tippe auf die Leiste:** Die Kamera fährt zu diesem Boss.
- **Besiegt:** Fällt ein Boss, leert sich sein Balken, der Name wird durchgestrichen, dann blendet die Zeile aus.
- **Die Boss-Karte wird zur Leiste:** Nach dem Auftritt schrumpft die Karte an ihren Platz.
- **Bosse sehen schwer aus:** Ein dunkler Schatten unter dem Körper und ein Metall-Rand (Koloss Kupfer, Leviathan Messing). Nur Bosse haben diesen Rand, so findest du sie im Gewimmel. Der Leviathan trägt einen Kamm mit 3 Zacken, der Koloss 3 Panzerplatten wie ein großer Käfer. Das Auge glüht im Takt der Schritte.

## v0.174.0 – 2026-12-05 · Kettenfarbe auch im Gebäude-Fenster
- **Die Kette steht im Fenster:** Tippst du auf ein Gebäude, steht unter seinem Icon ein Strich in der Farbe seiner Kette, wie in der Bauleiste. Dient es mehreren Ketten, teilt sich der Strich: Die Schmelze im Winter ist grau (Mörser) und oliv (Flak). Es zählen nur Ketten, die die Karte hat.

## v0.173.0 – 2026-12-05 · Luftweg: Sieh, wo deine Flak trifft
- **Die Linie leuchtet, wo deine Flak trifft:** Auf allen Winterkarten zeigt der Luftweg jetzt deine Abwehr. Erreicht eine Flak mit Schrapnell den Weg der Flieger, leuchtet dieser Abschnitt warm. Hat die Flak kein Schrapnell oder kein Netz, ist der Abschnitt rot gestrichelt. Der Rest bleibt grau: Dort kommen die Flieger durch.
- **Vor dem Bau sehen, was die Flak bringt:** Wählst du die Flak und zeigst auf ein Feld, leuchtet der Abschnitt hell auf, den sie neu deckt. Am Feld steht „Luftweg +7 Felder“ oder „Trifft keinen neuen Luftweg“. So entscheidest du vor der Welle, wo die Flak hingehört, nicht erst nach dem Durchbruch.
- Die Lernkarte im Frostsee sagt: „Wo die Linie leuchtet, trifft deine Flak.“

## v0.172.0 – 2026-12-05 · Feldzug: Lieferung am Gleis wählen
- **Lieferung direkt auf der Feldzug-Karte:** Neben jedem Gleis, das eine Lieferung bringt, steht ein Schild mit dem Bausatz (Armbrust, Depot, Weiche, Sägewerk, Schmelze). „×2“ heißt: zwei Stück. „+“ heißt: noch mehr im Bausatz. Tippe auf das Schild, dann fährt der Zug dieser Lieferung los. Tippe noch einmal, dann startest du ohne Lieferung.
- **Der Zug zeigt seine Ladung:** Über der Lok steht das Icon des Bausatzes. So siehst du ohne Text, was zu deiner Karte fährt.
- Der Knopf „Lieferung“ unten bleibt. Er zeigt die Liste mit allen Details und dem Wert.

## v0.171.0 – 2026-12-05 · Nordlager: Flieger lassen das HQ links liegen
- **Luftweg im Nordlager:** Flieger und Luftschiffe kommen wie die Läufer am Vorposten vorbei, die Gasse hinunter. Am Ende der Gasse fliegen sie gerade zum Westtor. Die lange Schleife um das HQ sehen sie nie. Die gestrichelte Linie zeigt ihren Weg.
- **Das Lager zieht um – auch die Flak:** Die Flak gehört an die Gasse beim Vorposten. Dort liegen das Eisen und das Gas. Eine Flak am Eingang oder am HQ trifft die Luft kaum.
- Die Lernkarte „Kette F und Flak“ sagt jetzt, wo die Flieger fliegen und wo die Flak hingehört.
- Wellen und Lebenspunkte bleiben gleich.

## v0.170.0 – 2026-12-05 · Eisgang: Flieger folgen dem Fluss
- **Luftweg im Eisgang:** Flieger und Luftschiffe kommen von Osten und fliegen dann den Fluss hinunter bis hinter die Südbrücke. Erst dort drehen sie zum Tor. Die gestrichelte Linie zeigt ihren Weg. Türme in der Schleife westlich vom HQ treffen sie nicht mehr: Die Flak gehört an das Ufer, neben das Eis.
- **Gas und Flieger am selben Ufer:** Die Gasbohrung steht am Eis, die Flieger fliegen über dem Eis. Nach dem Eisgang braucht die Flak am Ufer das Eisen von der Nordbrücke.
- **Weniger, aber gefährlichere Luft:** Weil der Weg kurz ist, kommen weniger Flieger und Luftschiffe. Das erste Luftschiff kommt in Welle 11, nach dem Eisgang.
- Die Lernkarte „Kette F und Flak“ sagt jetzt, wo die Flieger fliegen und wo die Flak hingehört.

## v0.169.0 – 2026-12-05 · Polarnacht: Flieger über dem Fjord
- **Luftweg in der Polarnacht:** Flieger und Luftschiffe kommen jetzt von Westen über den Fjord und drehen erst am Ende zum Nordtor. Die gestrichelte Linie zeigt ihren Weg. Türme zwischen den Gassen treffen sie kaum: Die Flak gehört an das Ufer.
- **Weniger, aber gefährlichere Luft:** Weil der Weg kurz ist, kommen weniger Flieger und Luftschiffe. Die ersten Luftschiffe kommen erst in Welle 12 – nach dem Eisgang braucht dein Flakwerk zuerst die Brücke für sein Eisen.
- **Vorschau:** Die Wellen-Vorschau zählt die Luft jetzt ganz beim Nordtor, nicht halb im Süden.
- Die Gegner der Polarnacht haben etwas weniger Leben (die Flak am Ufer kostet einen zweiten Weg für Eisen).

## v0.168.1 – 2026-12-05 · Forschungsakte: klar, was gratis ist
- **Nur eine Weiche ist gratis:** Mit der Lieferung „Forschungsakte“ steht „gratis“ nur noch an den Weichen, die du jetzt erforschen kannst. Gesperrte Weichen der zweiten Reihe zeigen ihren echten Preis.
- **Kopfzeile im Forschungs-Fenster:** „Forschungsakte: 1 Weiche gratis, auch ohne Labor.“ statt „Du hast noch kein Labor“. Die Preis-Zeile sagt „Nächste Weiche gratis · danach 220 · 400“.

## v0.168.0 – 2026-12-05 · Das Kohlerevier im Abendlicht
- **Kapitel I ist warm:** In deinem Netz färbt das Licht den Boden warm (wie im Titelbild), ohne ihn heller zu machen. Außerhalb liegt eine kühle, bläuliche Dämmerung. So siehst du auf einen Blick, wie weit dein Netz reicht.
- **Lampen-Pfützen:** Unter jedem verbundenen Depot und unter dem HQ liegt ein kleiner, warmer Lichtkreis.
- **Raster nur im Licht:** Das Bau-Raster ist außerhalb des Netzes fast unsichtbar und im Netzlicht klar. Wählst du ein Gebäude zum Bauen, siehst du das Raster überall. Das gilt in allen Kapiteln.
- **Halden:** Auf den Karten von Kapitel I liegen einige flache Kohlehalden, weit weg vom Pfad und vom HQ (Kohlental: höchstens 4). Sie sind nur Bild: Du kannst darauf bauen.

## v0.167.0 – 2026-12-05 · Das Hauptmenü zeigt dein Kapitel
- **Ein warmes erstes Bild:** Das Hauptmenü steht jetzt auf dem Titelbild des Kapitels deiner nächsten Karte (läuft eine Partie: ihr Kapitel). Das Bild bewegt sich langsam, die Knöpfe liegen links auf einem dunklen Verlauf.
- **„Weiterspielen“ zeigt die Karte:** Links im Knopf siehst du den Plan der laufenden Karte, daneben Name, Welle und Schwierigkeit.
- Das Menü zeichnet die Partie nicht mehr im Hintergrund. Das schont den Akku.
- Mit „Bewegung reduzieren“ im System steht das Bild still.

## v0.166.0 – 2026-12-05 · Der Feldzug ist eine Modellbahn
- **Jeder Sieg baut Gleis:** Ein Weg zwischen zwei gewonnenen Karten ist jetzt ein Messing-Gleis mit Schwellen. Ein Weg mit einem gewonnenen Ende ist ein gestrichelter Pfad, ein Weg ohne gewonnenes Ende eine Punktlinie. So siehst du den Fortschritt des Feldzugs ohne die Sterne zu lesen. Das gilt in allen drei Kapiteln.
- **Das neue Gleis wächst:** Nach einem Sieg wächst beim nächsten Öffnen das neue Gleis vom gewonnenen Ring aus (einmal).
- **Deine Lieferung fährt als Zug:** Die gewählte Lieferung fährt als kleine Lok mit zwei Wagen in der Farbe des Bausatzes zur gewählten Karte und hält dort kurz. Andere Lieferungen zeigen ihre Farbe als Band mit Pfeil.
- **Tunnel zwischen den Kapiteln:** Die Wege Eisenkessel → Bergpass und Hafenfestung → Frostsee laufen durch ein Tunnelportal auf der Kapitelgrenze.
- **Ringe zeigen den Stand:** Gewonnene Karten haben eine Lampe im Licht ihres Kapitels mit weichem Schein. Karten mit 3 Sternen haben einen zweiten Ring. Die nächste Karte trägt die Messing-Fahne des HQ. Die gewählte Karte ist etwas größer.
- **Namen immer lesbar:** Namen und Sterne haben eine dunkle Kontur, und keine Linie kreuzt einen Namen. Die Kapitelbilder sind etwas dunkler und haben einen dunklen Rand.
- Mit „Bewegung reduzieren“ im System steht der Zug still, und das Gleis erscheint ohne Wachsen.

## v0.165.0 – 2026-12-05 · Feldzug als Vollbild
- **Der Feldzug füllt den Bildschirm:** Die Kampagne öffnet jetzt als eigener Bildschirm, nicht als Fenster. Das Netz der 15 Karten ist mehr als doppelt so groß (auf dem iPad 1180 × 590 statt 932 × 292 Punkte).
- Oben: „‹ Menü“, der Titel „Feldzug“ und deine Sterne in der gewählten Schwierigkeit („★ 15 / 45“).
- Unten eine Startleiste: die gewählte Karte mit Plan, Name, Idee, Sternen und Herausforderung, darunter Schwierigkeit, Lieferung, Erschwernisse und „Start“.

## v0.164.0 – 2026-12-05 · Probe: Lieferungen sind Bausätze für die Eröffnung
- **Jede Lieferung ändert deinen Plan:** Statt etwas Gold oder Holz liefert jede gewonnene Karte in Kapitel I jetzt einen eigenen Bausatz. Du baust die Gebäude daraus gratis, wo du willst.
  - **Kohlental – Armbrust-Trupp:** 1 Armbrust gratis, sie kommt voll geladen. Dein Startgold geht in die Kette.
  - **Messingküste – Depot-Kolonne:** 2 Depots gratis. Du erreichst ferne Felder und die zweite Front sofort.
  - **Kupferschlucht – Forschungsakte:** Die erste Weiche kostet keine FP, auch ohne Labor. Sie wirkt ab Welle 1.
  - **Rostfluss – Holzkette:** Sägewerk und Werkstatt gratis.
  - **Eisenkessel – Schmelz-Bausatz:** Schmelze und Kohlenzeche gratis. Die Eisen-Kette für Mörser steht früher.
- **Mehr Sterne, mehr Bausatz:** Ab 2 Sternen auf der Nachbarkarte liefert sie mehr (eine Armbrust oder ein Depot mehr, FP, Holz oder Eisen), mit 3 Sternen das Doppelte davon.
- Die Wahl zeigt Name, Inhalt, was der Bausatz an deiner Eröffnung ändert, und seinen Wert in Gold. In der Bauleiste steht „gratis“ (×2, wenn mehr da sind), bis du den Bausatz verbraucht hast. Ein Gebäude aus dem Bausatz bringt beim Abriss kein Gold.
- Alte Spielstände laden ohne Bausatz.

## v0.163.0 – 2026-12-05 · Luftweg auf dem Gletscher
- **Flieger kürzen ab:** Auf dem Gletscher (Karte 13) verlassen Flieger und Luftschiffe den Pfad oben rechts. Sie fliegen über den Gletscher und den gefrorenen See und treffen erst links am See wieder auf den Pfad. Eine gestrichelte Linie zeigt den Luftweg.
- **Die Abwehr gehört an den See:** Türme in der Ecke beim HQ sehen die Flieger nicht. Stelle Armbrüste und Flak an den See. Die Flak braucht dafür Eisen von hinter dem Gletscher – Erz-Weg und Luftabwehr hängen jetzt zusammen.
- Weniger Flieger und Luftschiffe als vorher, weil sie schneller am Tor sind. Ohne Flak kostet die Luft etwa 10 ♥, mit Flak am See hältst du die Karte mit 16 ♥.

## v0.162.0 – 2026-12-05 · Probe: Die Kampagne ist eine Feldzug-Karte
- **Netz statt Liste:** Die Kampagne zeigt die 15 Karten jetzt als Netz in drei Kapitel-Feldern nebeneinander – Kohlerevier, Küste und Gebirge, Winterfront – jedes mit seinem Titelbild.
- **Jede Karte ist ein Messing-Ring wie ein Depot:** Gewonnen = die Lampe brennt im Licht des Kapitels. Offen = Lampe aus. Gesperrt = Schloss. Unter jedem Ring stehen Name und Sterne.
- **Lieferungen sieht man:** Die Linie an einer gewonnenen Karte hat die Farbe ihrer Lieferung (Bolzen und Holz sandfarben, Gold, Forschung türkis, Eisen grau). Tippe eine Karte an: Die Lieferungen zu ihr leuchten mit Pfeil, deine gewählte Lieferung trägt drei Frachtpunkte.
- Unter dem Netz steht die gewählte Karte mit Plan, Sternen und Herausforderung. Lieferung, Erschwernisse, Schwierigkeit und Start bleiben unten.
- Gestrichelte Wege (Kapitel II und III) zeigen den Feldzug, liefern aber noch nichts – die Lieferungen bleiben eine Probe in Kapitel I.

## v0.161.0 – 2026-12-05 · Probe: Lieferungen im Feldzug (Kapitel I)
- **Gewonnene Karten liefern:** Die Karten von Kapitel I sind jetzt durch Linien verbunden. Jede gewonnene Karte liefert etwas: Kohlental Bolzen, Messingküste Gold, Kupferschlucht Forschungspunkte, Rostfluss Holz, Eisenkessel Eisen.
- **Eine Lieferung zum Start:** Vor dem Start einer Karte wählst du in der Kampagne unten „Lieferung“ – eine Lieferung von einer gewonnenen Nachbarkarte. Auf Rostfluss und Eisenkessel hast du die Wahl zwischen zwei Lieferungen.
- **Mehr Sterne, mehr Ware:** Eine Karte mit 3 Sternen liefert doppelt so viel wie mit 1 Stern (z. B. Kohlental: 20, 30 oder 40 Bolzen im HQ).
- **„Weiter“ nimmt die Lieferung mit:** Nach einem Sieg bringt „Weiter“ die Lieferung der Karte mit, die du gerade gewonnen hast. Der Start-Hinweis nennt sie.
- Die Lieferung hilft, ist aber nie nötig. Der Tagesbefehl bleibt ohne Lieferung. Die Feldzug-Karte als Bild folgt nach der Art-Vorgabe H2.

## v0.160.0 – 2026-12-05 · Forschung mit Weiche auf allen Karten
- **Weichen in der ganzen Kampagne:** Ab Karte 2 (Messingküste) hat jeder Ast der Forschung zwei Weichen. An jeder Weiche wählst du einen von zwei Knoten, zum Beispiel „Hartkern“ (mehr Schaden, mehr Munition) oder „Weitblick“ (mehr Reichweite). Bisher gab es die Weichen nur auf der Hafenfestung.
- **Eine Lernkarte auf der Messingküste** erklärt die Weichen, sobald dein erstes Labor steht. Kohlental bleibt eine ruhige erste Partie ohne Weichen.
- **Ein Labor reicht für zwei Weichen**, wenn du es früh baust. Ein zweites Labor bringt dich weiter, nimmt deinen Türmen aber Munition.
- **Der Forschungsbaum passt in das Fenster:** Hat ein Ast drei Knoten in einer Reihe (z. B. Kette C neben der Weiche), rücken die Knoten enger zusammen. Kein Ast wird mehr abgeschnitten.

## v0.159.1 – 2026-12-05 · Kein falscher Bau-Tipp bei neuen Gebäuden
- Eine neue Wartungshalle (oder Werkstatt, Schmelze …) riet direkt nach dem Bau „Zu wenig Eisen: baue eine Schmelze“, obwohl eine Schmelze im Netz arbeitet. Arbeitet ein Hersteller des Guts im Netz, zeigt das Panel jetzt „Schmelze · … · unterwegs“. Den Bau-Tipp gibt es nur noch, wenn kein Hersteller arbeitet.

## v0.159.0 – 2026-12-05 · Ränge und Verbund auf allen Karten
- **Türme mit Charakter in der ganzen Kampagne:** Auf allen 15 Karten sammeln Türme Ränge (I bis III nach 12, 30 und 60 besiegten Gegnern) und gleiche Türme nebeneinander bilden einen Verbund (schneller feuern, ein gemeinsames Magazin). Bisher gab es beides nur auf „Ausgeschöpft“.
- **Kohlental bleibt eine ruhige erste Partie:** Die Ränge beginnen erst nach Welle 3, der Verbund nach Welle 6, je mit einer eigenen Lernkarte. Das Tutorial selbst zeigt keine neue Regel.
- **Ein Rang zählt jetzt nach der Panzerung:** „+10 % Schaden“ heißt jetzt +10 % gegen jeden Gegner. Vorher machte ein Rang-III-Bolzen gegen Panzerkäfer fast doppelt so viel Schaden.
- **Gegner passen sich an:** Weil Ränge und Verbund deine Türme stärker machen, haben die Gegner auf den meisten Karten mehr Lebenspunkte. Auf Kohlental und Messingküste bleiben die ersten Wellen gleich, erst ab Welle 6 werden die Gegner stärker. Kohlental hat vor dem Boss 2 Panzerkäfer mehr, Eisgang mehr Flieger (Welle 12: 36) und Luftschiffe (Welle 14: 16).
- **Forschung:** Die dritte Weiche kostet jetzt 400 FP (vorher 340), jede weitere 60 FP mehr. Ein Labor reicht für zwei Weichen, das zweite Labor ist eine echte Wahl.

## v0.158.0 – 2026-12-05 · Signalturm und Wartungshalle als Netz-Knoten
- **Alle Netz-Knoten sind Ringe (Art Bible I1):** Signalturm und Wartungshalle sehen jetzt aus wie Depot und Seilbahn: ein Messing-Ring mit ihrem Zeichen in der Mitte (Mast mit Funkring, Zahnrad mit Betriebsart) und einer kleinen Lampe oben. Die Lampe brennt, solange das Netz sie erreicht.
- Die Betriebsart der Wartungshalle (Schnellfeuer ›› oder Sparbetrieb ↓) steht weiter gut lesbar in der Mitte des Zahnrads.

## v0.157.0 – 2026-12-05 · Werkhallen, Rohstoff-Platten und Kettenfarben
- **Jede Rolle hat ihre Form (Art Bible I1):** Verarbeitung (Werkstatt, Schmelze, Gießerei, Raffinerie, Säurewerk, Flakwerk, Wickelei) ist jetzt eine flache Werkhalle mit Sheddach und Schornstein rechts, das Merkmal (Amboss, Glut, Gussform, Tank, Kolben, Granatring, Spule) sitzt auf der Front. Rohstoffe (Sägewerk, Minen, Zeche, Pumpe, Saline, Gasbohrung) stehen auf einer flachen Platte, das Feld-Muster bleibt am Rand sichtbar. Netz = Ring, Verarbeitung = Halle, Rohstoff = Platte, Turm = Sockel: Du erkennst die Rolle am Umriss.
- **Kettenfarbe (I2):** Jede Kette hat eine Farbe wie eine Linie im Liniennetz – A Bolzen hell, B Eisen grau, C Brandöl orange, D Funke blau, E Säure grün, F Schrapnell oliv. Die Sheddach-Zähne einer Halle, das Band unter einer Rohstoff-Platte und ein Punkt unten links am Turmsockel zeigen, was zusammengehört. Dient ein Gebäude mehreren Ketten (Schmelze für Mörser und Flak), teilt sich die Farbe. Es zählen nur Ketten, die die Karte anbietet.
- Steht eine Fabrik still, wird ihre Kettenfarbe matt. So siehst du eine ruhende Kette auf einen Blick.
- In der Bauleiste steht unter jedem Gebäude ein Strich in seiner Kettenfarbe.

## v0.156.0 – 2026-12-05 · Jedes Depot ist eine Lampe
- **Depot als Lampe (Art Bible I3):** Depots sind keine dunklen Kacheln mit Speichenrad mehr. Ein Depot ist jetzt ein Messing-Ring mit einer Lampe in der Lichtfarbe des Kapitels (warm in Kapitel I und III, kühl in Kapitel II). So zählst du deine Depots auf einen Blick, und das Netz liest sich wie ein Linienplan mit Haltestellen.
- **Lampe aus = kein Weg zum HQ:** Ist ein Depot abgeschnitten (Eisgang, gekappter Weg, Abriss in der Kette) oder von einem Sappeur lahmgelegt, geht seine Lampe aus und der Ring wird matt. Du siehst ohne Hinweis, welche Depots ausgefallen sind.
- Fährt ein Träger durch ein Depot, leuchtet der Schein kurz heller. Ausgebaute Depots tragen einen zweiten Ring, Stufe III dazu zwei Nieten.
- Wege enden jetzt am Ring, nicht an der Feldkante. Die Seilbahn ist ebenfalls ein Ring (mit Gondel und kleiner Lampe oben).

## v0.155.0 – 2026-12-05 · Zielwahl „Netz“ sichtbar: Antenne und Vorschau
- **Violette Antenne:** Jeder Turm mit Ziel „Netz“ trägt auf der Karte eine kleine violette Antenne. Du siehst auch nach dem Schließen des Panels, welche Türme deine Verbindungen schützen.
- **Wirkung vorher sehen:** Unter „Ziel“ steht jetzt eine Zeile, was „Netz“ tut und was es kostet: „Netz: zuerst Netz-Gegner (5 in Welle 11) · Läufer laufen weiter“. Kommen keine Netz-Gegner mehr, steht dort „schießt wie ‚Erster‘“.
- Die Lernkarten „Saboteur“ (Vorposten, Gletscher, Nordlager) nennen jetzt den Gegenzug: „Stelle Türme an der Kreuzung auf Ziel ‚Netz‘“.

## v0.154.1 – 2026-12-05 · Eisgang-Ufer: „Depot setzen ›“ ohne Schleife
- **Fix Polarnacht (und Eisgang) nach dem Eisgang:** „Depot setzen ›“ setzt die Geist-Depots jetzt auf das Ufer der abgeschnittenen Gebäude. Gibt es dort schon ein Netz (auf Polarnacht der Vorposten), führt der Weg dorthin, sonst zur Brücke. Jeder Schritt bringt das Gebäude näher. Vorher konnte die Markierung auf dem anderen Ufer endlos weiterwandern, und jedes Depot kostete 40 Gold ohne Wirkung.
- Ein Eis-Depot, das nichts mehr versorgt, zeigt keine Warnzeile und keinen Geist mehr. Im Panel steht nur noch „Ufer aufgeben“ mit Gold zurück.
- Die Zeile sagt jetzt passend „Brücken-Weg oder aufgeben ›“ oder „Depot-Weg oder aufgeben ›“.

## v0.154.0 – 2026-12-05 · Zielwahl „Netz“ gegen Saboteure
- **Neue Zielwahl „Netz“** für Türme (Details → Ziel), auf allen Karten mit Netz-Gegnern (Ausgeschöpft, Vorposten, Gletscher, Nordlager): Der Turm schießt zuerst auf Saboteure, Sappeure und Störsender, sonst wie „Erster“. Der Knopf ist violett wie die Netz-Gegner.
- **Echte Wahl:** Ein Turm auf „Netz“ hält deine Verbindungen frei, lässt aber Läufer vorne weiterlaufen. Auf Vorposten mit verbundenem Netz verhindern Türme auf „Netz“ jeden Schnitt (9 → 13 ♥). Auf Nordlager oder ohne Verbindung kostet dieselbe Einstellung Leben (20 → 7 ♥).
- Der Gegnertipp und die Lernkarte „Neu: Saboteur“ nennen jetzt „Turm an die Kreuzung, Ziel „Netz““.

## v0.153.0 – 2026-12-05 · Forschung: Preisleiter vorher sehen · Eisgang: Flak lohnt sich
- **Probe „Forschung mit Weiche“** (Karte 10 „Hafenfestung“): Oben in der Forschung steht jetzt die Preisleiter, bevor du wählst: „Nächste Weiche 100 FP · danach 220 · 340 – bei +21/min in ~4 Min.“. So planst du vorher, ob du **tief** oder **breit** forschst und ob sich ein zweites Labor lohnt.
- **Karte 12 „Eisgang“:** Welle 12 bringt 28 Flieger, Welle 14 zwölf Luftschiffe. Ohne Flak kosten diese Wellen jetzt über 10 ♥. Mit Gasbohrung, Flakwerk und Flak bleibt die Karte wie bisher schaffbar.

## v0.152.0 – 2026-12-05 · Probe „Forschung mit Weiche“: zweite Weiche je Ast
- **Probe auf Karte 10 „Hafenfestung“** (`?probe=hafenfestung`): Jeder Forschungs-Ast hat jetzt **zwei Weichen**. Die zweite öffnet, sobald du eine Seite der ersten erforscht hast.
- Neu: **Feldwerkstatt** (Turm-Ausbau 25 % billiger) oder **Akkord** (Fabriken 30 % schneller) · **Umschlaghalle** (Durchsatz +40 %) oder **Fernversorgung** (Netzradius +0,5 Felder) · **Notmunition** (leere Türme schießen je Welle noch 6 Schuss) oder **Exerzierplatz** (+15 % Schaden).
- Jede Weiche kostet mehr: 100, 220, 340 … bis 700 FP. Mit einem Labor schaffst du zwei Weichen – **tief** in einem Ast oder **breit** in zwei Ästen. Ein zweites Labor bringt eine dritte Weiche, nimmt deinen Türmen aber Munition.
- Die Forschung zeigt oben, wie viele FP pro Minute deine Labore machen. Die Karte zeigt „Braucht: A oder B“.

## v0.151.0 – 2026-12-05 · Karte 15 „Polarnacht“ – Finale Kapitel III
- **Das Finale der Winterfront: Polarnacht.** Zwei Fronten mit zwei Toren, dazwischen ein gefrorener Fjord. Dein HQ steht am Nordufer, ein Vorposten am Südufer.
- Kohle liegt am HQ, Erz nur am Südufer. Bis Welle 8 reichen zwei Depots über das Eis. **Danach bricht das Eis**, und nur die Brücke rechts vom HQ führt hinüber.
- Du entscheidest: Baust du vor dem Eisgang eine Kette über die Brücke? Dann bleibt alles ein Netz. Sonst hat nach Welle 8 jedes Ufer nur, was es selbst macht – das Südufer bekommt dann keine Bolzen und kein Schrapnell mehr vom HQ.
- Ein Mörser am Nordufer trifft beide Fronten. Flieger und Luftschiffe kommen an beiden Toren, am Ende zwei Dampfkolosse.
- Dritter Stern: Kein Tor verliert mehr als 2 ♥.

## v0.150.0 – 2026-12-05 · Karte 14 „Nordlager“
- **Neue Karte im Kapitel III: Nordlager.** Am HQ sind die Felder klein: Holz, Erz und Kohle sind um Welle 6 leer. Die großen Felder liegen beim Vorposten im Osten. Dort kommen die Gegner zuerst vorbei.
- Du entscheidest: **Ziehst du mit der Verteidigung zum Vorposten um?** Oder baust du eine lange Depot-Kette zum HQ, wo der Pfad seine große Schleife macht? Ab Welle 9 kappen Saboteure die Kette an den Kreuzungen.
- Gas versiegt nicht: Teiche an beiden Lagern und ein See im Norden. Flieger und Luftschiffe brauchen die Flak.
- Dritter Stern: höchstens 6 Depots.

## v0.149.0 – 2026-12-05 · Eisgang: Ufer aufgeben, helles Eis
- **Nach dem Eisgang hast du zwei Wege.** Sind Gebäude am anderen Ufer abgeschnitten, sagt die Zeile „2 Gebäude am anderen Ufer“. Ein Tipp öffnet das Gebäude: Baue Depots bis zur Brücke oder tippe auf „Ufer aufgeben“. Dann reißt du alle abgeschnittenen Gebäude mit Erstattung ab, und die Warnung ist weg.
- Die Kette der Depot-Markierungen trägt nur noch ein Schild, nicht eines je Markierung.
- Schilder auf der Karte bleiben immer über der Bauleiste.
- Das Eis auf Eisgang ist vor dem Bruch hell (weiß-blau, dunkle Risse). Nach dem Bruch wird es dunkles Wasser mit Schollen – den Wechsel siehst du sofort.

## v0.148.0 – 2026-12-05 · Endlos: HQ Stufe IV und V
- **Im Endlos wächst dein HQ weiter.** Ab Endlos-Welle 5 baust du das HQ auf Stufe IV aus (320 Gold, Reichweite 7): Leere Türme bekommen zu Beginn jeder Welle bis zu 2 Munition aus der HQ-Reserve.
- Ab Endlos-Welle 15 folgt Stufe V (600 Gold, Reichweite 8): ein zweiter Ausgang, doppelte Abfahrten am HQ.
- Das HQ-Panel zeigt Stufe, Preis und Wirkung vorher an. Alte Spielstände laden ohne Änderung (Codex #104).

## v0.147.0 – 2026-12-05 · Karte 13 „Gletscher“
- **Neue Karte im Kapitel III: Gletscher.** Ein Gletscher trennt dein HQ vom Erz. Für Mörser und Flak brauchst du Eisen – also musst du hinüber. Drei Wege führen ans Erz, jeder kostet etwas anderes:
  - **Über das Eis:** drei billige Depots, aber auf dem Gletscher laufen Träger 40 % langsamer.
  - **Mit der Seilbahn:** ein Bau neben dem HQ für 140 Gold. Schnell, aber nur 2 Lieferungen je Sekunde.
  - **Durch das Tal:** flach und schnell, aber die Verbindungen laufen neben dem Pfad. Ab Welle 7 kommen Saboteure und kappen sie für 50 s.
- Dazu Flieger und Luftschiffe für die Flak (Kette F) und Käfer für die Mörser. Die Feinde passieren dein HQ zweimal: erst im Tal, dann auf dem Weg nach oben zum Tor. Dritter Stern: höchstens 6 Depots und Seilbahnen – plane einen Übergang, nicht drei.
- **So sieht der Gletscher aus:** blasses Eis mit Spalten und einem Schneerand, die Steigungs-Schraffur bleibt sichtbar. Öffnet sich die Lernkarte, leuchtet der Gletscher kurz auf.
- Keine neue Regel: Die Karte verbindet Steigung und Seilbahn (Karte 6), Saboteure (Karte 9) und Kette F (Karte 11). Bot-Messung: über das Eis 18 ♥, Seilbahn 11 ♥, Tal 16 ♥ (15 Schnitte), je 27 Min.; ohne Nachschub verloren.

## v0.146.1 – 2026-12-04 · Alles auf seiner Ebene
- **Wetter und Warnzeichen liegen jetzt immer obenauf.** Fabrik-Licht und Rauch, Karren und Züge, Netz-Gegner, Verbund-Klammern und Rang-Winkel wurden bisher nach allem anderen gezeichnet – also über Schnee, Sturm, Durchbruch-Warnung und „Munition leer“. Jetzt hat jedes Teil seine feste Ebene: Rang und Verbund auf den Türmen, Karren unter den Gegnern, Rauch unter dem Kampf, Warnzeichen ganz oben.

## v0.146.0 – 2026-12-04 · Wetter in allen drei Kapiteln, Sturm in den Bosswellen
- **Jedes Kapitel hat jetzt sein Wetter.** Im Kohlerevier ziehen zwei dünne Bänder Kohlestaub langsam über das Bild (60 s). An Küste und Gebirge ziehen Nebelbänke (45 s). Sie bleiben nie stehen, also auch nie über einem Tor. Auf der Winterfront fällt weiter Schnee.
- **Sturm in der Bosswelle (Kapitel III):** Läuft eine Bosswelle, wird es weiß und windig: ein heller Schleier und 80 schnelle, schräge Flocken. Der Sturm kommt in 1,5 s und endet mit der Welle. Du siehst sofort: Jetzt kommt der Boss.
- Wetter ist nur Bild, es ändert keine Regel. Es steht still, wenn du pausierst, und wird bei 2× und 3× nicht schneller. Sind viele Kampf-Effekte im Bild, tritt das Wetter zurück.
- **„Wetter Aus“ in den Einstellungen** schaltet jetzt alles Wetter ab: Staub, Nebel, Schnee, Sturm und auch Brandung und Wellen an der Küste. Leuchtturm, Eis und Schneewehen bleiben.

## v0.145.0 – 2026-12-04 · Frostsee: Flieger nehmen den Luftweg über den See (Probe)
- **Flieger und Luftschiffe fliegen jetzt ihren eigenen Weg.** Auf Frostsee verlassen sie den mittleren Pfad und fliegen gerade über den gefrorenen See zum unteren Pfad. Das ist 15 Felder kürzer als der Weg der Läufer. Die Bodentürme am mittleren und unteren Pfad sehen sie darum kaum.
- **Eine Flak am Ufer ist eine eigene Ortswahl.** Wo die Bodentürme stehen, entscheidest du für die Läufer. Wo die Flak steht, entscheidest du für den Luftweg. Der See zählt jetzt zweimal: Gas unter dem Eis und die Flugroute darüber.
- **Du siehst den Luftweg vor der ersten Luftwelle:** eine gestrichelte Linie mit kleinen Flieger-Rauten, die zum Tor fließt. Während eine Luftwelle läuft, leuchtet sie stärker. Die Lernkarte „Neu: Kette F und Flak“ nennt die Abkürzung.
- Balance (Normal): Hauptbot mit Flak am Ufer 14 ♥, ohne Flak 7 ♥, beide gewinnen. Englisch: „Air route“, Begriff im Glossar.

## v0.144.1 – 2026-12-04 · Munitions-Zeile nur bei echter Not
- **„Munition reicht noch ~N s“ kommt nur noch, wenn ein Turm wirklich leer zu werden droht.** Ein belieferter Turm schießt sein Magazin halb leer, dann bringt ein Träger Nachschub. Das war für die Zeile schon „Munition knapp“: Auf Frostsee kam sie bis zu 12-mal je Welle, ohne dass ein Turm leer wurde. Jetzt zählt die Zeile nur Türme, zu denen kein Träger unterwegs ist oder deren Magazin trotz Nachschub immer tiefer fällt – und erst, wenn das 2 Sekunden lang so bleibt.
- **Der Schritt passt zum Ort.** Steht der Turm schon im Radius seines Depots oder HQ, hilft ein neues Depot nicht. Die Zeile sagt dann „Baue das HQ aus“ (oder das Depot) statt „Baue ein Depot nahe den Türmen“.

## v0.144.0 – 2026-12-04 · Kapitel III, Karte 12 „Eisgang“: Das Eis bricht
- **Neue Karte 12 „Eisgang“ (Probe):** Ein gefrorener Fluss teilt die Karte. Kohle liegt neben dem HQ, Erz nur am anderen Ufer. Bis Welle 7 reicht dein Netz über das Eis: Zwei Depots holen das Erz.
- **Nach Welle 7 bricht das Eis.** Dann führen nur die zwei Brücken (oben und unten) ans andere Ufer. Du entscheidest: den langen Weg über die Brücke vorher bezahlen, solange das Gold knapp ist – oder nachher, wenn die Mörser schon leer laufen.
- **Du siehst es vorher:** Jeder Weg über das Eis hat eine gestrichelte Linie mit Riss-Zeichen. Zwei Bauphasen vor dem Eisgang sagt eine Zeile „Eisgang nach Welle 7: 1 Weg · Zeigen ›“. Beim Eisgang wird der Fluss zu offenem Wasser mit Schollen, eine Meldung nennt die verlorenen Wege.
- **Hilfe nach dem Eisgang:** Die Geister-Depots für Gebäude ohne Weg zum HQ führen jetzt zur nächsten Brücke, nicht ans Ufer gegenüber. Die Zeile zählt jedes Gebäude nur einmal (vorher „6 Gebäude“ statt 2). Gilt auch für Rostfluss und Salzküste.
- Kette F und Flak gibt es auch hier (nach Welle 3). Käfer brauchen Mörser – das Eisen vom anderen Ufer ist der Einsatz.
- Englisch: „Ice Break“, Begriff „Eisgang“ im Glossar.

## v0.143.1 – 2026-12-04 · Probe Störsender: eigene Lernkarte, keine verdeckte Karte
- **Lernkarten über Gegner zeigen den Gegner.** „Neu: Störsender“ zeigt den violetten Kreis mit Antenne, „Neu: Saboteur“ das Dreieck, „Neu: Sappeur“ den Halbkreis mit Bohrer, der Tross seinen Wagen. Vorher stand dort ein Depot-Symbol.
- **Meldungen weichen der Lernkarte aus.** Ist eine Lernkarte offen, steht eine Meldung wie „Ein Feld ist leer …“ darüber und nie auf der Karte.
- Kürzere Doku: alte Einträge stehen jetzt in `CHANGELOG_ARCHIV.md`, `BACKLOG_ARCHIV.md` und `FEEDBACK_ARCHIV.md`.

## v0.143.0 – 2026-12-04 · Winterfront: Schneefall, eingeschneiter Zug und Schneezäune
- **Auf Frostsee schneit es.** Feine Flocken fallen schräg von links oben, nahe Flocken größer und schneller. Pausierst du, steht der Schnee still. Tempo 2× und 3× macht ihn nicht schneller.
- **Neue Einstellung „Wetter An | Aus“:** Mit „Aus“ fallen Schneefall und die Gasflamme am Eisloch weg. Eis und Schneewehen bleiben, sie sind Boden.
- **Ein eingeschneiter Zug** steht schräg auf einem Gleisstück in einer Ecke von Frostsee: Lok mit Kessel und zwei Wagen, halb unter Schnee, ohne Licht und ohne Rauch. Hier ist die Front erfroren. Seine Felder sind kein Bauplatz.
- **Schneezäune am Pfad:** kurze Pfahlreihen quer zum Wind, mit einer Wehe dahinter.

## v0.142.0 – 2026-12-04 · Luftkampf: Du siehst, was die Flak trifft (Frostsee)
- **Jeder Flak-Treffer zeigt seinen Umkreis:** Wo das Schrapnell platzt, steht kurz ein olivgrüner Ring in genau der Größe, in der die Flak trifft. Jeder Flieger im Ring wird getroffen. Dazu ein dunkles Wölkchen und vier Funken. Bei sehr vielen Fliegern bleibt nur der Ring, damit das Bild ruhig bleibt.
- **Die Flak schießt sichtbar:** Mündungsfeuer an den Rohren, das Rohr ruckt zurück, die Granate fliegt mit goldener Leuchtspur ohne Schatten (sie fliegt hoch). Ist kein Flieger in Reichweite, ruhen die Rohre nach oben links. Auf Läufer zielt die Flak nie.
- **Flieger stürzen ab:** Ein getroffener Flieger fällt auf seinen Schatten und zerfällt erst dort. Ein Luftschiff kippt zur Seite, sinkt und verliert zwei Zahnräder.
- **Das Luftschiff hat eine eigene Form:** eine lange Zigarre mit rundem Bug in Flugrichtung, drei Plattenlinien und einem Kreuz aus vier Flossen am Heck. Es schaukelt leicht und hat den weitesten Schatten im Spiel – es fliegt am höchsten.
- Nur ein Bild: keine Regel ändert sich.

## v0.141.0 – 2026-12-04 · Winterfront: kalte Nacht, warme Lampen (Frostsee)
- **Dein Netz ist auf Frostsee warm beleuchtet, das Land draußen bleibt kalt und blau.** Das Licht macht den Schnee nicht heller, nur wärmer. So siehst du auf einen Blick, wie weit dein Netz reicht. Unter jedem Depot und unter dem HQ liegt ein kleiner Lichtkreis.
- **Der See ist jetzt Eis:** keine Wellen mehr, sondern Risse, Schnee auf dem Eis, ein stiller Glanz und ein Schneeband am Ufer. An der Gasbohrung siehst du das Eisloch mit einer kleinen blauen Flamme. Die Flamme brennt nur, solange die Bohrung fördert.
- **Schnee statt Flecken:** Die großen dunklen Flecken im Boden sind weg (auch auf Küste und Gebirge). Auf Frostsee liegen lange Schneewehen, der Wind kommt von links oben. Wälder sind Kiefern mit Schneekappe, der Pfad ist gefrorener Lehm mit zwei Fahrspuren und einem unruhigen Schneerand.
- **Schnee auf den Dächern:** Gebäude und Turmsockel tragen oben eine helle Schneekante. Fabrikfenster leuchten warm, ihr Rauch ist schneeweiß und steigt länger.
- Nur ein Bild: keine Regel ändert sich.

## v0.140.0 – 2026-12-04 · Probe Störsender: Du siehst das Funkloch vorher
- **Vor der Welle siehst du, welche Wege im Funkloch liegen.** Kommen Störsender, zeigt die Karte einen blassen violetten Streifen am Pfad (so weit reicht das Funkloch). Deine Wege darin laufen violett gestrichelt. Die Zeile sagt „Funkloch in Welle 10: 4 Wege“, „Zeigen ›“ springt zum ersten Weg.
- **Deine Wahl vor der Welle:** Weg verlegen, Depot weg vom Pfad, oder die Magazine vorher füllen. Ein voller Turm hält das Funkloch aus.
- **Der Störsender fällt in der Kolonne auf:** Er ist größer, über seiner Antenne pulsiert ein heller Punkt (über allen anderen Gegnern), und sein Funkloch ist eine blasse violette Fläche mit deutlicherem Rand.
- **Rat, der stimmt:** Lernkarte und Vorschau raten nicht mehr „Türme am Pfadanfang“, sondern „Wege weg vom Pfad“ und „Magazine vorher füllen“.
## v0.139.1 – 2026-12-04 · Fehler: Endfenster und Funkloch
- **Endfenster ohne „undefined“:** Verlierst du, weil die Felder an deinem Netz leer sind, sagt das Endfenster jetzt ganze Sätze: „Die Wälder an deinem Netz sind leer. Deine Armbrüste hatten keine Bolzen, denn Holz fehlt. Reiß die leeren Werke ab und baue auf dem nächsten Feld neu.“ (Deutsch und Englisch).
- **Funkloch als Ursache:** Hält ein Störsender die Träger zu deinen Türmen an, sagt die Zeile auf der Karte „Störsender hält 12 Träger an“ statt „Baue ein Depot“. „Zeigen ›“ springt zum Störsender. Das Turm-Panel zeigt „Funkloch“ und die Zeile „Funkloch · N Träger stehen“.
## v0.139.0 – 2026-12-04 · Probe: Kapitel III beginnt – Frostsee mit Kette F und Flak
- **Neue Karte 11 „Frostsee“, die erste Karte von Kapitel III „Winterfront“.** Schnee bei Nacht, ein gefrorener See zwischen den Pfaden. Du schaltest sie mit einem Sieg auf der Hafenfestung frei.
- **Angriff aus der Luft:** Flieger kommen in dichten Schwärmen, ab Welle 6 auch Luftschiffe. Ein Luftschiff ist langsam, hat Panzerung 3 und kostet 2 Leben. Mörser treffen es nicht.
- **Kette F und der neue Turm Flak:** Die Gasbohrung steht nur am Eis. Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger, aber jeden im Umkreis der Explosion. Gegen Läufer am Boden hilft sie nicht.
- **Deine Wahl:** Das Eisen brauchen auch deine Mörser. Gibst du es der Flak oder dem Boden? Mit Armbrüsten allein gewinnst du auch, verlierst aber viel mehr Leben an die Flieger. Dritter Stern: höchstens 6 Armbrüste.
- **Die Flak sieht anders aus:** Sie steht auf einem quadratischen Sockel. Die Rohre zeigen den Ausbau „Lafette“ (am Ende zwei Rohre), die olive Trommel den Ausbau „Zünder“.
## v0.138.0 – 2026-12-04 · Probe: Störsender (Karte 8 „Ausgeschöpft“)
- **Dritter Netz-Gegner: der Störsender.** Ab Welle 10 auf Ausgeschöpft. Er läuft den Pfad entlang und macht ein Funkloch: Im violetten Kreis um ihn (3 Felder) stehen deine Träger still, bis er weiterzieht oder fällt.
- **Du siehst seine Reichweite:** Ein violetter Ring läuft von ihm aus bis zum Rand des Funklochs, eine feine gestrichelte Linie zeigt die Grenze. Die Vorschau sagt „hält Träger an“.
- **Gegenmittel:** Er ist schwach. Türme am Pfadanfang holen ihn früh. Wege, die am Pfad entlang oder über ihn führen, trifft er am stärksten – auf dieser Karte wandert dein Netz zu fernen Feldern, und genau diese langen Wege kreuzen den Pfad.

## v0.137.0 – 2026-12-04 · Probe: Sappeur (Karte 9 „Vorposten“)
- **Neuer Netz-Gegner: der Sappeur.** Ab Welle 10 auf Vorposten. Er ist langsam und zäh und bohrt sich zum ersten Depot nahe am Pfad. Danach gibt das Depot 30 s lang nichts weiter: Türme dahinter bekommen keine Munition, außer ein anderer Weg führt um das Depot herum.
- **Du siehst sein Ziel vorher:** Vor der Welle steht „Sappeure in Welle 10“ mit „Zeigen ›“, und ein violetter Ring liegt um das Ziel-Depot. Während er bohrt, wächst ein violetter Tunnel zum Depot. Du hast 4 s, um ihn zu stoppen.
- **Gegenmittel:** ein Turm neben dem Depot, oder Depots mit mindestens 3 Feldern Abstand zum Pfad. Ein lahmes Depot zeigt „lahm · 27 s“, sein Panel einen grauen Balken, und Türme dahinter nennen es als Grund.
- **Die Netz-Gegner haben eigene Formen:** Der Saboteur ist ein spitzes Dreieck, der Sappeur ein flacher Halbkreis mit Bohrer.

## v0.136.0 – 2026-12-04 · Tagesbefehl
- **Tagesbefehl:** Jeden Tag eine neue Aufgabe, für alle gleich: eine Karte mit fester Schwierigkeit und einer Erschwernis. Erschwernisse erhöhen die Punkte. Das Ergebnis zeigt deine Serie und lässt sich kopieren und teilen. Du findest den Tagesbefehl im Hauptmenü nach deiner ersten Partie.

## v0.135.0 – 2026-12-04 · Die Küste erkennst du auch aus der Ferne
- **Das Meer hat Tiefe:** Am Land ist das Wasser hell und flach, weiter draußen wird es dunkel. Auf dem offenen Meer stehen nur noch wenige Wellen statt eines gleichmäßigen Musters. So siehst du die Küste auch in der Übersicht (Salzküste, Hafenfestung).
- **Breiter Kiesstrand:** Der Strand am offenen Meer ist fast ein halbes Feld breit, heller und mit Kieseln. Vorher war er nur eine dünne graue Linie.
- **Der Gipfel steht ganz auf der Karte:** Auf dem Bergpass und auf Ausgeschöpft steht der Gipfel jetzt zwei Felder vom oberen Rand entfernt, nicht mehr halb unter der Kopfleiste. Seine Felder sind weiter kein Bauplatz.

## v0.134.0 – 2026-12-04 · Lebendiges Netz auf allen zehn Karten
- **Dein Netz lebt jetzt auf jeder Karte, nicht nur auf Kohlental.** Wo deine Träger oft fahren, wird aus dem Trampelpfad ein Karrenweg und auf der Hauptstrecke ein Gleis mit Zug. Fabriken leuchten bei der Arbeit und stoßen je fertigem Stück ein Wölkchen aus.
- **Netzlicht auch in Kapitel I:** Auf Messingküste, Kupferschlucht, Rostfluss und Eisenkessel liegt das Land außerhalb deines Netzes jetzt in der Dämmerung, wie schon auf Kohlental und in Kapitel II. Du siehst auf einen Blick, wie weit dein Netz reicht.
- Nur ein Bild: Wege, Züge und Licht ändern keine Regel. Laufende Partien beginnen mit Trampelpfaden; die Wege wachsen mit dem Verkehr.

## v0.133.0 – 2026-12-04 · Kämpfe mit Uhrwerk-Gefühl
- **Die Gegner sind Uhrwerk-Automaten:** Stirbt ein Gegner, fliegen Teile in seiner Farbe weg, und ein Messing-Zahnrad rollt davon. Bosse verlieren drei Zahnräder und senden einen Messing-Ring aus. Netz-Gegner (violett) sterben mit einem violetten Kurzschluss, ohne Zahnrad.
- **Panzer sieht man:** Trifft ein Schuss einen Panzerkäfer, einen Boss oder einen Trosswagen, sprühen goldene Funken vom Treffpunkt weg. Ein Treffer hellt den Gegner kurz in Dampfweiß auf, nicht mehr grell weiß.
- **Jeder Turm schießt sichtbar:** Die Armbrust schießt einen goldenen Bolzen mit kurzem Schweif. Der Mörser stößt einen Dampfring aus; die Granate fliegt im Bogen, ihr Schatten am Boden zeigt die Höhe. Der Einschlag zieht einen orangen Ring, Splitter fliegen, und ein Brandfleck bleibt 4 s auf dem Pfad. Der Flammenwerfer sprüht Flammen von Gelb über Orange nach Rot, der Säurewerfer grüne Tropfen. Die Tesla-Spule blitzt auf und schlägt Zickzack-Bögen, Sprung für Sprung.
- **Zustände über dem Gegner:** Brennen = zwei Flämmchen, Ätzen = drei aufsteigende Bläschen, Betäubt = zwei kreisende Funken (höchstens zwei Zeichen je Gegner).
- **Weicher Rauch:** Rauch und Dampf (HQ, Fabriken, Lok, Mörser-Rauch am Gegner) haben jetzt einen weichen Rand statt einer harten grauen Scheibe.
- **Deine Momente:** Ein neues Gebäude setzt einen Staubring. Ein Ausbau lässt den Sockel einrasten, das Messing blitzt, vier Funken fliegen, und auf Stufe III geht die Signallampe mit einem Schein an. Ein Abriss lässt das Gebäude einsinken. Jede Lieferung lässt den Munitionsbalken an seiner Spitze kurz golden aufleuchten – du siehst das Netz arbeiten.
- Ruhe bleibt: höchstens 40 Effekt-Teile zugleich, in der Übersicht (Zoom unter 0,7) keine Funken und Schweife, bei Tempo 3× halb so viele Teile.

## v0.132.0 – 2026-12-04 · Kapitel II: Küste und Gebirge auf einen Blick
- **Das Netz ist jetzt die hellste Fläche, nicht der Pfad.** Der Gegner-Pfad ist auf allen Karten eine ruhige, dunkle Bahn und ist im Netzlicht so dunkel wie außerhalb. Das Licht liegt nur noch auf deinem Land. Es ist schwächer, damit Türme und Werkstätten klar vom Boden abstehen.
- **Kantenlicht:** Jedes Gebäude und jeder Turmsockel hat oben und links eine feine helle Kante (das Licht kommt von oben links). So siehst du jeden Bau auch auf dunklem Boden. Die Turmsockel sind etwas heller.
- **Die Küste sieht aus wie eine Küste** (Salzküste, Hafenfestung): Am offenen Meer liegt ein Kiesstrand mit Brandung, die leise auf den Strand läuft. Der Hafenkanal und die Lagune haben eine Kaimauer mit Pollern. Ein Leuchtturm steht im Wasser und dreht seinen Lichtkegel. Im Wasser tauchen kleine Wellen auf.
- **Das Gebirge sieht aus wie ein Gebirge** (Bergpass, Ausgeschöpft): Wo die Steigung an flaches Land grenzt, steht ein Felsgrat. Auf der Steigung stehen Lawinenzäune. In einer oberen Ecke steht ein Gipfel mit Schneekappe; dort kannst du nicht bauen.

## v0.131.0 – 2026-12-04 · Probe „Forschung mit Weiche“: die Wahl kommt früher
- **Die Weiche braucht keinen Vorgänger mehr.** Auf der Hafenfestung kannst du Fließband oder Forschungsflügel, Schnellträger oder Lastkarren, Hartkern oder Weitblick direkt mit dem ersten Labor erforschen.
- **Die erste Weiche kostet nur 100 FP,** die zweite 220, die dritte 340. Mit einem frühen Labor triffst du die erste Wahl um Welle 6–7 und spielst den Rest der Partie mit ihr. Für alle drei Weichen brauchst du ein zweites Labor.
- Der Baum zeigt immer den Preis der nächsten Weiche. Die Weichen stehen weiter in einer eigenen Reihe mit „oder“ dazwischen.

## v0.130.0 – 2026-12-04 · Hafenfestung: Säure am Hafenkanal, Säurewerfer mit Charakter
- **Das Finale von Kapitel II bringt Kette E.** Nach Welle 2 öffnet eine Lernkarte Saline, Säurewerk und Säurewerfer. Damit hast du auf der Hafenfestung alle fünf Ketten.
- **Neuer Hafenkanal:** Links unter dem HQ führt ein Kanal vom Hafen ins Land. Die Saline steht nur am Wasser: am Ende des Kanals (nah am Netz) oder ganz im Westen am Hafen. Die Kohle für das Säurewerk kommt aus dem Süden. Du entscheidest, ob sich die Kette lohnt oder ob du das Gold in Armbrüste und Mörser steckst.
- Tipp der Lernkarte: Stelle den Säurewerfer zwischen die zwei Pfade einer Front, dann ätzt er beide.
- **Der Säurewerfer hat jetzt ein eigenes Gesicht:** Sechseck-Sockel (die vier Türme aus Kapitel I sind rund) mit denselben Stufen wie alle Türme – Messing-Ring, Zahnkranz, Signallampe. Pfad „Ätzung“ macht den Glaskolben größer, gibt ihm Messing-Bänder und lässt die Säure leuchten. Pfad „Düse“ verlängert das Rohr, macht den Sprühkopf breit und gibt ihm zuletzt zwei Köpfe.
- **Saline und Säurewerk sind neu gezeichnet:** vier Salzbecken mit Salzhaufen (ein Haufen je 2 Salz im Lager), ein Säurewerk mit Glaskessel; der Säurestand zeigt den Vorrat, Blasen steigen, solange es arbeitet.
- Salz und Säure haben eigene Farben auf Trägern und Munitionsbalken.

## v0.129.0 – 2026-12-04 · Bergpass: Steigung als echte Wahl (Codex #99)
- **Bergpass: Die Steigung ist eine echte Wahl.** Ein breites Felsband liegt jetzt quer über der Karte zwischen HQ und Erz. Jede Verbindung über das Band liefert 40 % weniger. Du wählst: Umweg, Depot oben am Hang oder Seilbahn.
- Die Seilbahn zählt jetzt zur Herausforderung „höchstens 4 Depots“.
- Beim Öffnen der Lernkarte leuchtet das Steigungsband kurz auf.

## v0.128.0 – 2026-12-04 · Salzküste: Kette E und Säurewerfer (Codex #98)
- **Salzküste: Kette E und Säurewerfer.** Die Saline gewinnt Salz an der Küste, das Säurewerk macht daraus mit Kohle Säure. Der neue Säurewerfer ätzt Gegner im Kegel über Zeit: stark gegen Schwärme und Heiler, schwach gegen Panzer.
- Steigungen auf dem Bergpass sind besser zu sehen.

## v0.127.0 – 2026-12-04 · Probe: Feindlicher Tross (Karte 10 „Hafenfestung“)
- **Auch der Gegner hat Nachschub.** In den Wellen 4, 8 und 12 fährt ein langsamer, gepanzerter **Trosswagen** mit (Welle 4 im Norden, Welle 8 im Süden, Welle 12 zwei Wagen im Norden und in der Mitte). Er greift das Tor nicht an und kostet kein ♥.
- **Kommt er durch,** hat die nächste Welle **+10 % Lebenspunkte**. **Fällt er,** bekommst du Gold und **15 Bolzen ins HQ**, und die nächste Welle hat **−10 %**. Zwei Wagen zählen doppelt.
- Die neue Entscheidung: Munition auf den Wagen oder auf die Läufer? Stelle Türme am Pfadende auf „Stärkster“, dann zielen sie auf den Wagen.
- Die Zeile auf der Karte sagt vor der Welle „Tross in Welle 4“ und während der Fahrt, was der Wagen entscheidet. „Zeigen ›“ fährt zum Wagen. Auf der Karte siehst du „+15 Bolzen“ oder „Tross durch“.
- Neuer Gegner in der Wellenvorschau mit eigenem Bild (Planwagen) und Lernkarte nach Welle 3. Deutsch und Englisch.

## v0.126.1 – 2026-12-04 · Das HQ zeigt seine Stufe
- Das Schild am HQ nennt jetzt die Stufe: „HQ I“, „HQ II“, „HQ III“. Du siehst auf der Karte, dass das HQ wächst wie ein Depot.
- Die Lernkarte „Labor und Forschung“ sagt es direkt: Mit „Depot II“ baust du HQ und Depots auf Stufe II aus (größerer Netzradius, doppelter Durchsatz).

## v0.126.0 – 2026-12-04 · Probe: Forschung mit Weiche (Karte 10 „Hafenfestung“)
- **Drei Weichen:** Auf der Hafenfestung hat jeder Ast der Forschung eine Weiche. Du erforschst einen von zwei Knoten, der andere bleibt zu („nicht gewählt“).
  - Industrie: **Fließband** (Fabriken +20 % schneller) oder **Forschungsflügel** (Labore +50 % FP).
  - Logistik: **Schnellträger** (Träger +30 % schneller) oder **Lastkarren** (2 Güter je Fahrt, Träger 20 % langsamer).
  - Feuerkraft: **Hartkern** (+20 % Schaden, +20 % Munition) oder **Weitblick** (+0,5 Felder Reichweite).
- **Vorher → nachher:** Die Karte eines Knotens zeigt die Wirkung in Zahlen, zum Beispiel „Träger: 6 → 7,8 Felder/s“, und welchen Knoten die Weiche schließt. Im Baum steht „oder“ zwischen den beiden Seiten.
- **Ein zweites Labor lohnt sich:** Jede Weiche kostet 200–240 FP. Mit einem Labor schaffst du eine oder zwei, für alle drei brauchst du mehr Labore – und jedes Labor nimmt deinen Türmen Munition.
- Eine Lernkarte erklärt die Weiche, sobald dein erstes Labor steht. Andere Karten, Freies Spiel und Endlos bleiben unverändert.

## v0.125.0 – 2026-12-04 · Netz verständlich: Jede Fabrik sagt, warum nichts ankommt
- **Lieferweg für alle:** Tippst du eine Fabrik, das Labor oder die Wartungshalle an, zeigt die Karte den Weg ihres Guts (Quelle → Depots → Gebäude), wie bisher beim Turm. Eine Schmelze folgt dem Gut, das ihr fehlt (Erz oder Kohle).
- **Ein Grund, ein Schritt:** Wartet das Gebäude, steht unter dem Kopf genau ein Satz mit einem Knopf:
  - „Holz fehlt. Baue ein Sägewerk auf Wald.“ · **Bauen ›** wählt das Sägewerk (ist es noch nicht erforscht, öffnet sich die Forschung).
  - „Dein Sägewerk liegt außerhalb des Netzes …“ · **Depot setzen ›** legt das Geist-Depot an das Sägewerk.
  - „Zu wenig Holz: baue ein Sägewerk.“ · **Bauen ›**. Beim Labor zuerst: „Türme haben Vorrang.“
  - „Der Vorrat ist da, aber das HQ liefert zu langsam. Baue das HQ aus.“ · **Zum Ausbau ›** öffnet das HQ.
  - Gekappte Verbindung: „Ein Saboteur hat die Verbindung gekappt. In 20 s fließt es wieder.“
- **Kommt es an:** Die Zeile „Nachschub“ nennt Quelle und Weg, beim Warten mit „unterwegs“.
- **Ein Modell:** Turm, Fabrik, Labor und Halle nennen ihre Ursache aus derselben Quelle, in derselben Reihenfolge wie die Warnungen (gekappt → Glied fehlt → zu wenig → Knoten ausgelastet).

## v0.124.0 – 2026-12-04 · Netz verständlich: Lücke zeigen, Vorwarnung
- **Ein Wort für „nicht verbunden“:** Jedes Gebäude ohne Verbindung heißt jetzt „Kein Weg zum HQ“ (vorher drei verschiedene Sätze). Turm, Fabrik, Labor, Depot und die Vorschau beim Bauen sagen dasselbe.
- **Die Karte zeigt die Lücke:** Fällt ein Gebäude aus dem Netz (zum Beispiel nach dem Abriss eines Depots), führt eine rote gestrichelte Linie von ihm zum Rand des Netzes. An der richtigen Stelle steht ein grünes Geist-Depot mit dem Satz „Kein Weg zum HQ – baue ein Depot hier“. Ist die Lücke zu groß für ein Depot, zeigt die Karte eine Kette von bis zu 3 Geist-Depots.
- **Ein Schritt im Panel:** Das Panel des Gebäudes nennt die eine Ursache und den einen Schritt. „Depot setzen ›“ wählt das Depot und legt die Vorschau auf das Geist-Feld; du bestätigst mit ✓. Dieselbe Meldung steht unten auf der Karte („2 Gebäude ohne Weg zum HQ · Depot setzen ›“).
- **Gekappt ist keine Lücke:** Hat ein Saboteur eine Verbindung gekappt, zeigt das Panel „Verbindung gekappt“ und wann es wieder fließt – kein Geist-Depot.
- **Vorwarnung, bevor Munition ausgeht:** Sinkt der Vorrat eines Turms in der Welle, zeigt er „Reicht noch ~40 s“ im Panel und „~40 s“ über dem Turm. Unten auf der Karte steht eine Meldung („Munition reicht noch ~20 s“) mit demselben Schritt wie die Leer-Warnung (z. B. „Baue eine Werkstatt für Bolzen“). Die Warnung kommt ab 45 s Restzeit.

## v0.123.1 – 2026-12-04 · Volle Seilbahn gibt einen Rat, den es gibt
- Ist die Seilbahn auf dem Bergpass voll, rät das Panel nicht mehr zu einem Ausbau (die Seilbahn hat keinen). Es sagt jetzt: „Die Seilbahn trägt nur 2 Lieferungen je Sekunde. Versorge einen Teil der Türme über ein Depot.“ Auch auf Englisch.

## v0.123.0 – 2026-12-04 · Alle Türme zeigen ihren Pfad
- **Dampfmörser:** Sprengkraft legt Messing-Bänder um das Rohr (II) und einen Messing-Kranz an die Mündung (III). Taktik bringt einen Rauch-Kessel (I), drei Haftminen auf dem Sockelrand (II) und das Zwillingsrohr (III).
- **Flammenwerfer:** Glut macht den Tank größer (I), stellt einen zweiten Tank daneben (II) und lässt beide glühen, solange Brandöl da ist, mit dauernder Zündflamme (III). Druck bringt ein Manometer (I), eine lange, schmale Düse mit Messing-Spitze (II) und die Doppeldüse (III).
- **Tesla-Spule:** Kette macht die Kugel größer (I) und setzt zwei (II) oder drei Neben-Kugeln auf die Spule (III); beim Gewitterturm springt alle 2,5 s ein Funke zwischen ihnen. Überladung bringt einen Eisen-Ring (I), eine Gabel zum Ziel (II) und einen Ring, der bei jedem Puls wächst (III).
- Zusammen mit dem Sockel aus v0.122.0 siehst du an jedem Turm Stufe und Pfad ohne Panel.

## v0.122.0 – 2026-12-04 · Türme zeigen ihren Ausbau
- **Der Sockel zeigt die Stufe:** Jeder Turm steht auf einem Sockel, der mit dem Ausbau wächst. Stufe 0: schlichte Platte. Stufe I: Messing-Ring. Stufe II: Zahnkranz aus Messing. Stufe III (Meister): größerer Zahnkranz mit einer Signallampe im Licht des Kapitels. Es zählt der höher ausgebaute Pfad.
- **Die Armbrust zeigt ihren Pfad:** Präzision macht den Schaft länger (I), gibt ihr eine Kupfer-Spitze und einen doppelten Bogen (II) und ein Zielrohr (III). Kadenz gibt ihr ein Magazin (I), drei Bolzen im Fächer (II) und eine Trommel, die sich bei jedem Schuss dreht (III). Beide Pfade sind zugleich zu sehen.
- So erkennst du auf der Karte ohne Panel, welcher Turm wie weit ausgebaut ist. Der alte Ring aus Bogen-Stücken entfällt.

## v0.121.0 – 2026-12-04 · Kapitel II sieht anders aus: Küste, Gebirge und Netzlicht
- **Licht nur, wo dein Netz reicht:** In Kapitel II liegt die Karte in der Dämmerung. Jedes Depot und das HQ sind Lampen. Baust du ein neues Depot, öffnet sich sein Lichtkreis. So siehst du ohne Netz-Ansicht, welches Land versorgt ist. Kappt ein Saboteur eine Verbindung, geht dort das Licht aus.
- Gegner-Pfad und Tore bleiben auch im Dunkeln gut sichtbar. Mit offener Netz-Ansicht ist die Dämmerung schwächer.
- **Probe „Lebendiges Netz“ (Kohlental):** Auch hier gibt es jetzt das Netzlicht. Die Wege liegen jetzt unter den Gebäuden, die Loren und Züge fahren darüber.
- **Jedes Kapitel hat seinen eigenen Boden:** Kapitel II liegt auf kühlem Schiefer statt auf dunkler Kohle-Erde. Der Gegner-Pfad ist Schotter, die Wälder sind Kiefern, das Meer zeigt helle Gischt.
- **Höhenlinien:** Auf freien Feldern zeigen Höhenlinien kleine Hügel. Im Gebirge (Bergpass, Ausgeschöpft) liegen sie eng (steil), an der Küste (Salzküste, Vorposten, Hafenfestung) weit (flach).
- **Schon in der Kampagne:** Die Karten-Pläne zeigen Boden, Wald und Wasser in den Farben ihres Kapitels. Man sieht schon in der Liste, welche Karte an der Küste liegt.
- Kapitel I (Karten 1–5) sieht aus wie bisher. Die Farben für Kapitel III (Winterfront) liegen schon bereit.
- **Messingküste verzeiht einen kleinen Fehler:** Die Gegner haben 2 % weniger Leben (Kampagne). Wer nach Welle 6 einmal 50 Gold falsch ausgibt, kann die Karte trotzdem gewinnen. Der Mörser bleibt Pflicht.

## v0.120.0 – 2026-12-04 · Bergpass mit Steigung und Seilbahn (Codex #97)
- **Bergpass mit echter Idee:** Auf den markierten Steigungen laufen Träger 40 % langsamer. Neu: die **Seilbahn** (140 Gold, 7 Felder Reichweite, wenig Durchsatz) überspannt die Steigung. Umweg zu Fuß oder teure Seilbahn – du entscheidest.
- Bergpass-Herausforderung jetzt „höchstens 4 Depots“.

## v0.119.0 – 2026-12-04 · Kampagne mit Kapitel-Köpfen
- **Jedes Kapitel ist eine eigene Welt:** Über den Karten jedes Kapitels steht jetzt ein großer Kopf mit dem Titelbild: „KAPITEL I · Kohlerevier“ (Zug im Kohlerevier), „KAPITEL II · Küste und Gebirge“, „KAPITEL III · Winterfront“.
- **Fortschritt auf einen Blick:** Der Kopf zeigt die Sterne des Kapitels auf der gewählten Schwierigkeit („★ 3 / 15 · 5 Karten“). Ein gesperrtes Kapitel ist grau und nennt die Bedingung („Gewinne zuerst Eisenkessel“). Kapitel III zeigt „Kommt bald“.
- **Gleich am richtigen Ort:** Ist deine nächste Karte in Kapitel II, öffnet die Kampagne dort.
- Die Bilder laden erst, wenn ihr Kopf ins Bild kommt; bis dahin zeigt der Kopf die Bodenfarbe des Kapitels. Die Leiste mit Schwierigkeit und Start deckt die Karten darunter jetzt ganz ab.
- Englisch: „CHAPTER I · Coal country“ usw.

## v0.118.0 – 2026-12-04 · Probe: Fabriken im Takt (Karte 1 „Kohlental“)
- **Licht zeigt Arbeit:** Jede Fabrik hat ein Licht an ihrem Merkmal: Fenster am Sägewerk, Esse an der Werkstatt, Glut am Schornstein der Schmelze, Gussform in der Gießerei, Ventil an der Raffinerie, Kolben im Labor (türkis). Arbeitet sie, glüht das Licht orange und wird mit jedem Stück heller, bis das Stück fertig ist.
- **Dunkel heißt Stillstand:** Wartet eine Fabrik auf Rohstoffe, ist ihr Lager voll oder ist sie pausiert, ist das Licht aus. Du siehst ohne Schild, welche Fabrik steht.
- **Rauch je Stück:** Jedes fertige Stück schickt ein Wölkchen aus Schornstein oder Esse. Sägewerke und Minen rauchen nicht. Viele Fabriken auf einmal: höchstens 24 Wolken, dann nur jedes zweite Stück.
- Teil der Probe „Lebendiges Netz“ (Wege und Züge aus v0.116.0). Nur ein Bild: Balance und Spielstände bleiben gleich, andere Karten sehen aus wie bisher.
- **Probe:** `?probe=kohlental`.

## v0.117.0 – 2026-12-04 · Probe: Der Verbund teilt ein Magazin (Karte 8 „Ausgeschöpft“)
- **Ein Magazin für den ganzen Verbund:** Gleiche Türme, die sich berühren, teilen jetzt ihre Munition. Der Turm vorne am Pfad, der am meisten schießt, bekommt sie von seinen Nachbarn. Alle Türme eines Verbunds sind gleich voll.
- **Eine Fahrt, volle Ladung:** Der Verbund fordert als einer an. Ein Träger bringt bis zu 3 Munition auf einmal (2 bei zwei Türmen) und belastet die Depots auf dem Weg nur einmal. Hinter einem vollen Depot kommt so etwa dreimal so viel Munition an wie bei einzelnen Türmen.
- **Die Kehrseite:** Ein Verbund hängt an einem Weg. Kappt ein Saboteur die Verbindung oder wird der Wald leer, stehen alle seine Türme zugleich leer. Bündeln ist damit eine Netz-Entscheidung.
- **Du siehst es:** Das Turm-Panel zeigt „Verbund +8 % Feuerrate · 3 je Fahrt“. Baust du einen Turm an einen anderen, sagt die Meldung „Verbund: 3 Türme · +8 % Feuerrate · 3 je Fahrt“. Die Lernkarte „Neu: Verbund“ erklärt das Magazin.
- Nur auf Karte 8, Karten 1–7 und 9–10 bleiben gleich. Spielstände bleiben gültig. Balance Karte 8: Hauptbot gewinnt weiter (Normal 17 ♥, Leicht 30 ♥).
- **Probe:** `?probe=ausgeschoepft`.

## v0.116.2 – 2026-12-04 · Fehler: Rat ohne Munition, Ursache bei Schnitt
- **Ausgeschöpft:** Reicht die Munition laut Prognose nicht, rät die Zeile eines neuen Gegners nicht mehr zu neuen Türmen (eine neue Armbrust bliebe leer). Ist ein Feld leer oder steht ein Werk außerhalb des Netzes, nennt die Vorschau die Ursache auf jeder Schwierigkeit: „Holz fehlt: Das Feld ist leer. Reiß das leere Werk ab und baue auf dem nächsten Feld.“
- **Vorposten:** Hängt ein Turm hinter einer gekappten Verbindung, sagt das Turm-Panel „Engpass: Verbindung gekappt · noch 42 s“ statt „Vorposten überlastet“. Du baust also nicht mehr das falsche Gebäude aus.

## v0.116.1 – 2026-12-04 · Salzküste: Die Lagune sperrt Lieferwege (Codex #96)
- Salzküste: Die Lagune sperrt jetzt auch Lieferwege. Kohle liegt östlich der Lagune – dein Netz muss um das Wasser herum.

## v0.116.0 – 2026-12-04 · Probe: Lebendiges Netz – Wege wachsen mit dem Verkehr (Karte 1 „Kohlental“)
- **Wo viel fährt, wird gebaut:** Jede Strecke, auf der Träger laufen, ist ein Weg. Ein neuer Weg ist ein gestrichelter **Pfad**. Ab 30 Gütern je Minute wird er ein kupferner **Karrenweg**, ab 70 ein **Gleis** mit Schwellen und zwei Messing-Schienen. Ein Weg wächst nur und schrumpft nie – nur der Abriss nimmt ihn mit.
- **Du siehst den Wechsel:** Die neue Stufe zieht sich in gut einer Sekunde von der Quelle zum Ziel, vorne ein Funke.
- **Die Träger passen zum Weg:** Auf dem Pfad die runde Kiepe wie bisher, auf dem Karrenweg eine **Lore**, auf dem Gleis ein **Zug** – eine kupferne Lok mit Messing-Kessel und Dampfwölkchen zieht die Wagen. Das Gut ist auf jedem Wagen zu sehen.
- **Ein Blick zeigt die Hauptstrecken:** Die Strecke zwischen HQ und erstem Depot ist bald ein Gleis, ein einzelner Turm hängt an einem Pfad. Gesperrte oder gekappte Wege werden blass.
- Nur ein Bild: Die Regeln und die Balance von Kohlental bleiben gleich (Test: gleiche Partie mit und ohne). Spielstände bleiben gültig.
- **Probe:** `?probe=kohlental`. Sagt sie dir zu, kommen die Wege auf alle Karten, danach Fabriken mit Licht und Rauch im Takt.

## v0.115.1 – 2026-12-04 · Saboteur: Du siehst vorher, wohin er will
- **Vor der Welle:** Kommen in der nächsten Welle Saboteure, steht unten links „⚠ Saboteure in Welle 7 · Zeigen ›“. Ein violetter Ring markiert schon in der Bauphase die Verbindung, auf die sie zielen. Ein Turm dort stoppt sie.
- **Während eines Schnitts:** Die Zeile sagt „Verbindung gekappt · noch 42 s“.
- **„Zeigen ›“** fährt die Kamera zur Verbindung und zeigt 3 s lang die Netz-Ansicht – du findest den Schnitt auch, wenn du gerade woanders hinsiehst.
- Auch auf Englisch. Antwort auf den QA-Test der Saboteur-Probe (Note 6: „Ich fand die gekappte Verbindung nicht“).

## v0.115.0 – 2026-12-04 · Probe: Verbund – gleiche Türme nebeneinander schießen schneller (Karte 8 „Ausgeschöpft“)
- **Zwei gleiche Türme, die sich berühren, bilden einen Verbund** – auch schräg. Jeder Nachbar gibt **+8 % Feuerrate**, höchstens 4 Nachbarn zählen (+32 %).
- **Die Entscheidung:** Ein Verbund schießt schneller, braucht aber mehr Munition an einer Stelle und deckt weniger Pfad als einzeln verteilte Türme. Bündeln oder verteilen?
- **Du siehst den Verbund auf der Karte:** eine Messing-Klammer mit zwei Nieten zwischen den Sockeln. **Vorher:** Beim Bauen zeigt der Geist die Klammern gestrichelt, und der Knopf sagt „Bauen · Verbund +8 %“.
- **Im Turm-Panel** steht die Zeile „Verbund“ („+16 % Feuerrate“ oder „je Nachbar +8 % Feuerrate“). Feuerrate, Verbrauch und die Nachschub-Prognose rechnen den Verbund mit.
- Lernkarte „Neu: Verbund“ nach Welle 1. Alles auch auf Englisch. Zusammen mit den Veteranen ist Karte 8 jetzt die Probe „Türme mit Charakter“. Die anderen Karten bleiben ohne Verbund.

## v0.114.0 – 2026-12-04 · Neue Karte 7 „Salzküste“ (Codex #95)
- **Karte 7 „Salzküste“:** Ein langer Küstenweg umschließt eine Lagune. Wasser versperrt Bauplätze – plane dein Netz um die Lagune herum. Freigeschaltet nach dem Bergpass.
- Lernkarte „Neu: An der Lagune“. Herausforderung für den dritten Stern: Kein Tor verliert mehr als 1 ♥. Auch auf Englisch.

## v0.113.0 – 2026-12-04 · Probe: Veteranen – Türme steigen im Rang auf (Karte 8 „Ausgeschöpft“)
- **Türme sammeln Erfahrung.** Nach 12, 30 und 60 besiegten Gegnern steigt ein Turm auf **Rang I, II und III**. Je Rang macht er **10 % mehr Schaden**.
- **Du siehst den Rang auf der Karte:** 1–3 Messing-Winkel links am Sockel, bei Rang III leuchtet der oberste hell. Beim Aufstieg zeigt ein Ring mit „Rang II“ den Moment.
- **Im Turm-Panel** steht die Zeile „Rang“ mit Bonus und Fortschritt („II · +20 % Schaden · 35 / 60“), ein dünner Messing-Balken zeigt den Weg zum nächsten Rang.
- **Abriss tut weh:** Die Abriss-Bestätigung sagt „Rang II geht verloren“. Auf „Ausgeschöpft“ wird das zur Entscheidung: Das Netz wandert zu neuen Feldern – verlegst du die Werke oder die Türme?
- Lernkarte „Neu: Veteranen“ nach Welle 3, Meldung beim ersten Aufstieg. Alles auch auf Englisch. Die Karten 1–7, 9 und 10 bleiben ohne Ränge.

## v0.112.1 – 2026-12-04 · Saboteur: Ein Schnitt tut jetzt weh
- **Eine gekappte Verbindung trägt jetzt 50 s lang nichts** (vorher 30 s). Die Messung zeigte: Mit 30 s war der Vorposten mit Saboteuren *leichter* als ohne, weil jeder Saboteur 5 Gold bringt und der Schnitt kaum wirkte. Jetzt kostet ein verbundenes Netz ohne Turm an der Kreuzung spürbar Leben.

## v0.112.0 – 2026-12-04 · Probe-Link: neue Karten direkt anspielen
- **Eine Probe startet mit einem Link**, auch wenn die Kampagne die Karte noch nicht geöffnet hat: `…/supply-line/?probe=vorposten` startet den Vorposten mit dem Saboteur. So lässt sich jede neue Idee in 10 Minuten testen, ohne die Karten davor zu spielen.
- Läuft eine Partie auf einer anderen Karte, fragt das Spiel zuerst („Deine laufende Partie geht verloren“). Lädt das iPad die Seite neu, geht die Probe-Partie weiter und startet nicht von vorn.

## v0.111.0 – 2026-12-04 · Probe: Der Saboteur greift dein Netz an (Karte 9 „Vorposten“)
- **Neuer Gegner Saboteur** (violett, ab Welle 7 auf dem Vorposten). Er läuft nicht nur zum Tor: An der ersten Depot-Verbindung nahe am Pfad hält er an und kappt sie. **Die Verbindung trägt dann 30 s lang nichts.** Danach geht sie von selbst wieder.
- **Du siehst sein Ziel vorher:** Ein violetter Ring zeigt auf der Karte, welche Verbindung er kappen will. Während er arbeitet (2,5 s), steht er still, und ein Bogen zeigt, wie weit er ist.
- **Gekappte Verbindungen** sind rot gestrichelt und tragen ein Schild „gekappt · 28 s“. Eine Meldung sagt, wenn es passiert. Hinter einer gekappten Verbindung kannst du nicht weiterbauen.
- **Gegenmaßnahme:** Baue einen Turm dort, wo eine Verbindung den Pfad kreuzt. Ein Treffer während der Arbeit verhindert den Schnitt. Auf dem Vorposten wird die Wahl damit schärfer: Verbundene Netze bringen Granaten, aber die Brücke zwischen den Netzen ist angreifbar.
- Lernkarte „Neu: Saboteur“ nach Welle 6, Zeile in der Wellen-Vorschau („kappt eine Verbindung“). Alles auch auf Englisch.

## v0.110.0 – 2026-12-04 · Sperren zeigt, was es bringt
- **Eine Sperre sagt jetzt, was sie ändert.** Tippe in der Netz-Ansicht auf den Punkt zwischen zwei Depots. Die Meldung nennt das Depot, das frei wird, mit Auslastung vorher und nachher, und den Umweg: „Verbindung gesperrt · HQ 100 % → 70 % · Umweg +1 Depot“.
- Läuft ein anderes Depot durch die Sperre voll, steht es dabei („Depot dann voll“). Lief über die Verbindung zuletzt nichts, sagt die Meldung das auch. So wird Sperren eine Wahl zwischen kurzem Weg und freiem HQ.
- Alles auch auf Englisch.

## v0.109.0 – 2026-12-04 · Karte 6 „Bergpass“ (Codex #94, Probe)
- **Neue Karte 6 „Bergpass“** (Kapitel II) nach dem Eisenkessel: enge Kehren im Gebirge, Wälder und Rohstoffe liegen weit auseinander. Herausforderung: höchstens 5 Depots.
- Gebirgskarten haben eine eigene, kühlere Bodenfarbe.
- Die Karten 8–10 rücken in der Kampagne einen Platz nach hinten. Steigungen und Seilbahn folgen.

## v0.108.0 – 2026-12-04 · Karte 10 „Hafenfestung“: das Finale von Kapitel II (Probe)
- **Neue Karte „Hafenfestung“** nach dem Vorposten. Neu: **drei Fronten.** Die Gegner landen an 3 Stegen im Hafen und ziehen in einer S-Kurve nach Osten. Jede Front hat ihr eigenes Tor: Nordtor, Mitteltor, Südtor.
- **Dein HQ steht in der Mitte.** Ein Turm zwischen zwei Fronten trifft beide. Die Nordfront erreichst du vom HQ aus, die Südfront braucht zuerst ein Depot. Erz liegt im Norden, Kohle im Süden: Für Granaten muss dein Netz in beide Richtungen wachsen.
- **3 Bosswellen:** Dampfkolosse in Welle 10 und 13, im Finale (Welle 15) 2 Dampfkolosse und der Eiserne Leviathan.
- **Dritter Stern: Keine Front darf brechen.** Die Herausforderung heißt „Kein Tor verliert mehr als 2 ♥“. Die Zeile zur Herausforderung zeigt das schwächste Tor („Schwächstes Tor: 1 von 2 ♥ verloren“). Tipp: Sichere zuerst den Süden, dann Kette B und je einen Mörser für jede Front.
- Die Wellen-Vorschau zählt die Gegner in 3 Spalten (Nord, Mitte, Süd).
- **Fehler behoben:** Auf Normal stand unter „Prognose: … leer“ manchmal das Wort „null“. Jetzt steht dort nichts.
- Nach dem Sieg: „Alle drei Fronten stehen – Kapitel II ist gewonnen.“ Alles auch auf Englisch. Die Karten 1–9 bleiben, wie sie sind.

## v0.107.0 – 2026-12-04 · Karte 9 „Vorposten“: ein zweites HQ (Probe)
- **Neue Karte „Vorposten“** nach „Ausgeschöpft“. Neu: **ein zweites, kleines HQ.** Der Vorposten steht im Osten zwischen zwei Pfaden. Die Gegner kommen zuerst an ihm vorbei, erst danach am HQ.
- **Der Vorposten hat ein eigenes Lager** (20 Bolzen zum Start, Platz für 80 je Gut) und ein kleines eigenes Netz. Du baust ihn aus wie ein Depot. Auf dem Schild steht „V“.
- **Zwei Netze oder eins?** Erz liegt nur am HQ, Kohle nur am Vorposten. Getrennt halten dich Armbrüste knapp über Wasser. Verbindest du beide Netze mit Depots, bekommst du Granaten und Mörser – das kostet aber Gold, bevor es hilft.
- **Dritter Stern:** höchstens 4 Depots. Tipp: Mit „Depot II“ reicht jedes Depot weiter.
- Alles auch auf Englisch. Die Karten 1–5 bleiben, wie sie sind.

## v0.106.0 – 2026-12-04 · Kapitel II beginnt: Karte 8 „Ausgeschöpft“ (Probe)
- **Neue Karte „Ausgeschöpft“:** ein altes Bergbautal nach dem Eisenkessel. Neu: **Felder versiegen.** Jedes Rohstofffeld hat einen Vorrat. Die Zahl unter dem Feld zeigt, wie viel es noch hergibt, der Balken darunter den Rest.
- **Dein Netz muss wandern:** Die kleinen Wälder am HQ sind nach wenigen Wellen leer. Die großen Felder liegen weit draußen – baue rechtzeitig Depots dorthin. Ein leeres Feld wird grau, seine Werke stehen still und zeigen ein graues Abzeichen. Reiß sie ab, dann bekommst du Gold zurück.
- **Vorher wissen, wann es knapp wird:** Tippe auf ein Sägewerk, eine Mine oder eine Zeche. Die Zeile „Vorrat“ sagt zum Beispiel „292 Holz · noch ~5 Wellen“. Ist ein Feld leer, sagt es eine Meldung, und die Wellen-Vorschau nennt das leere Feld als Grund.
- **Dritter Stern:** höchstens 4 Sägewerke gleichzeitig.
- In der Kampagne steht über der Karte die Überschrift „Kapitel II · Küste und Gebirge“. Alles auch auf Englisch.
- Die Karten 1–5 bleiben, wie sie sind.

## v0.105.2 – 2026-12-04 · Feedback senden ist robuster (Codex #93)
- **Feedback senden ist robuster:** Das Spiel merkt sich die Bildschirmgröße ohne Bildschirmtastatur, und ein blockiertes Fenster führt nicht mehr zu einem Fehler. Die Partie bleibt beim Zurückkehren unverändert.

## v0.105.1 – 2026-12-04 · Nach dem ersten Sieg: Menü und Endfenster sagen dasselbe
- **Das Menü schickt dich nicht zurück auf Karte 1:** Nach dem ersten Sieg auf Leicht nennt das Hauptmenü „Nächste Karte · Messingküste · Normal“, wie das Endfenster. Auch die Kampagne wählt die Messingküste. Vorher stand dort Kohlental, weil auf Normal noch kein Stern da war.
- **Dein Sieg bleibt sichtbar:** Hast du auf Normal noch keinen Stern, zeigt der Knopf „Kampagne“ die Sterne der anderen Stufe mit ihrem Namen („★ 2 von 15 Sternen · Leicht“).
- **Der Wechsel auf Normal kommt mit Ansage:** Im Endfenster steht unter den Sternen „Ab jetzt Normal: 20 ♥ statt 30 · 260 Gold statt 320 · Gegner +33 % Lebenspunkte“. Der Knopf heißt wieder „Weiter: Messingküste ›“, und „Zum Hauptmenü“ passt wieder ganz in seinen Knopf.

## v0.105.0 – 2026-12-04 · Der Rat der Wellen-Vorschau führt zum Ziel
- **Ein Tipp auf den Rat bringt dich hin:** Rät die Vorschau „HQ ausbauen“ oder „Depot ausbauen“, sagt der Knopf jetzt, wohin er führt. „Labor ›“: Fehlt das Labor, ist das Labor zum Bauen gewählt. „Forschung ›“: Die Forschung öffnet sich beim fehlenden Knoten (zum Beispiel „Depot II“). „HQ ›“: Die Karte zeigt das HQ, und sein Panel mit dem Ausbau ist offen.
- **„Kurz leer“ zeigt, wann die Türme voll sind:** Statt „rufe, wenn die Türme voll sind“ steht da „Türme zu 64 % voll · rufe bei 100 %“. Sind sie voll: „Türme voll · rufe jetzt die Welle“.
- Gilt überall, wo die Vorschau einen Bau-Schritt nennt (Leicht und die erste Partie). Die Balance bleibt gleich.

## v0.104.1 – 2026-12-04 · Netz-Ansicht: Ein Tipp auf ein Gebäude öffnet das Gebäude
- **Kein Sperren aus Versehen mehr:** Lag der Sperr-Punkt einer Verbindung auf einem Gebäude (zum Beispiel einer Werkstatt neben dem HQ), sperrte ein Tipp auf das Gebäude die Verbindung. Jetzt öffnet ein Tipp auf ein Gebäude immer sein Panel.
- **Der Sperr-Punkt rückt auf ein freies Feld:** Steht in der Mitte einer Verbindung ein Gebäude, sitzt der Punkt auf der Linie daneben, auf dem nächsten freien Feld.

## v0.104.0 – 2026-12-04 · Die erste Partie startet auf „Leicht“
- **Neu im Spiel? Dann startet „Spielen“ auf Leicht.** Der Knopf im Hauptmenü sagt es: „Kohlental · Leicht · mit Tutorial“. Das gilt bis zu deinem ersten Sieg. Wählst du in der Kampagne selbst eine Schwierigkeit, gilt deine Wahl.
- **Nach dem ersten Sieg geht es auf Normal weiter:** Der Hauptknopf im Endfenster heißt „Auf Normal: Messingküste ›“. Die Schwierigkeit wählst du wie bisher in der Kampagne.
- Die Hilfen der ersten Partie (der Countdown wartet, der Gold-Tipp) gelten jetzt auch auf Leicht.
- Hast du schon einen Sieg, ändert sich für dich nichts. Normal und Eisern bleiben, wie sie sind.

## v0.103.0 – 2026-12-03 · Erstspieler-Pass, Teil 3: Ring und Text verlangen dasselbe
- **Die dritte Armbrust ist ein eigener Schritt im Tutorial:** Nach dem Depot zeigt der Ring auf „Armbrust“, dann auf ein Feld am Pfad, dann auf „✓ Bauen“. Erst die letzte Karte zeigt auf „Welle 2 rufen“. Vorher zeigte der Ring auf die Welle, während der Text mehr Armbrüste verlangte.
- **Das Tempo lernst du in Welle 1:** Sobald 3 Gegner besiegt sind, zeigt die Karte auf den Tempo-Knopf. Nach einem Tipp darauf läuft die Welle schneller, und die Karte ist wieder ruhig.
- **Ein Rat nennt, was ihm noch fehlt:** Rät die Wellen-Vorschau „HQ ausbauen“ oder „Depot ausbauen“ und der Ausbau ist noch nicht erforscht, steht dahinter „baue zuerst ein Labor und erforsche „Depot II““.
- Die Balance der Karten 1–5 bleibt gleich.

## v0.102.1 – 2026-12-03 · Erstspieler-Pass: Wortlaut des Gold-Tipps
- Der Tipp der ersten Partie bei fehlender Munition sagt jetzt „Tippe auf die Vorschau unten rechts, sie sagt, was hilft“. Vorher versprach er einen Bau, auch wenn die Vorschau nur „rufe, wenn die Türme voll sind“ riet.

## v0.102.0 – 2026-12-03 · Erstspieler-Pass, Teil 2: Gold nicht liegen lassen
- **Die erste Partie sagt dir, wenn Gold liegen bleibt:** Solange du noch keine Karte gewonnen hast, erscheint in jeder Bauphase ab Welle 2 ein Tipp, sobald du 150 Gold oder mehr übrig hast: „Du hast 400 Gold übrig. Baue mehr Armbrüste am Pfad, denn jede Welle wird stärker.“
- Fehlt deinen Türmen Munition, schickt dich der Tipp zur Wellen-Vorschau – sie sagt, was hilft. Sind Turm-Ausbauten frei (nach Welle 4), nennt der Tipp auch den Ausbau.
- **Klarere Worte in der Vorschau:** „Hilft jetzt am meisten: Ausbau „Langer Lauf“ (Armbrust, 25 Gold). Tippe dazu auf den Turm.“ statt „Mehr Munition rettet weniger: …“. Daneben steht dann nicht mehr „Zuerst Nachschub, dann Türme“.
- **Labor-Karte:** Der Tipp sagt jetzt „Das Labor verbraucht Bolzen. Forsche, wenn deine Armbrüste voll bleiben“ statt „Forsche jetzt“.
- **Hauptmenü:** Bis zum ersten Sieg heißt der Hauptknopf „Spielen“, nicht „Nächste Karte“.
- Die Balance der Karten 1–5 bleibt gleich. Der Gold-Tipp erscheint nur in der ersten Partie auf Kohlental (Normal).

## v0.101.0 – 2026-12-03 · Erstspieler-Pass, Teil 1: Einstieg ohne Erklärung
- **Ein Knopf zum Start:** Wer das Spiel zum ersten Mal öffnet, sieht im Hauptmenü nur „Spielen · Kohlental · mit Tutorial“. „Kampagne“ kommt nach dem Tutorial, „Kommandant“ mit dem ersten Stern.
- **Das Tutorial zeigt, wohin du tippst:** Die Markierung wandert vom Bau-Knopf zum Feld und dann zum Knopf „✓ Bauen“. Ein goldener Ring pulsiert an jeder Stelle, die du antippen sollst.
- **Kürzere, einfachere Texte:** Jede Karte hat höchstens 2 kurze Sätze. Ein Zwischenschritt mit „Weiter“ ist weg – bis zur ersten Welle sind es jetzt 15 statt 16 Tipps.
- **Die erste Welle gehört dir:** Während Welle 1 läuft, gibt es keine neue Aufgabe. Danach steht groß „Welle 1 geschafft!“ auf der Karte, erst dann kommt das Depot.
- **Das Tempo kommt zum Schluss:** Die letzte Karte zeigt auf den Tempo-Knopf, während Welle 2 läuft.
- **Die erste Partie verzeiht:** Solange du noch keine Karte gewonnen hast, wartet der Countdown auf Kohlental (Normal) immer auf dich. Die Wellen-Vorschau nennt dann auch den Bau-Schritt („baue eine Armbrust mehr am Pfad“). Gegner, Gold und Leben bleiben wie auf Normal.
- **Leben sind überall ein Herz:** In der Kopfleiste steht jetzt ♥ wie am Tor und in den Meldungen.
- Die Vorschau rät bei einem neuen Gegner keinen Turm-Ausbau mehr, solange der Ausbau noch gesperrt ist (Kohlental, vor Welle 4: „Kadenz“).
- Nach einer Niederlage heißt der Hauptknopf im Menü „Nochmal spielen“ statt „Nächste Karte“.
- Die Balance der Karten 1–5 bleibt gleich.

## v0.100.0 – 2026-12-03 · Lieferwege: Umweg und Sperre
- **Träger weichen aus:** Ist ein Depot auf dem Weg ausgelastet, fahren die Träger über freie Depots – wenn der Umweg höchstens 2 Depots länger ist. Ein volles HQ in der Mitte bremst dein Netz also nicht mehr, wenn es einen Weg außen herum gibt.
- **Verbindungen sperren:** In der Netz-Ansicht liegt in der Mitte jeder Verbindung zwischen zwei Depots ein Punkt. Ein Tipp sperrt die Verbindung (Schloss, graue Linie), die Träger nehmen dann einen anderen Weg. Ein zweiter Tipp gibt sie frei. Die einzige Verbindung zu einem Depot lässt sich nicht sperren.
- **Die Netz-Ansicht zeigt, wo Güter fließen:** Verbindungen mit Verkehr leuchten in Messing und laufen in Fahrtrichtung, ruhige Verbindungen sind schwach.
- Alte Spielstände laden ohne Sperren weiter. Die Balance der Karten 1–5 bleibt gleich.

Ältere Versionen (vor v0.100.0): `CHANGELOG_ARCHIV.md`.
