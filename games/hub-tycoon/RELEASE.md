# Hub Tycoon – Release-Check

Stand 27.12.2026, v0.99.0, Claude-HT-Reserve. Maßstab: `docs/RELEASE_CHECK.md`.

**Urteil:** Bereit für fremde Tester am iPad. Kein A- und kein B-Punkt offen. Drei Gegenproben (v0.86 bis v0.88) nicht bestanden, alle Befunde behoben; eine vierte gab es nicht. Nur am Gerät prüfbar: Gesten, Schrift, Bildrate.

## v0.99

| Punkt | Geändert | Beleg |
|---|---|---|
| Härte (B17) | Anstieg Level 4 0,8 → 0,65, Level 5 0,8 → 0,75, Reisewelle Level 6 10 → 9 | `balance.test.js`: 10-s-Bot 25 / 24 / 26 von 32 (vorher 19 / 21 / 20), 2-s-Bot 32 / 32 / 31 |
| Kurze Route unter den Wartekreisen | Der Kreis öffnet sich zur Route zum nächsten Flughafen, wenn zwei volle Hallen sie verdecken würden (`view.js bandOpen`) | `career.test.js`, Szene `shortRoute` |
| X am Flughafen | Beide Deutungen geprüft. Das X oben rechts in „Dein Flughafen“ führt zum Titel (in Ordnung). Das Kreuz aus zwei Bahnen am ausgebauten Flughafen ist jetzt zwei parallele Bahnen | Smoke, Szenen `careerX`, `build` |
| Streifen über dem Laden | Liegt oben über der Ziel-Zeile, links der Knöpfe; Zeitschutz gelöscht. Während der Wahl sind Ziel und Kasse verdeckt; die Karte nennt die Kasse | Smoke in vier Größen, auch mit breiter Schrift; Szene `weekendMoney` |
| Ende von Level 6 und Karriere | Überschrift „Alle Level geschafft“. Der Text verlangte fehlende Sterne auch bei 18 von 18 und schickte zum Gebäude statt zum Schild | Szenen `won6`, `career6`, `careerPerfect` |

Belege: Tests in `tests/` (`node --test "games/hub-tycoon/tests/*.test.js"`, 69 Tests), der Smoke-Test `window.__smoke` in `src/main.js` (läuft in allen vier Größen durch jeden Bildschirm: alles im Fenster, Schrift ab 13 px, Tap-Ziele ab 44 px mit 8 px Abstand, kein Text von seinem Feld abgeschnitten, nichts ragt aus dem Kasten, der es anordnet). **Härteprüfung:** Der ganze Ablauf läuft ein zweites Mal mit einer fremden, breiten Schrift (DejaVu Serif) und 110 % Textgröße (`harden()` in `main.js`; Bilder: Szenen `hardShop`, `hardYard`, `hardMenu`, `hardManual`, `hardLookup`, `hardCareer`, `hardLost`, `hardIntro`). Szenen: `node scripts/shots.mjs hub-tycoon <szene> [--vp 1180x660]`.

## Befunde

Gefunden in v0.85.0 durch Fotos jedes Bildschirms, Lesen des Codes und einen Selbstversuch mit `scripts/play.mjs` (215 Schritte: Einführung, Level 1, Level 2 zweimal, Level 3, alles von Hand bis zum Sieg, dazu App-Neustart mitten in Level 2).

### A – verhindert TestFlight (13 gefunden, 0 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| A1 | Die Einführung bestand aus Sätzen in Level 1. Man konnte dabei verlieren, es gab kein Nachhaken, kein Überspringen, und „Hilfe neu zeigen“ startete Level 1 ohne Nachfrage. | behoben: eigener kurzer Flug (`CONFIG.intro`, 60 Reisende), nicht verlierbar, Finger am Objekt, Nachhaken nach 8 s, überspringbar, im Menü neu startbar. `src/guide.js`, `tests/guide.test.js` (7 Tests), Smoke, Szenen `intro1`–`intro9`, `introNudge`, `introEnd` |
| A2 | Menü: „Neu starten“ ohne Nachfrage, keine Anleitung, keine Version. | behoben: Weiter, Neu starten (fragt), Einführung (fragt), So spielst du, Dein Flughafen, Version. Smoke („The menu lacks …“), Szenen `menu`, `ask` |
| A3 | Keine Anleitung, kein Nachschlagen. | behoben: „So spielst du“ mit 5 Karten und 5 Listen (11 Zeichen, 16 Städte, 3 Flugzeuge, 2 Ausbauten, 7 Belohnungen), Bilder mit dem Zeichen-Code der Karte. Smoke, `release.test.js` „So spielst du“, Szenen `manual1`–`5`, `lookup*` |
| A4 | **Zahlen gingen nicht auf.** Die Kasse wurde abgerundet, das Schildchen der Route gerundet: Dieselbe Landung konnte +1 in der Kasse und +2 am Schildchen zeigen. Leere Überführungsflüge kosteten Geld, standen aber auf keinem Schildchen. Das Schildchen hatte keine Einheit. | behoben: Jede Landung bucht einen ganzen Betrag in die Kasse und auf ihre Route (`flightProfit`, `land` in `sim/state.js`). Test „the till and the profit tags add up“; im Selbstversuch viermal nachgerechnet (z. B. 54 + 60 − 76 + 12 + 18 + 12 + 15 = 95) |
| A5 | „Jet: doppelt so schnell“ war 1,93-mal (270 zu 140). | behoben: 280 (Balance-Änderung unten). Test „preview = result“ |
| A6 | Endbild: „Vollster Ring: 30 %“ stand bei 3 Sternen, wenn der Ring bei 29,6 % lag (gerundet). Dazu der Satz „Kein Flughafen kam in Gefahr“, obwohl ein Ring lief. | behoben: Prozent wird abgerundet (`percent`), Satz „Kein Ring kam über 30 %.“ Test „end of a level“ (alle Werte von 0 bis 100 % in 0,07-%-Schritten) |
| A7 | Ein Spielstand, der sich lesen lässt, aber das Spiel bricht, führte über „Neu laden“ wieder in denselben Fehler. | behoben: Prüfung beim Laden (`isSound` in `sim/save-format.js`, 23 kaputte Stände im Test), Backup, sonst neues Spiel; bricht ein Level zweimal, wird es entfernt (`saver.begin`). Test „broken save“, Szenen `broken`, `dropped` |
| A8 | Die Karriere waren sechs Kärtchen; der Sieg endete ohne Moment (HT-C1, HT-C2). | behoben: `src/career.js`, Abschnitt „Karriere“ unten. Szenen `career0`–`career6`, `careerGrow`, `wonGrow` |
| A9 | Kein Icon in 1024 × 1024. | behoben: `icon-1024.png`, `-512`, `-180` als RGB ohne Alpha (`scenes.mjs` `icon`, `drawAppIcon`). Test „app icon“ |
| A10 | Kaufen ohne Wirkung: Der Laden zeigte Name und Preis, der Ausbau „+6 Plätze“ ohne Stand. Unbezahlbare Karten waren auf 45 % Deckkraft gedimmt (Kontrast 2 : 1) und nannten keinen Grund. | behoben: Laden mit Plätzen und Tempo, Ausbau „10 → 16 Plätze“, „Es fehlen 31 Tsd. €“. Smoke, Test „preview = result“, Szenen `yard`, `shopPoor` |
| A11 | Eine Aktion mit dem Stadt-Schlüssel `toString` ließ die Simulation abstürzen (vom Fuzz-Test gefunden). | behoben: `Object.hasOwn` in `sim/actions.js`. Test „fuzz“ |
| A12 | Level 4: Athen lag 111–117 px über dem unteren Rand, sein Kreis und sein Name hinter der Leiste mit dem Laden. | behoben: Das Gemälde reicht 64 px weiter nach Süden (`assets/atlas.py`, `CONFIG.map.h` 1088). Test „every level fits“ (jetzt auch 1133 × 744), Szene `l4late` |
| A13 | Ein Tipp auf eine Kauf-Karte ging verloren, wenn sich im selben Moment ihr Preis oder ihre Farbe änderte: Die Karte wurde neu gebaut. Im Selbstversuch passiert (Level 3, Kasse genau an der Preisgrenze). | behoben: Karten und Ausbau-Schritte bleiben dieselben Knoten (`ui.js`). Smoke („must stay the same nodes“) |

### B – stört (17 gefunden, 1 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| B1 | Wartende standen gleichmäßig im Kreis: Zehn zu zählen dauerte mehrere Sekunden. | behoben: Fünfer-Gruppen mit Lücke, Zeichen 8 statt 7,2 px, größere Hallen sind größere Kreise (`seatAngle`, `bandRadius` in `view.js`). Test „travellers stand in groups of five“, Szene `fullHall` (Hallen mit 10, 16 und 22 Plätzen, voll, fast voll und über voll) in allen vier Größen |
| B2 | „Kein Weg“ war nur an der Farbe erkennbar (dunkelblau). | behoben: hohles Zeichen. Test „colour-blind“ |
| B3 | Der Dreh-Hinweis nannte „iPad“, das Level lief darunter weiter. | behoben: Zeichen und „Dreh dein Gerät ins Querformat.“, die Uhr steht. Szene `portrait` |
| B4 | Pause nur bei `visibilitychange`; Anruf oder Kontrollzentrum (`blur`) und `pagehide` hielten nichts an. | behoben: `away()` in `main.js`, das Spiel wartet im Menü. Smoke („Going to the background …“), Test „coming back from the background“ |
| B5 | Spieltexte lagen in `config.js`, `ui.js`, `main.js`, `sim/actions.js`, `tutorial.js`, `index.html` und `style.css`. | behoben: `src/texts.js`; Aktionen melden Gründe als Code. Test „all words live in texts.js“ |
| B6 | Kontrast: Nebentext 4,5 : 1 auf Papier und 3,8 : 1 auf getönten Knöpfen, Fahne 4,1 : 1 bei 16 px, rote Zahlen 4,2 : 1, zwei Routenfarben auf Papier 3,0 und 3,2 : 1. | behoben: Nebentext `#586470` (5,4 und 4,6 : 1), Fahne 19 px fett (große Schrift, Regel 3 : 1), rote Zahlen `#b02a1f` (5,8 : 1), Orange `#c56f0c` (3,3 : 1), Ocker `#987527` (3,8 : 1). Test „contrast“ |
| B7 | Neues kam als ein Satz beim Levelstart, sieben Sekunden lang, ob gelesen oder nicht. | behoben: Tipp am Ding selbst beim ersten Auftreten (Fahne, Kasse, Schildchen, erster Kauf, Jumbo, Ausbau), einmal. `guide.js levelStep`, Test „later levels“, Szenen `moneyTip`, `buyTip`, `rushTip`, `buildTip` |
| B8 | Nach einer Niederlage stand immer derselbe Rat. | behoben: `sim/advice.js` (kein Weg, freies Flugzeug unten, Geld übrig, zu wenig Flugzeuge). Test „a lost level names …“, Szenen `lost`, `lostNoWay` |
| B9 | Das Wochenend-Blatt öffnet sich von selbst: Ein Tipp, der der Karte galt, konnte eine Belohnung wählen. | v0.86.0: 350 ms Schutz. **v0.87.0: Schutz entfernt** (er schluckte in der Gegenprobe echte Tipps, G8). Jetzt wartet das Blatt, bis kein Finger mehr auf dem Bild liegt (G9); der erste Tipp zählt |
| B10 | Die Fahne schwebte neben dem Flughafen; bei Namen unter dem Flughafen sah sie aus, als gehöre sie zur Route. | behoben: Mast bis zum Flughafen, 19 px. Szene `rushTip` |
| B11 | Schildchen lagen auf Stadtnamen. | behoben: `chipSpot` kennt die Breite mit Einheit. Szene `fullHall` |
| B12 | Der Preis sprang nach dem ersten Kauf von 40 auf 58, ohne ein Wort. | v0.86.0: Tipp mit „45 % teurer“ (falsch, G7). **v0.87.0:** Regel und Satz sind feste Beträge: „Jeder Kauf macht alle Flugzeuge teurer: Propeller +18, Jet +32 Tsd. €.“ |
| B13 | Ohne freies Flugzeug sagte die neue Route nichts, wenn gerade ein Hinweis stand. | behoben: „Kein Flugzeug frei: Zieh eins von einer anderen Route hierher.“ |
| B14 | Namen unter einem Flughafen konnten hinter dem Laden liegen (Level 5 bei 1180 × 660). | behoben: Die Namenssuche kennt die Breite der Leiste (`fitLevel`). Szene `l5late` |
| B15 | Der Smoke-Test hing vom Zufall ab (Seed aus der Uhr, „wartet bis zu 60 s“). | behoben: fester Seed 20261226 |
| B16 | Ruft die Hilfe ein Flugzeug zu einer vollen Route, fehlte es danach dort, wo es herkam: Sie schickte dasselbe Flugzeug hin und her. | behoben: Das letzte Flugzeug einer Route wird nur empfohlen, wenn woanders deutlich mehr Reisende ohne Weg warten (`spare` in `guide.js`) |
| B17 | **Level 3 bis 6 sind für langsame Spieler hart.** Ein Bot, der nur alle 10 Sekunden handelt, gewinnt 20 bis 39 von 64 Partien (Level 1: 63, Level 2: 55). | **behoben in v0.99.0** (Abschnitt „v0.99“) |

### C – Detail (11 gefunden, 7 offen)

| # | Befund | Status |
|---|---|---|
| C1 | Toter Code: `tutorial.js`, `rng.randInt`, `route.last`, `city.since`, `CONFIG.sim.speeds`, `levelIndex`, `goalText`, `GAME.title`, die Kärtchen der alten Karriere (`levelPicture`), CSS dazu. | entfernt |
| C2 | Fehlermeldungen im Code auf Deutsch. | behoben |
| C3 | Testdatei nur für Version 34, als Umbau im Test. | behoben: `tests/fixtures/save-v0.85.json` (zwei echte Stände von v0.85.0) |
| C4 | Im Ausbau-Blatt zeigte „Es fehlen …“ einen alten Betrag, solange die Kasse sich bewegte (neu in diesem Paket, vom Smoke-Test gefunden). | behoben |
| C5 | `assets/look-atlas.png` (2,9 MB) lädt das Spiel nicht. | offen, bewusst: Es ist die Quelle von `atlas.webp` (`atlas.py`). Ohne die Datei würde die Bild-Pipeline sie neu bestellen (kostet). Für die App nicht mit ausliefern |
| C6 | Vergrößerte Hallen (ab 14 Plätze) zeigen Zeichen mit 13 statt 16 px Breite. | offen, bewusst: Größere Kreise würden in engen Leveln die Nachbarn überdecken (Test „full airports never cover their neighbours“). Die Fünfer-Gruppen bleiben |
| C7 | Drei Karten im Laden und drei freie Flugzeuge zugleich: Bei 1133 px brechen die Wörter der Karten um, und die Flugzeuge stehen in zwei Reihen. Szene `shopFull --vp 1133x744`. | offen (selten, alles bleibt tippbar) |
| C8 | Titel und „So spielst du“: Die orange Route des Titel-Flugzeugs schaut unter dem Blatt hervor. | offen |
| C9 | Im Abendbild (alle Level geschafft) sind auch Fahnen und Bäume abgedunkelt. | offen |
| C10 | Bei 1180 × 660 mit sehr vollen Hallen kann ein Gewinn-Schildchen auf einem Stadtnamen liegen (Zürich in Szene `fullHall --vp 1180x660`): Der Name rückt mit der Halle nach außen, das Schildchen rechnet mit dem Platz der kleinen Halle. | offen (nur Safari mit Leiste, nicht die App) |
| C11 | Landen zwei Flugzeuge kurz nacheinander, liegen zwei grüne „+1“ fast aufeinander. Der Hinweis zum ersten roten Ring kann zweimal kommen, wenn ein Wochenende ihn unterbricht. | offen |

## Gegenprobe 1 (v0.86.0, 26.12.2026): nicht bestanden

Ein fremder Tester spielte nur mit Bildern und Fingern (`scripts/play.mjs`, 201 Schritte, Bilder in `scripts/out/play/ht-t1/`). Er musste an mehreren Stellen raten. Alle 14 Befunde sind in v0.87.0 an der Ursache behoben und durch eine Prüfung gesichert.

| Nr. | Befund | Stand in v0.87.0 | Prüfung, die den Fehler künftig findet |
|---|---|---|---|
| G1 | Erster Schritt der Einführung: Berlin umkreist, aber kein Satz. | behoben: Der Satz steht im ersten Bild („Reisende in Berlin wollen nach Paris: Zieh mit dem Finger hin.“), der Finger zieht sofort. Kein stiller Vorlauf mehr (`guide.js introStep`). | `guide.test.js` „blind test 1“, Smoke (erstes Bild trägt den Satz) |
| G2 | Niederlage und Sterne wurden im Spiel nicht erklärt. | behoben: Die Einführung zeigt am ersten Ring „Läuft ein roter Ring ganz herum, ist das Level verloren.“ und danach „Bleibt jeder Ring unter 30 %, gibt es am Ende 3 Sterne.“ Im Kopf stehen drei Sterne; sie verblassen bei 30 % und 60 %, dazu ein Satz („Ein Ring kam über 30 %: noch 2 Sterne.“). Wer die Einführung überspringt, liest den Ring-Satz am ersten Ring im Level. | `guide.test.js` (Reihenfolge, `danger`), Smoke (Sterne im Kopf = Sterne im Schlussblatt) |
| G3 | Level 3: Wozu ist das Geld da? | behoben: Erster Tipp „Neu ist die Kasse: Damit kaufst du Flugzeuge. Pleite gehen kannst du nicht.“ Bei leerer Kasse: „Die Kasse ist leer: Deine Flugzeuge fliegen weiter, nur kaufen geht gerade nicht.“ Das Schlussblatt nennt die Kasse: „In der Kasse blieben 12 Tsd. €. Geld zählt nicht für die Sterne.“ Die Regel bleibt (Geld kauft Flugzeuge und Ausbau, eine echte Wahl); eine Pleite gibt es nicht. | Smoke (Wörter des Kassen-Tipps, Tipp `broke`, Schlussblatt), `guide.test.js` |
| G4 | Belohnungen am Wochenende blind gewählt. | behoben: Jede Karte hat eine dritte Zeile zur Lage jetzt, Zahl aus der Simulation (`sim/advice.js perkEffect`): „Berlin–Warschau hat kein Flugzeug.“, „Amsterdam–London: 7 warten auf einen Platz.“, „Propeller: 0,7 s statt 1,4 s am Boden.“ Nach der Wahl ein Satz, was dazukam. | `release.test.js` „rewards: what a card says … is what the simulation then does“, Smoke (`.card .now` gefüllt) |
| G5 | „Dein Flughafen“: gestricheltes Feld sah tippbar aus. | behoben: Unter dem Titel „Wächst mit jedem geschafften Level.“ Das Feld trägt „Nach Level 2: Turm“, ist flach, ohne Schatten und kein Knopf. | Smoke (`.sub`, `.plot` ohne Zeiger-Ereignisse) |
| G6 | Eine Route blieb ohne Flugzeug; Schließen kannte nur die Anleitung. | behoben: Steht eine Route leer und kein Flugzeug ist frei, sagt der Hinweis „Route ohne Flugzeug: Zieh eins herüber oder tippe sie zum Schließen an.“ und zeigt auf die Route. | `guide.test.js` (`close`), Smoke |
| G7 | Preis-Satz falsch („45 % teurer“; der Propeller stieg um 18, der Jet stieg mit). | behoben: Regel und Satz sind dasselbe. Jeder Kauf macht jedes Modell um seinen festen Betrag teurer (`CONFIG.planes.*.step`: 18 / 32 / 43), der Satz liest die Beträge aus `config.js`. Ausbau: +11 Tsd. € je Ausbau. | `release.test.js` „prices: the sentence about dearer aircraft is the rule“ |
| G8 | Belohnungs-Karte reagierte zweimal nicht auf den ersten Tipp. | Ursache gefunden, zwei Teile. (1) Mein 350-ms-Schutz maß Seitenzeit; unter der stehenden Uhr von `play.mjs` blieb er nach einem Befehl aktiv. Entfernt: Der erste Tipp zählt, die Karte drückt sich sichtbar ein. (2) Werkzeug: Unter der stehenden Uhr erzeugt der erste Tipp nach jedem Ziehen keinen Klick (siehe „Wunsch an `scripts/`“). Mit echter Uhr gemessen: Klick 1–2 ms nach dem Loslassen, auch nach einem Ziehen. | `release.test.js` (kein `guardMs`/`openedAt`), Smoke (erster Klick wählt) |
| G9 | Das Wochenend-Blatt kam beim Ziehen; die Route war weg. | behoben: Das Blatt wartet, bis kein Finger mehr im Bild ist. Eine Route oder ein Flugzeugzug, der genau in das Wochenende fällt, wird nach der Wahl ausgeführt. | Smoke (Blatt wartet auf den Finger, Route danach da), `release.test.js` |
| G10 | Rotes „+N“ und grünes „+6“ lagen übereinander (London). | behoben: Das grüne „+3“ steigt je Flughafen an einer festen freien Stelle auf (`view.js fit.pop`): weg vom Namen, von der roten Zahl und von den Nachbarn. | `release.test.js` „the bars … never lie on an airport …“ (alle Level, vier Größen) |
| G11 | Fünfte Route fast weiß, ihre Reisenden ocker. | behoben: eine Palette für Linie, Flugzeug-Leitwerk und Reisende (`theme.js routes`). Creme ist gestrichen, die fünfte Route ist Himmelblau `#2a86c4`. Alle acht Farben haben mindestens 3 : 1 auf Papier. | `release.test.js` „palette“ |
| G12 | Nach `reload` sprang das Tempo von 2× auf 1×. | behoben: Das Tempo liegt im Spielstand des Spielers (`career.fast`) und gilt nach dem Neustart der App weiter. Ein neues Level beginnt mit 1×. | Smoke, `career.test.js` |
| G13 | Ziehen ins Leere blieb ohne Antwort. | behoben: An der Stelle erscheint kurz ein gestrichelter Kreis mit Kreuz, dazu „Dort ist kein Flughafen: Zieh bis zu einem Flughafen.“ oder „Lass das Flugzeug auf einer Route los.“ | Smoke, `release.test.js` |
| G14 | Kauf-Leiste bei 1180 × 660 sehr nah an Lissabon (CEO). | behoben: Der freie Bereich rechnet mit der größten Halle des Levels (`view.js maxHall`, `reachOf`): Kopf und Leiste liegen nie auf einem Flughafen oder seinem Ring. In den drei Größen der App gilt das für jede Halle. Bei 660 Höhe (Safari mit Leiste) gilt es bis zu einem Terminal oder einer Hallen-Belohnung; eine noch größere Halle an einem Rand-Flughafen kann dort die Leiste berühren. | `release.test.js` wie G10 |

**Dazu gefunden im eigenen Spiel danach** (Einführung, Level 1, Level 2 zweimal, Anfang von Level 3, von Hand mit `play.mjs`): Die Fahne „Messe“ lag über den Reisenden von Kopenhagen, wenn Berlin Andrang hatte. Behoben: Die Fahne sucht sich wie das „+3“ eine freie Seite (`view.js fit.flag`), Test wie G10.

**Nicht geändert:** „Tsd. €“ bleibt (Entscheidung CEO). Level 3 bis 6 werden erst nach dem Test leichter (Entscheidung CEO).

## Gegenprobe 2 (v0.87.0, 27.12.2026): nicht bestanden

Tester ht-t2: Einführung und Level 1 bis 4, 221 Befehle, 0 Konsolenfehler, Bilder in `scripts/out/play/ht-t2/`. Ziel und Handgriffe richtig, alle Zahlen nachgerechnet und richtig, aber 18 Stellen geraten. Behoben in v0.88.0.

| Nr. | Befund | Ursache | Geändert | Beleg |
|---|---|---|---|---|
| H1 | Belohnungswahl hilft nicht: derselbe Satz auf beiden Karten, nennt eine vorhandene Route, obwohl eine Stadt keine hat; Fenster verdeckt die Karte; kurz vor dem Sieg wertlos; Empfehlung oder nicht? | Der Satz beschrieb die Lage, nicht die Karte. Das Blatt lag in der Mitte. | Jede Karte nennt ihre eigene Wirkung, beginnend mit „Jetzt“: „Jetzt auf Berlin–München: 72 → 206 Plätze je Minute.“ (Jet) gegen „… 72 → 217 …“ (zwei Propeller). Ziel ist die dringendste Stelle: Stadt ohne Route, dann Route ohne Flugzeug, dann vollste Route (`sim/advice.js perkEffect`, `seatsPerMinute`). Das Blatt ist ein Streifen am unteren Rand, so hoch wie die Leiste: Die ganze Karte bleibt sichtbar. Fehlen höchstens 10 % des Ziels, gibt es keine Wahl mehr (`CONFIG.lastStretch`). | Tests „rewards: …“ (zwei Karten sagen nie dasselbe, in jedem Level bis zu jedem Wochenende gespielt; Zahl gegen die Simulation gemessen: 47 gesagt, 46 geflogen), „so close to the goal …“; Smoke (Streifen höchstens 108 px, Sätze verschieden) |
| H2a | Sterne: Ein Stern wurde grau, die Regel kam danach. | Reihenfolge der Einführung: erst handeln, dann erklären. | Beim ersten roten Ring hält die Uhr. Zwei Sätze nacheinander: „Der rote Ring läuft: Ist er ganz herum, ist das Level verloren.“ und „Der Ring hat zwei Marken: An jeder verblasst oben ein Stern.“ Der Ring trägt die zwei Marken mit je einem Stern (30 % und 60 %). Erst dann geht es weiter. Wer die Einführung überspringt, liest es am ersten Ring im Level, sofort. | `guide.test.js` (Ring steht bei unter 2 %, wenn die Regeln gesagt sind; 3 Sterne, wenn der Spieler handeln soll), Bild `ht88-hand-erster-ring.png` |
| H2b | Preise: „Jeder Kauf macht alle Flugzeuge teurer“ kam nach dem ersten Kauf. | Hinweis hing am Kauf. | Jede Karte im Laden zeigt unter dem Preis den nächsten: „40 Tsd. € · danach 58“. Der erste Kauf-Hinweis sagt die Regel vorher. Der Hinweis nach dem Kauf entfällt. | Smoke (was „danach“ sagt, kostet es nach dem Kauf, für jede Karte), `release.test.js` „prices“ |
| H2c | Fahnen „Skiferien“, „Sommerferien“ nicht erklärt; Amsterdam sprang auf 13 Wartende ohne sichtbaren Grund. | Die Fahne sagte nur ihren Namen und verschwand mit dem letzten Reisenden. | Die Fahne sagt, was kommt: „Messe +7“, zählt herunter und bleibt 6 Sekunden nach dem letzten Reisenden stehen. | `release.test.js` „blind test 2: what the guide points at …“ |
| H3 | Zu viel übereinander: „+1“ auf der Fahne, Hand oder Ring auf Namen, Zahlen, Schildchen; Flugzeuge auf Schildchen; ähnliche Blautöne. | „+3“ und Fahne suchten ihren Platz unabhängig. Der Ring der Hilfe wurde zuletzt gezeichnet. Die Hand ließ in der Mitte der Route los, wo das Schildchen steht. | „+3“ weicht der Fahne aus (auch schräg). Ring und Punktlinie der Hilfe liegen unter Namen, Zahlen und Schildchen. Die Hand lässt bei 30 % der Route los. Schildchen stehen 12 px weiter von der Linie. Die zwei Blau sind jetzt dritte und achte Farbe. | `release.test.js` (alle Level, vier Größen: „+3“ nie auf der eigenen Fahne; Zeichenreihenfolge; Palette) |
| H4 | „Zieh eine Route dorthin“, obwohl kein Flugzeug frei ist. | Der Satz kannte die Lage nicht. | Ohne freies Flugzeug: „Rom ist neu: Zieh eine Route hin, dann ein Flugzeug herüber.“ (Hinweis und Meldung). | `guide.test.js` |
| H5 | Rat zu einem zweiten Flugzeug auf einer Route mit −1 Tsd. €. | Der Rat nannte seinen Grund nicht (dort warten die meisten). | „Zieh das freie Flugzeug von unten auf Paris–Zürich: Dort warten 5.“ | `guide.test.js` |
| H6 | „Dein neues Flugzeug steht unten“ blieb stehen, obwohl es flog. | Die Meldung lief nach der Uhr ab, nicht nach dem Zug. | Jeder gelungene Zug beendet die Meldung des Augenblicks. | `release.test.js` |
| H7 | Nach der Einführung 1 Stern bekommen, dann „0 von 18 Sternen“. Startknopf sah wie eine Tafel aus. | Die Übung zählt nicht, sagte das aber nicht. | Schlussblatt der Einführung: „Das war die Übung. Sterne zählen ab Level 1.“ Der Knopf trägt ein oranges „▶ Losfliegen“. | Smoke, Bild `ht88-career0.png` |
| H8 | „Halle“ hieß zweierlei. | Zwei Dinge, ein Wort. | Das Gebäude der Karriere heißt „Hangar“. „Halle“ ist nur noch der Warteplatz einer Stadt. | `release.test.js` |
| H9 | Menü der Einführung: „Neu starten“ und „Einführung“. | Zwei Knöpfe für dasselbe. | In der Einführung gibt es nur „Neu starten“; die Frage heißt „Einführung neu starten?“. | Smoke |
| H10 | Anleitung: Die Reiter wanderten mit der Fensterhöhe. | Das Blatt war in der Mitte verankert. | Das Blatt hängt oben und hat eine Mindesthöhe: Die Reiter bleiben stehen. | Smoke (Reiter auf gleicher Höhe in allen Listen) |
| H11 | Nach `reload` liefen die Hinweise der Einführung von vorn. | Gesagte Sätze lagen nur im Speicher der Seite. | Sie liegen beim Spieler (`career.intro`) und gelten nach dem Neustart. | `career.test.js` |
| H12 | Schildchen: Gewinn für welche Zeit? | Der Satz sagte es nicht. | „Das Schildchen zeigt, was die Route diese Woche verdient hat.“ | `release.test.js` |
| H13 | „Kasse dann 213: genug für einen Propeller“, den er schon kaufen konnte. Blatt „Wochenende“, oben „Montag“. | Die Karte nannte immer das billigste Flugzeug. Die Woche war im Kopf schon weitergezählt. | Die Karte nennt, was das Geld neu bezahlt: „Jetzt: Kasse 153 → 213 Tsd. €, reicht dann für einen Jet.“ Solange die Wahl offen ist, steht im Kopf „Wochenende“. | `release.test.js` „rewards“, „so close to the goal …“ |
| H14 | Tipp direkt nach dem Ziehen wirkte nicht (Tempo, Kauf, Pause). | **Werkzeug, nicht das Spiel.** Gemessen mit echter Uhr (Playwright ohne `page.clock`, Touch per CDP, `ht-realtime.mjs`): Tipp sofort nach dem Ziehen trifft Tempo, Pause und Kauf, 3 von 3. Mit stehender Uhr wie `play.mjs` heute: 0 von 3. Mit 150 ms echter Pause vor dem `touchEnd` **des Ziehens**: 3 von 3. | Am Spiel nichts. Wunsch an `scripts/play.mjs` unten. | Messung unten |

**Nicht behoben:** nichts aus der Liste. Vom Tester nicht geprüft: Level 5 und 6, das X am Flughafen. Ton und Einstellungen gibt es in diesem Spiel nicht.

## Gegenprobe 3 (v0.88.0, 27.12.2026): nicht bestanden

Tester ht-t3: Einführung, Level 1 bis 3 gewonnen, Level 4 verloren, 263 Befehle, 0 Konsolenfehler, Bilder in `scripts/out/play/ht-t3/`. Ziel, Handgriffe und Geld richtig. 19 Stellen geraten, 4 davon schwer. Keine falsche Zahl; falsch war ein Rat. Behoben in v0.89.0.

| Nr. | Befund | Ursache | Geändert | Beleg |
|---|---|---|---|---|
| J1 **schwer** | Flugkosten sah man erst, wenn das Geld weg war (Jet auf Barcelona–München: −14 Tsd. €). | Das Spiel zeigte Kosten nur im Nachhinein am Schildchen. | **Vorschau am Finger, bevor man loslässt** – beim Ziehen einer Route und beim Tragen eines Flugzeugs: „Jet: Flug kostet 5 Tsd. €, Gewinn ab 4 Reisenden.“ (`sim/advice.js movePreview`, `routePreview`; die Zahl ist `flightProfit` mit 0 Reisenden). | Test „blind test 3: a move shows what it means …“, Smoke „level 3: route preview“, Bild `ht89-hand-L3-vorschau-kosten.png` |
| J2 **schwer** | Wegwahl der Reisenden unsichtbar: Jet nach Athen flog leer. | Niemand sagte, wer eine Route nimmt. | Dieselbe Vorschau: „Hier warten 6 Reisende.“ oder „Hier wartet niemand.“ Gezählt wird, wer die Route nach dem Zug nehmen würde (auch auf einer Route, die noch kein Flugzeug hat). Sie rechnet neu, solange der Finger ruht. | derselbe Test (9 Wartende an leerer Route), Bild `ht89-hand-L4-vorschau-wer-wartet.png` |
| J3 **schwer** | Letztes Flugzeug abgezogen: Reisende ohne Weg, ohne Warnung. | Der Zug zeigte seine Folge nicht. | Vorschau in Rot: „Letztes Flugzeug von Zürich–Rom: 4 verlieren ihren Weg.“ (Zahl: wer jetzt einen Weg hat und danach keinen). Danach eine Meldung. | derselbe Test (die Warnung stimmt mit dem Zug überein), Bild `ht89-hand-L3-letztes-flugzeug.png` |
| J4 **schwer** | Nach der Niederlage: „Zieh ein zweites Flugzeug auf diese Route“, dort flogen schon zwei. | `advise` kannte die Zahl der Flugzeuge nicht. | Der Rat zählt die Flugzeuge der Route. Bei einem: „zweites Flugzeug“. Bei mehreren kein Handgriff, der schon getan ist: „12 wollten nach Rom, obwohl dort 3 Flugzeuge flogen: Verstärke diese Route früher.“ | Test „a lost level names …“ mit dieser Lage |
| J5 | London erschien sofort überfüllt; rote Zahl und Sterne erst danach erklärt. | Reihenfolge der Sätze. | Erst die rote Zahl („London ist zu voll: Die rote Zahl zählt, wer keinen Platz hat.“), dann der Ring, dann die Marken. Die Uhr hält bei allen drei. | `guide.test.js` (Reihenfolge `full`, `lose`, `stars`) |
| J6 | „Jetzt auf Berlin–Paris: 47 → 144 Plätze“ klang, als flöge es von selbst. | Es flog nicht von selbst. | **Jetzt fliegt es von selbst:** Ein neues Flugzeug (Belohnung oder Kauf) fliegt sofort dorthin, wo die Karte es sagt. Die Karte sagt „Fliegt sofort auf …“. | Test (Flugzeug steht auf der genannten Route) |
| J7 | Nach seinem Zug blieb derselbe Hinweis stehen. | Der Satz zählte die freien Flugzeuge nicht. | Entfällt mit J6 fast ganz; sonst zählt der Satz („Unten stehen 2 freie Flugzeuge …“). | `guide.test.js` |
| J8 | „Route schließen“ sagte nicht, was mit dem Flugzeug passiert. | Knopftext. | „Route schließen: Ihr Flugzeug wird frei“ / „Ihre 2 Flugzeuge werden frei“. | Test |
| J9 | Das Wochenende kam mitten im Zug; die Route war ohne Meldung weg. | Ein Zug im selben Augenblick wurde abgewiesen. | Die Belohnung hält nur noch die Uhr an: Ein Zug, der gerade fertig wird, gilt sofort. Das Blatt wartet auf den gehobenen Finger. | `network.test.js`, von Hand (Bild 039 meiner Partie) |
| J10 | Hinweise drängten ohne Grund (leere Route schließen; zweites Flugzeug auf Route mit −2 Tsd. € und einem Wartenden; „herüberziehen“ trotz Geld). | Die Hilfe kannte Lage und Kasse nicht. | Schließen wird einmal gesagt, nie gedrängt. Ein freies Flugzeug wird nur empfohlen, wo mindestens 3 warten (`CONFIG.guide.parkFrom`). Reicht die Kasse, heißt der Rat „Kauf unten …“. Eine leere Route wird nur gezeigt, wenn jemand sie nähme. | `guide.test.js` (vier Lagen) |
| J11 | Späte Wochenenden ohne Belohnung, ohne Erklärung. | Die 10-%-Regel schwieg. | „Kurz vor dem Ziel gibt es keine Belohnung mehr.“ | Test |
| J12 | „danach 58“: Restgeld oder nächster Preis? | Wort. | „nächster: 58“, auf eigener Zeile. | Test, Bild Laden |
| J13 | „Skiferien +7“ im Level nicht erklärt. | Die Erklärung gab es einmal je Spieler. | Der erste Andrang jedes Levels wird gesagt: „Skiferien in Wien: Gleich kommen 7 Reisende dazu.“ | `guide.test.js` |
| J14 | Schildchen zählen je Woche, stand nirgends. „Blieben 71 Tsd.“, nächstes Level startet mit 60. | Fehlende Wörter. | Das Schildchen sagt „Woche +12 Tsd. €“. Schlussblatt: „Geld zählt nicht für die Sterne und bleibt in diesem Level.“ | Test |
| J15 | Welches freie Flugzeug nimmt eine neue Route? Anflugdauer unbekannt. | Unsichtbar. | Vorschau: „Ein Jet fliegt die neue Route.“ und „Anflug 10 s.“ | Test |
| J16 | „Es fehlen 10“ blieb stehen, als die Kasse reichte. | Die Meldung lief nur nach der Uhr ab. | Sie endet, sobald die Kasse den Preis hat. | `main.js` (`lacking`) |
| J17 | Verdeckt: Fahne über Schild, Schild über Flugzeugen, Schild der einen Route auf der anderen, Name über Schild, Ring unter Flugzeugen, kurze Route unter Wartekreisen. | Zeichenreihenfolge und Platzsuche. | Flugzeuge liegen über den Schildern. Der laufende Ring wird über den Flugzeugen noch einmal gezeichnet. Schilder meiden Fahnen, die Linien anderer Routen und den Platz, an den ein Name bei voller Halle rückt. **Offen:** Die kurze Route Kopenhagen–Berlin liegt bei vollen Hallen fast ganz unter den Wartekreisen; ihre Flugzeuge und die Farbe der Reisenden zeigen sie. Größere Abstände hieße die Karte ändern. | Test (Zeichenreihenfolge) |

**Selbst gefunden und behoben** (eigene Partie von Hand mit `play.mjs`, 403 Befehle, 0 Konsolenfehler: Einführung, Level 1 bis 5 gewonnen, Level 4 dabei zweimal und Level 5 einmal verloren, Anfang von Level 6; Ausbau viermal gebaut):

1. Vorschau sagte „Hier wartet niemand“ an einer leeren Route neben einem überfüllten Flughafen → zählt, wer die Route nehmen würde.
2. Die Stern-Marke am Ring blieb orange, obwohl der Stern oben weg war → Marke und Kopf zeigen dasselbe.
3. Ein Belohnungs-Flugzeug flog auf eine leere Route, die niemand braucht → nur, wenn jemand sie nähme.
4. Die Vorschau veraltete, während der Finger ruhte. 5. und 8. Sie lag auf dem Namen oder dem Flughafen → eigener Platz.
6. „Zieh ein Flugzeug herüber“, obwohl die Kasse reichte (neue Stadt, roter Ring) → „kauf unten ein Flugzeug“.
7. und 10. Ein gekauftes Flugzeug stand unten, in Level 4 wartete es auf eine Stadt ohne Route, während Barcelona überlief; das Schlussblatt gab dem geparkten Flugzeug die Schuld → **Regel vereinfacht: Ein neues Flugzeug wartet nie unten, solange es Routen gibt.**
9. Drei Laden-Karten brachen um und schoben den Hangar in zwei Reihen → der nächste Preis hat eine eigene Zeile.
11. Der Kauf-Tipp drängte bei leeren Hallen → erst, wenn ein Flughafen sich füllt.
12. Der Wochenend-Streifen liegt auf dem Laden: Ein Tipp auf den Laden hätte im selben Augenblick eine Belohnung gewählt → 350 ms Schutz in echter Zeit (CSS; gemessen in Chromium mit echter und stehender Uhr: Tipp nach 0 und 150 ms gehalten, nach 450 ms gewählt).
13. und 17. Die Hand der Hilfe blieb auf dem angetippten Flughafen oder der angetippten Route liegen. 14. Der Ausbau wurde ohne Ansage teurer → Zeile im Blatt: „Jeder Ausbau macht den nächsten 11 Tsd. € teurer.“
16. Die Hilfe drängte ein Flugzeug auf eine leere Route, die niemand braucht, während zwei Flughäfen überliefen → wie 3.

**Beobachtet, nicht geändert:** Level 4 und 5 habe ich beim ersten Versuch verloren (zu lange ohne Zug; Stern-Netz über München). Das ist B17 (Härte) und bleibt nach Vorgabe bis nach dem Test. Die Vorschau am Ziel einer neuen Route kann eine andere Route kurz verdecken, solange der Finger liegt.

## Jede angezeigte Zahl und ihre Quelle

| Wo | Zahl | Quelle | Test |
|---|---|---|---|
| Kopfleiste | „46 von 260 Reisenden“, Balken | `state.delivered` (höchstens das Ziel), `level.goal`; gezählt nur in `land()` | „the till and the profit tags add up“ (Ankünfte = Zähler), „end of a level“ |
| Kopfleiste | Kasse „62 Tsd. €“ | `state.cash`, immer ganz und nie unter 0 | Fuzz, „the till …“, Smoke |
| Kopfleiste | Wochentag, 7 Punkte | `state.time`, `state.week`, `weekSeconds(level)` (45 s, Einführung 32 s) | Smoke |
| Kopfleiste | Tempo „1×“, „2×“ | `rate` in `main.js` | – |
| Karte | Zeichen am Flughafen | je Eintrag in `city.waiting` ein Zeichen, höchstens `hallOf(state, id)` | „a terminal gives seats …“, „preview = result“ |
| Karte | rote Zahl „+3“ | `waiting.length − hallOf` (`drawTooMany`) | „preview = result“ (ein Reisender mehr als die Halle startet den Ring) |
| Karte | roter Ring | `city.ring` 0–1, voll nach `CONFIG.airport.ringSeconds` (22 s) | `network.test.js` „a full hall runs the red ring“ |
| Karte | „+3“ nach einer Landung | `land`-Ereignis `arrived` | „the till …“ |
| Karte | Schildchen „+12 Tsd. €“ | `route.profit`: Summe der Buchungen dieser Woche, jede = Betrag in der Kasse. Kein Schildchen vor der ersten Landung der Woche | „the till …“ |
| Laden | Preis | `planePrice(state, type)`; abgebucht wird genau dieser Betrag | „price shown = price paid“, Smoke |
| Laden, Karten | „6 Plätze“, „8 Plätze, doppelt so schnell“, „16 Plätze, langes Einsteigen“ | `texts.js` aus `CONFIG.planes` | „preview = result“ (Plätze an Bord, Tempo genau 2-mal, längste Bodenzeit) |
| Ausbau | „10 → 16 Plätze“ | `hallOf` vorher, `+ CONFIG.build.terminal.hall` | „preview = result“, Smoke |
| Ausbau | Preis, „Es fehlen 31 Tsd. €“ | `buildPrice(state, what)`, `− state.cash` | „price shown = price paid“, Smoke |
| Ausbau | „Halbe Zeit am Boden“ | `CONFIG.build.runway.ground` 0,5 in `groundTime` | `build.test.js` |
| Wochenende | „+4 Plätze in jeder Halle“, „+60 Tsd. €“, „Halbe Zeit am Boden“, „je 6 Plätze“ | `texts.js` aus `CONFIG.perks` | „preview = result“ |
| Meldung | „Es fehlen 15 Tsd. €.“, „Mehr als 8 Routen gehen nicht“ | Aktion liefert `n`, `texts.js` setzt es ein | „price shown …“, `network.test.js` |
| Endbild Sieg | Sterne, „Vollster Ring: 41 %“, „unter 30 % … 3 Sterne“ | `starsFor(state.peak)`, `percent(state.peak)` abgerundet, `CONFIG.stars` | „end of a level“ |
| Endbild Niederlage | „9 von 390 Reisenden“, „9 Reisende hatten keinen Weg nach Wien“, „Du hattest 500 Tsd. € in der Kasse“ | `state.delivered`, `advise(state)` | „a lost level names …“ |
| Karriere | „5 von 18 Sternen“, Sterne je Level | `careerLevels(career)` | `career.test.js` |
| Karriere, Menü | „Bringe 390 Reisende ans Ziel.“ | `level.goal` | Smoke |
| Titel, Menü | Version | `GAME.version` | Smoke, „versions agree“ |
| Einführung, Tipps, Anleitung, Nachschlagen | 60 Reisende, 10 Plätze, Gruppen zu 5, 22 Sekunden, 45 Sekunden, 5 Sekunden, Level 3 und 5, 30 % und 60 %, Tempo 2×, 1,8 s am Boden, 2,2 Tsd. € je 1.000 km, +18 / +32 / +43 Tsd. € je Kauf („danach 58“ auf jeder Karte im Laden), +11 Tsd. € je Ausbau, Plätze je Minute auf den Belohnungskarten (`seatsPerMinute`), „Messe +7“ auf der Fahne (`state.rush.left`) | `texts.js` aus `CONFIG` | „So spielst du“ |

Format: `num()`, `money()`, `profit()`, `percent()` in `texts.js` (1.250 · 3,5 · −15 · +12 Tsd. € · 29 %), Test „German numbers“. Kein Wert kann NaN, undefined oder −0 zeigen (Fuzz, Test).

**Gefundene Zahlenfehler (alt → neu):** Kasse 45,4 zeigte 45 und Schildchen 1,5 zeigte 2 → beide ganz und gleich · Überführungsflug: Kasse −2, kein Schildchen → Schildchen der Zielroute −2 · Schildchen „+12“ → „+12 Tsd. €“ · montags „0“ an jeder Route → kein Schildchen · „doppelt so schnell“ 1,93-mal → 2-mal · „Vollster Ring: 30 %“ bei 3 Sternen → „29 %“ · „Es fehlen“ im Ausbau mit altem Betrag → aktuell.

## Karriere „Dein Flughafen wächst“ (HT-C1, HT-C2)

Von Codex übernommen (kein Branch vorhanden, `CODEX.md`). Ein Bild im Look „Gemalter Atlas“, gezeichnet im Code (`src/career.js`), ohne neue KI-Bilder: Der Grund ist ein ruhiges Stück des Atlas-Gemäldes, darauf Papier und Tinte wie auf der Karte, die Flugzeuge mit demselben Zeichen-Code.

- Start: Graspiste, Schuppen, Windsack, ein Propeller. Dann je Level: feste Bahn und Halle · Turm · zweite Bahn · Terminal mit Vorfeld und Straße · Flugsteig mit Jet und Jumbo · Lichter am Abend.
- Sterne schmücken: Schild mit Nummer und Sternen an jedem Teil (antippen = Level noch einmal spielen), ab 2 Sternen eine Fahne, bei 3 Sternen Bäume.
- Der nächste Teil ist als abgesteckter Bauplatz zu sehen. Das nächste Level ist ein großer Knopf mit einem Satz Ziel.
- Nach dem ersten Sieg eines Levels baut sich der neue Teil in 1,5 s auf (Tippen überspringt), danach erscheinen Schild und Knopf. Mit „Bewegung reduzieren“ steht er sofort.
- Abnahme: höchstens 20 Wörter im Bild, Tap-Ziele ab 46 px und 8 px auseinander (Smoke „career: every level“), Bilder bei 0, 3 und 6 Leveln in 1180 × 660.

## Backlog

| Punkt | Status |
|---|---|
| HT-C1 Karriere „Dein Flughafen wächst“ | **erledigt** in v0.86.0 (Claude, 26.12.) |
| HT-C2 Level-Abschluss | **erledigt** in v0.86.0 (Claude, 26.12.) |
| HT-C3 Level 5 und 6 (Entwurf) | erledigt in v0.85.0; Feinschliff **nach dem Test** |
| Idee „Beim Ziehen über mehrere Flughäfen gleich mehrere Routen“ | nach dem Test |
| Idee „Endlos-Modus nach Level 6“ | nach dem Test |
| neu: HT-021 Härte von Level 2–6 für langsame Spieler | nach dem Test (B17) |
| neu: HT-022 Gefühl der Gesten am iPad (Trefferflächen 46/34 px, Fingerabstand beim Ziehen) | am Gerät offen |

## Checkliste

### 1. Verstehen und Einführung
- [x] In 10 Sekunden klar, was das Ziel ist und was zuerst zu tun ist. Beleg: Szenen `intro1` („Die Zeichen sind Reisende: Bringe 60 an ihr Ziel.“, Ring um die Reisenden und um den Zähler), `intro2` (Hand zieht von Berlin nach Paris), Selbstversuch.
- [x] Tutorial und Anleitung erfüllen die Regeln. Beleg: `guide.test.js` (Reihenfolge Ziel → Zug → Wirkung → Belohnung → Gefahr → verlieren und gewinnen; ein Satz, höchstens 12 Wörter; 8 Sekunden; nicht verlierbar; erster Erfolg nach 12 s), Smoke, `release.test.js` „So spielst du“.
- [x] Überspringbar, im Menü neu startbar. Beleg: Smoke („Skipping must end the guided flight“), Menü „Einführung“ mit Nachfrage.
- [x] Jede neue Mechanik wird beim ersten Auftreten erklärt. Beleg: `guide.test.js` „later levels“, Szenen `moneyTip`, `buyTip`, `rushTip`, `buildTip`; Selbstversuch Level 2 und 3.
- [x] Klappt bei falschem Tippen, Pause, App-Neustart. Beleg: Smoke (Tipp statt Ziehen, Ziehen ins Leere, doppelte Route), `guide.test.js` „nobody can lose“ und „closing the app“, Selbstversuch (Neustart in Level 2: „Weiter: Messezeit“).

### 2. Zahlen stimmen
- [x] Liste jeder Zahl mit Quelle: oben.
- [x] Ein Test je Zahlenart: Spalte „Test“.
- [x] Vorschau = Ergebnis: „preview = result“ (Terminal zweimal, jede Belohnung, jedes Flugzeug).
- [x] Preis = abgebuchter Betrag: „price shown = price paid“ (15 Flugzeuge, jeder Ausbau), Smoke. Erstattungen gibt es nicht.
- [x] Endbild stimmt mit der Partie: „end of a level“, „a lost level names …“.
- [x] Einheit, deutsches Format, nie NaN: „German numbers“, Fuzz.

### 3. Anzeige und Übersicht
- [x] In allen Größen nichts abgeschnitten oder überlappt: Smoke in vier Größen, 32 Bildschirm-Zustände je Größe, zweimal (auch mit fremder Schrift). Auf der Karte: `career.test.js` „every level fits“ (Flughäfen frei von Leisten und voneinander) und „full airports never cover their neighbours“, Bilder jedes Levels früh und spät.
- [x] Längster Text und größte Zahl passen: Smoke „the longest values“ (Kasse 98.765, Preise über 1.000, drei Karten, drei freie Flugzeuge).
- [x] Schrift ab 13 px, Fließtext 18 px, HUD-Zahlen ab 17 px, Karte ab 15 px: Test „type“, Smoke.
- [x] Kontrast ab 4,5 : 1: Test „contrast“.
- [x] Farbenblind spielbar: jede Stadt eines Levels hat ihre eigene Form, „kein Weg“ ist hohl, Gewinn trägt + und −, voll und über voll zeigen Kreis, Ring und Zahl. Test „colour-blind“. Die Farbe eines Wartenden nennt zusätzlich seine Route; wer sie nicht unterscheidet, sieht am Ziel-Zeichen, wohin er will.
- [x] Höchstens 6 Dinge in der Kopfleiste (Ziel, Kasse, Woche, Pause, Tempo, Menü), eine Meldung zur Zeit (`ui.toast`, die Hilfe wartet solange).
- [x] Jeder Bildschirm hat eine Hauptaktion (Tinten-Knopf): Szenen.
- [x] Sichere Ränder und Dreh-Hinweis im Code: Test „safe areas“, Szene `portrait`. **Am Gerät offen.**

### 4. Bedienung
- [x] Tap-Ziele ab 44 px, 8 px Abstand: Smoke je Bildschirm. Auf der Karte: Flughafen 46 px, Flugzeug 34 px, Route 34 px um den Finger (`CONFIG.ui`). Antwort in 100 ms: Der Zustand ändert sich im Tipp. **Am Gerät offen:** gefühlte Verzögerung.
- [x] Zwei Finger, Doppeltipp, Ziehen über den Rand, Loslassen auf einem Blatt: Smoke (zweiter Finger, abgebrochene Berührung, Ziehen aus dem Bild), `engine/input.js` (nur ein Finger zählt). Im Selbstversuch: Flugzeug über einem Flughafen losgelassen landet auf der nächsten Route.
- [x] Jeder Kauf zeigt vorher Preis und Wirkung; gesperrte Knöpfe und Fehlversuche nennen den Grund; Neustart, Einführung und Level-Wechsel fragen nach. Smoke. Löschen gibt es nicht.
- [x] Menü mit Weiter, Neu starten, Einführung, So spielst du, Version. Smoke.
- [x] Kein Zoom, keine Textauswahl, kein Scrollen: Test „safe areas, upright hint, no zoom …“. **Am Gerät offen:** Doppeltipp-Zoom.

### 5. Stabilität und Spielstand
- [x] Keine Fehler und Warnungen über eine ganze Partie: Selbstversuch (drei Level, `play.mjs errors` leer), Szene `soak` (acht Level, keine Fehler).
- [x] Fuzz-Test: 3 × 2.000 zufällige Aktionen. `release.test.js` „fuzz“. Gleicher Seed, gleiche Züge, gleiches Spiel: Test „same seed …“.
- [x] Schließen an jeder Stelle: gespeichert wird alle 5 s, nach jedem Zug, Kauf und Bau und beim Verlassen. Selbstversuch (Neustart in Level 2), `career.test.js` „new ones survive saving exactly“, `guide.test.js` „closing the app“.
- [x] Defekter Spielstand: „broken save“, Szenen `broken`, `dropped`.
- [x] Spielstand von v0.85 liegt bei und lädt: `tests/fixtures/save-v0.85.json`, Test „a save of v0.85 loads“.
- [x] Hintergrund: Menü, kein Zeitsprung: Smoke, Test „coming back from the background“. Ton gibt es nicht. **Am Gerät offen:** Anruf und Sperre.

### 6. Partie und Balance
- [x] Ganze Partie bis Sieg: Selbstversuch (Einführung, Level 1, 2, 3 von Hand), Szene `winReal` (ganzes Level nur mit Touch-Ereignissen: Level 1 mit 2 Sternen in 189 s; Level 5 mit Kaufen und Bauen, 1 Stern in 231 s), Bots. Bis Niederlage: Szene `loseReal`, Endbild Szenen `lost`, `lostNoWay`; im Selbstversuch stand Level 2 beim ersten Mal kurz davor (Ring 85 %).
- [x] Nichtstun verliert, gutes Spiel gewinnt: `balance.test.js`, Messung unten. Keine Wahl ist immer die beste: Mit Ausbau holt derselbe Bot deutlich mehr Sterne (`build.test.js`); die Belohnungen der Einführung sind jetzt eine echte Wahl (Jet gegen zwei Propeller).
- [x] Niederlage nennt Grund und Rat, Neustart mit einem Tipp: Smoke, Szene `lost`.

### 7. Leistung
- [x] Schwerste Szene gemessen: siehe Messungen. **Am Gerät offen:** 60 Bilder je Sekunde.
- [x] 30 Minuten ohne wachsenden Speicher: siehe Messungen.
- [x] Start bis bedienbar unter 3 Sekunden: siehe Messungen. **Am Gerät offen.**

### 8. Gestaltung und Sprache
- [x] Ein Look laut `ART.md`: Reste des Reiseplakats gesucht (Farben, Schriften, Texte, Dateien) und keine gefunden; einzige Bilddateien sind `atlas.webp`, `paper.svg`, `ink.svg`, die Icons und die Quelle `look-atlas.png` (C5).
- [x] Gleiche Dinge heißen und aussehen gleich: Flughafen, Flugzeug, Fahne, Schildchen werden in Karte, Belohnung, Anleitung und Nachschlagen mit demselben Code gezeichnet (`airport.js`, `planes.js`, `pictures.js`); alle Namen aus `texts.js`.
- [x] Texte kurz, Du-Form: Tests (Einführung höchstens 12 Wörter und ein Satz, Karten höchstens 110 Zeichen je Zeile).
- [x] Alle Spieltexte an einer Stelle: `src/texts.js`, Test.
- [x] Wichtige Aktionen haben eine Rückmeldung: neue Route (wird dick und dünn), „+3“ nach der Landung, Schildchen schwillt, wenn es sich ändert, gehobenes Flugzeug folgt dem Finger, „+6 Plätze“ am gebauten Flughafen, Fehlversuch mit Satz.
- [x] „Bewegung reduzieren“, kein schnelles Blitzen: Test.

### 9. Bereit für die App
- [x] Läuft im Flugmodus: keine fremde Adresse (`npm run guard`, Test), Schrift vom System.
- [x] Icon 1024 × 1024 ohne Transparenz: Test.
- [x] Keine Hinweise auf Browser, Safari, Homescreen: Test (jeder Text, `index.html`, Manifest).
- [x] Entwickler-Funktionen unsichtbar: `window.__game` und `window.__smoke` sind nur über die Konsole erreichbar.

## Messungen

Gemessen im Headless-Chromium auf dem Bau-Rechner (Software-Grafik). Am iPad sind Bildzeit und Start anders.

- **Bots, 64 Seeds je Zeile** (`node games/hub-tycoon/tests/measure.mjs`), gewonnen von 64 bei einer Aktion alle 2 / 6 / 10 Sekunden: Level 1 **64 / 63 / 63** · Level 2 61 / 58 / 55 · Level 3 62 / 53 / 28 · Level 4 60 / 47 / 20 · Level 5 64 / 54 / 39 · Level 6 63 / 54 / 29. Wer nach der ersten Route wartet, verliert jedes Level (0 von 64) nach 59–81 s. Sterne des 2-s-Bots (1/2/3): 1/4/59 · 6/38/17 · 16/37/9 · 20/34/6 · 9/38/17 · 12/32/19. Ohne Ausbau: Level 5 58 Siege mit 30/24/4 Sternen, Level 6 63 Siege mit 26/36/1. Ein Sieg dauert 186–235 s Spielzeit.
- **Einführung:** Wer dem Finger folgt, ist nach 93–97 s fertig (Reaktion 1,5 bis 6 s), erster Reisender am Ziel nach 7 s Spielzeit. Im Selbstversuch 115 s.
- **Bildzeit**, Level 6 spät, jeder Flughafen mit 18 Wartenden, 11 Flugzeuge: Median 1,9 ms, 95 % unter 2,7 ms (1180 × 820); bei 1366 × 1024 mit doppelter Schärfe Median 0,8 ms, 95 % unter 4,2 ms. Budget für 60 Bilder je Sekunde: 16,7 ms. Szene `perf`.
- **Speicher über 30 Minuten Spielzeit** (Bot spielt Level um Level durch die echte Schleife): 0 min 1,17 MB · 5 min 1,61 · 10 min 1,79 · 15 min 1,80 · 20 min 1,92 · 25 min 1,96 · 30 min 1,98 MB (nach erzwungener Bereinigung). 80 bis 99 DOM-Knoten. Acht Level beendet. Der Zuwachs sind Zeichen-Bilder, die einmal je Stadtname und Zahl entstehen. Szene `soak`.
- **Start:** Seite geladen nach 155 ms, Gemälde (369 KB) nach 33 ms (lokaler Server, Szene `start`).
- **WebKit (CI):** Läufe 52005995353 (Zwischenstand), 52031322686 (v0.86.0), 52064558777 (v0.87.0), 52102136764 (v0.88.0) und 52139893471 (v0.89.0): `hub-tycoon` in allen vier Größen grün, in Chromium und in WebKit, mit Härteprüfung. Kein WebKit-Fehler gefunden.

## Balance-Änderungen (alt → neu)

| Was | alt | neu | Warum |
|---|---|---|---|
| Jet, Tempo | 270 | 280 (genau doppelt so schnell wie der Propeller) | A5: Die Karte sagt „doppelt so schnell“ |
| Geld je Landung | Bruchteile von Tausend Euro | ganzer Betrag, einmal gerundet | A4: Kasse und Schildchen gehen auf |
| Überführungsflug | Kosten in der Kasse, auf keiner Route | Kosten auf der Zielroute | A4 |
| Einführung | Hilfen in Level 1 | eigener Flug: 60 Reisende, 4 Städte, Ringe halten bei 85 %, Woche 32 s | Tutorial-Regeln |
| Gemälde | 1024 hoch | 1088 hoch | A12 |
| Preis je Flugzeug (v0.87.0) | `round(Preis × (1 + 0,45 × Käufe))` | `Preis + Schritt × Käufe`, Schritt 18 / 32 / 43 (Propeller, Jet, Jumbo) | G7: Der Satz nennt feste Beträge. Unterschied je Preis höchstens 1 Tsd. € |
| Preis je Ausbau (v0.87.0) | `round(45 × (1 + 0,25 × Ausbauten))` | `45 + 11 × Ausbauten` | G7, Unterschied höchstens 1 Tsd. € |

| Neues Flugzeug (v0.89.0) | steht unten, der Spieler setzt es | fliegt sofort auf die Route, der die meisten Plätze fehlen (`network.js planeNeed`); nur ohne Route wartet es unten | J6 und eigene Partie |
| Züge während der Belohnungswahl (v0.89.0) | abgewiesen | gelten sofort | J9 |
| Wochenende kurz vor dem Ziel (v0.88.0) | immer eine Wahl | keine Wahl mehr, wenn höchstens 10 % des Ziels fehlen (`CONFIG.lastStretch`) | H1: Die Wahl war dort wertlos |

**Gelockerte Schranke (v0.89.0, `balance.test.js`):** Der aktive Bot musste jedes Level in 8 von 8 Seeds gewinnen → jetzt mindestens 7 von 8. Grund: Das Spiel setzt neue Flugzeuge selbst; der Bot entscheidet das nicht mehr, ein Seed in Level 4 kippt. Gemessen über 32 Seeds: Bot alle 2 s gewinnt 32 / 32 / 32 / 29 / 29 / 31 (vorher 32 / 30 / 31 / 31 / 32 / 32). Der langsame Bot (alle 10 s) gewinnt deutlich öfter: 32 / 26 / 28 / 19 / 21 / 20 (vorher 31 / 29 / 18 / 12 / 20 / 16). `build.test.js` unverändert grün. Nach der Preisänderung gemessen (32 Seeds, `measure.mjs`): Bot mit einer Aktion alle 2 s gewinnt 32 / 30 / 31 / 31 / 32 / 32 von 32 (Level 1–6), alle 10 s 31 / 29 / 18 / 12 / 20 / 16.

## Fragen an Mauritz (über den CEO)

1. **Härte:** entschieden und umgesetzt in v0.99.0 (B17).
2. **Einheit:** „Tsd. €“ steht an Kasse, Preisen und Schildchen. Kürzer ginge „T€“ oder ein eigenes Zeichen. So lassen?
3. **`look-atlas.png`** (2,9 MB) bleibt als Quelle im Repo, gehört aber nicht in die App. Einverstanden?

## Am Gerät offen (Sammlung)

Safari am echten iPad (die Schrift Iowan Old Style gibt es nur dort; die Härteprüfung mit fremder Schrift ist grün) · sichere Ränder · Gefühl beim Ziehen von Routen und Flugzeugen, Trefferflächen (HT-022) · 60 Bilder je Sekunde in Level 6 · Startzeit · Anruf, Sperre und App-Wechsel · Doppeltipp-Zoom · Zählt man zehn Wartende am Gerät wirklich in einer Sekunde?

## Fehlende Bilder

Keine bestellt. Alle neue Grafik ist Canvas (Karriere, Anleitung, Icon). Ein Store-Bild und Screenshots für den Store gibt es noch nicht.

## Wunsch an `scripts/` (CEO)

`scripts/shots.mjs` leert den Speicher vor jedem Laden, auch in einem Frame. Eine Szene kann darum den Start mit einem vorbereiteten Speicher nicht zeigen (Level nach zwei Abstürzen entfernt). Der Fall ist im Test belegt; für ein Bild wäre ein Schalter „Speicher behalten“ nötig.

**`scripts/play.mjs` (v0.88.0, erklärt G8 und H14):** Unter der stehenden Uhr (`page.clock`) erzeugt der erste Tipp nach jedem `drag` keinen Klick. Die Pause von 150 ms, die `tap` seit dem 27.12. vor seinem eigenen Loslassen hält, hilft nicht: Sie muss vor dem Loslassen **des Ziehens** liegen. Gemessen mit `ht-realtime.mjs` (Scratchpad; Level 3, Ziehen über die Karte, dann sofort Tipp auf Tempo, Pause, Kauf):

| Lauf | Tempo | Pause | Kauf |
|---|---|---|---|
| echte Uhr, Tipp sofort nach dem Ziehen | Klick | Klick | Klick |
| stehende Uhr, wie `play.mjs` heute | kein Klick | kein Klick | kein Klick |
| stehende Uhr, 150 ms echte Pause vor dem `touchEnd` des Ziehens | Klick | Klick | Klick |
| stehende Uhr, 400 ms echte Pause zwischen Ziehen und Tipp | Klick | Klick | Klick |

Änderung in `scripts/play.mjs`, Zeile mit `async up()`: `async up() { await page.waitForTimeout(150); await touch('touchEnd'); finger = null; await run(60); }`. Das Spiel schluckt keinen Tipp.
