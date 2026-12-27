# Nightfall Keep – Release-Check

Stand 27.12.2026, v0.99.0 (Nachfolger von v0.159.0), NK-Lead. Maßstab: `docs/RELEASE_CHECK.md`. Geprüft in 1180 × 820, 1366 × 1024, 1133 × 744 und 1180 × 660 mit Chromium; WebKit (Safari-Technik) läuft nur in der CI: dort sind alle vier Größen grün (siehe „Messungen“).

**Urteil:** Bereit für fremde Tester am iPad. Alle schweren Befunde aus drei Gegenproben sind behoben. Der letzte ernste Punkt („Schutz 90 %“ und trotzdem fällt eine Mauer) ist in v0.99 gelöst: Die Karte des Morgens nennt, was heute Nacht wohl fällt. Noch nicht geprüft: v0.99 mit einem neuen fremden Tester, Bildrate und Gefühl am Gerät („Am Gerät offen“).

**Belege:**
- Tests in `tests/` (`node --test "games/nightfall-keep/tests/*.test.js"`, 357 Tests; `release.test.js`, `guide.test.js`, `gegenprobe.test.js`, `gegenprobe2.test.js` und `gegenprobe3.test.js` mit einem Test je Befund).
- Der Browser-Check `window.__smoke` (`src/smoke.js`, läuft über `npm run smoke -- nightfall-keep` in allen vier Größen). Er geht mit echten Tipps durch jeden Bildschirm und misst die Layout-Boxen: alles im Fenster, Schrift ab 13 px (Sätze ab 15, Zahlen der Kopfleiste ab 17), Tap-Ziele ab 44 px mit 8 px Abstand, kein Text vom Feld abgeschnitten, nichts ragt aus seinem Kasten, keine zwei Kästen über der Karte liegen aufeinander, höchstens 6 Dinge in der Kopfleiste, kein Fenster braucht Scrollen (außer drei Listen).
- **Härteprüfung:** Der ganze Ablauf läuft ein zweites Mal mit fremder, breiter Schrift (DejaVu Serif) und 110 % Textgröße. Kein Feld darf an den Maßen einer Schrift hängen.
- Szenen in `scenes.mjs` (`node scripts/shots.mjs nightfall-keep <szene> [--vp 1180x660]`): jeder Bildschirm, die Einführung Schritt für Schritt, Nahaufnahmen der späten Burg, Messungen.

## Befunde

Gefunden in v0.155.0 durch Fotos jedes Bildschirms in 1180 × 820 und 1180 × 660, einen Selbstversuch mit `scripts/play.mjs` (alte Einführung, dann die neue bis in Nacht 3), Bots und Lesen des Codes.

### A – verhindert TestFlight (10 gefunden, 0 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| A1 | Die Einführung bestand aus 5 Karten mit je 2–3 Sätzen. Kein Finger am Objekt, kein Nachhaken, das Ziel wurde nie genannt. Die Karte lag über der Bauleiste. Man konnte verlieren. | behoben: `src/guide.js`, 15 Schritte, je ein Satz. Der Schritt wird aus dem Spiel gelesen (was steht, was gewählt ist). `tests/guide.test.js` (Reihenfolge, ein Satz, bezahlbar, nicht verlierbar, falsche Tipps, App-Neustart), Smoke, Szenen `intro1`–`intro12`, `introNudge`, `introHelp` |
| A2 | Der erste Start führte in ein Menü mit 6 Knöpfen, dann in eine Auswahl aus 10 Karten. | behoben: Titel mit einem Hauptknopf „Spielen“, der die Einführung startet. Smoke („a new player needs exactly one main button“), Szene `title` |
| A3 | Kein Menü nach Vorgabe: Pause öffnete das Hauptmenü. „Einstellungen“ zeigte FPS-Anzeige, Export und Import des Spielstands (Textfeld, Tastatur) und einen Tipps-Schalter. | behoben: Pause mit Weiter, Neu starten (fragt nach), Karte wählen, Einführung, So spielst du, Version. FPS, Export, Import und Tipps-Schalter sind entfernt. Smoke, Szenen `pause`, `ask`; `release.test.js` „no developer function“ |
| A4 | Die Anleitung bestand aus vier Absätzen ohne Bild. Die Gegnerliste hatte keine Bilder. Gebäude und Zeichen ließen sich nicht nachschlagen. | behoben: „So spielst du“ mit 5 Karten und Nachschlagen (7 Zeichen, 17 Gebäude und Ausbauten, 5 Stufen der Burg, 10 Gegner). Zahlen aus `config.js`. Smoke, `release.test.js`, Szenen `manual1`–`5`, `lookup*` |
| A5 | 1180 × 660: Der Kronrat brauchte Scrollen (Smoke „OFFEN“). Das Gebäude-Fenster lag über dem Kronrat-Knopf. | behoben: Kronrat als drei Reihen; ein offenes Fenster blendet Kronrat und „Nacht starten“ aus. Smoke grün in allen vier Größen, auch in der Härteprüfung. **Die Duldung in `scripts/smoke.mjs` (`PENDING`) kann weg.** |
| A6 | Ein Spielstand, der sich lesen lässt, aber das Spiel bricht, führte über „Letzten Stand laden“ wieder in denselben Fehler. Kein Test für defekte Stände. | behoben: Prüfung beim Laden (`sim/save-format.js check`), dann Backup, sonst neues Dorf mit Hinweis. Bricht das Spiel zweimal ohne eine geschaffte Phase, wird der Stand entfernt (`main.js`, `meta.crash`). `release.test.js` „broken save“, Szenen `broken`, `error` |
| A7 | Dieselbe Sache hatte zwei Namen: „Bergfried“ und „Burg“, die Seite hieß morgens „Osten“ und im Endbild „Bachfurt“. Dazu „LP“, „Upgrade“, „Tutorial“. | behoben: überall „Burg“ (Stufe 4 heißt „Steinburg“), überall die Himmelsrichtung, „Leben“, „Ausbau“, „Einführung“. Straßennamen sind gestrichen. `release.test.js` „all words“ |
| A8 | Kronrat: Die letzten Beschlüsse jeder Reihe kosteten 8 Punkte. Eine Kampagne bringt 11. Mit 1 + 2 + 3 + 8 = 14 waren drei Beschlüsse nie erreichbar. | behoben: Kosten 5 (siehe Balance). `release.test.js` „the council fits the twelve nights“ |
| A9 | App-Icon: ein Platzhalter (flache Silhouette), nur 180 und 512 px, beide mit Alphakanal. | behoben: `icon-1024.png`, `-512`, `-180` als RGB ohne Alpha, gezeichnet aus dem Burgbild (`menu-art.js drawAppIcon`, Szene `icon`). `release.test.js` „app icon“ |
| A10 | Hintergrund: Nur `visibilitychange` setzte das Tempo still auf 0, ohne Zeichen. Anruf oder Kontrollzentrum (`blur`), `pagehide` und Drehen pausierten nicht. | behoben: `away()` in `main.js` öffnet in einer laufenden Nacht das Pause-Menü; bei der Rückkehr beginnt die Uhr neu (`loop.resume`). Smoke, `release.test.js` „coming back from the background“, Szene `background` |

### B – stört (20 gefunden, 3 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| B1 | Schriften mit 11 und 12 px (gesperrte Bau-Knöpfe, Stufen der Burg, Schloss im Kronrat); Sätze mit 13 und 14 px. | behoben: `release.test.js` „type“, Smoke je Bildschirm |
| B2 | Spieltexte lagen in `config.js`, `ui.js`, `main.js`, `sim/` und `index.html`. | behoben: `src/texts.js`. `config.js` hält kein Wort mehr. `release.test.js` „all words live in texts.js“ |
| B3 | Emoji als Zeichen (Krone, Schloss, Münze). | behoben: eine Linien-Icon-Familie (`icons.js`) |
| B4 | Kontrast: Schrift auf gelben Knöpfen 3,6 : 1, rotes Angriffsschild 3,8 : 1, halb durchsichtige Karten für „zu teuer“ und „gesperrt“. | behoben: dunkle Schrift auf Gelb, dunkleres Rot, zu Teures zeigt ein blasses Bild und einen roten Preis. `release.test.js` „contrast“ |
| B5 | Kopfleiste nachts: 3 Werte, 4 Tempo-Knöpfe, Menü = 8 Dinge. | behoben: Pause und ein Tempo-Knopf (1×, 2×, 3×) = 6. Smoke („the head bar holds“) |
| B6 | Preise ohne Zeichen („18“), „Umweg +120“ ohne Einheit, Länge in „Schritt“. | behoben: Münze vor jedem Preis; „Umweg“ ohne Zahl (das Fenster nennt, wer herumläuft); „Schritt“ gestrichen |
| B7 | Fehlversuche ohne genauen Grund („Nicht genug Gold“). | behoben: „Es fehlen 7 Gold.“; jeder Fehlversuch der Sim nennt einen Grund (Fuzz-Test) |
| B8 | Bauvorschau zeigte nur einen Ring. Der eigene Nachbarschaftsbonus stand unter ✓ und ✕. | behoben: Das Gebäude steht blass an seinem Platz, der Bonus darüber, Linie zum Nachbarn, grüne Punkte an guten Plätzen. Szene `bonus` |
| B9 | Nach dem Bauen öffnete sich das Gebäude-Fenster von selbst und verdeckte „Nacht starten“. | behoben: zurück zur Karte |
| B10 | Niederlage: drei Zeilen mit Straßennamen; das Bild der gefallenen Burg war ein Platzhalter. | behoben: ein Grund, ein Rat, „Nochmal“. `sim/campaign.js defeatCause`, Smoke, Szenen `lost`, `lostEarly`, `lostBoss` |
| B11 | Späte Burg: gelbe Punkte, grüne Rauten und Wimpel als Zeichen der Stufe (wirkten wie Fehlermarken). Langbogen und Ballista sahen gleich aus (NK-196 b). | behoben: ein Stern je Stufe am Fuß; der Langbogen ist mannshoch, die Ballista steht als Maschine auf dem Turm. Szene `closeTowers` |
| B12 | Späte Burg: Mauern, die auf den Betrachter zulaufen, lagen wie ein weißes Band. Tore von der Seite: zwei Türme unter einer grauen Blase, kein Durchgang zu erkennen. Pforten schwebten über der Mauerkrone oder saßen auf Endtürmen. | behoben: Wehrgang zwischen zwei Zinnenreihen, Schatten am Boden; am Tag stehen die Torflügel offen zur Straße; Pforten sitzen in der Mauerfläche, 42 px von jedem Ende. Szenen `closeWest`, `closeNorth`, `closeGate`, `closePass`, `graupass-12`, `ford-12` |
| B13 | Morgens bei zwei Seiten lief die Überschrift über drei Zeilen. | behoben: zwei Seiten nennen nur wer und woher; die Zahlen stehen auf den roten Schildern |
| B14 | „Bewegung reduzieren“ galt nur für einen Puls im Kronrat. | behoben: CSS global; auf der Karte stehen Wind, Wasser, Wolken, Nebel, Glühwürmchen, rote Pfeile und Marken still (`render.js view.calm`). Szene `calm` |
| B15 | Doppeltipp: „Nacht starten“ wurde an derselben Stelle zu „Nacht überspringen“; nach einem Ausbau oder Beschluss stand dort der nächste Kauf. | behoben: Kauf-Knöpfe ruhen 450 ms; die Nacht lässt sich erst nach 450 ms und 12 Bildern überspringen. Smoke |
| B16 | Der Dreh-Hinweis erschien nur bis 1100 px Breite; das Spiel lief darunter weiter. | behoben: jeder Hochformat-Bildschirm, mit Zeichen; Drehen pausiert. Szene `portrait` |
| B17 | **Bildzeit ohne Grafikkarte.** Nacht 12, Festung: 25–28 ms von Bild zu Bild. | **offen, am Gerät.** Grund: Die eigene Arbeit je Bild liegt bei 6–7 ms (Sim, Oberfläche, Zeichenbefehle); der Rest ist das Malen auf der CPU, das es am iPad nicht gibt. Ein Versuch (Dorfboden als fertiges Bild) brachte ohne Grafikkarte nichts und ist zurückgenommen. Messung unten |
| B18 | **Wer die Angriffsseite ignoriert,** fällt auf Kronland, Steinkrone, Frostmark und Dornwald erst nach Nacht 5 (NK-195 b). | **offen, nach dem Test.** Grund: Balance nur auf Auftrag. Er gewinnt auf keiner Karte; früher zu fallen hieße, Kronland für Neulinge härter zu machen |
| B19 | Am ersten freien Morgen kamen bis zu drei Hinweise nacheinander (je 7 Sekunden). | behoben: höchstens ein Hinweis je Morgen, das Dringendste zuerst (was nur heute zählt, dann Kronrat, dann die Frage des Morgens). `guide.js dueTip`, Test „hints after the introduction“ |
| B20 | **Kronrat: Eine Reihe ganz zu gehen ist für den Bot klar schwächer als mischen.** Graupass: Militär zuerst 8 von 64 Siegen (mit Steuern als zweitem Beschluss 18), gemischt 44. Weidenfurt: Magie zuerst 8 von 64 (mit Steuern 28), gemischt 58. | **offen, nach dem Test.** Grund: Der Bot baut kaum Magiertürme und führt Trupps nur einfach; ob Menschen in dieselbe Falle laufen, ist nicht gemessen. Eine Änderung braucht mehrere Vergleiche mit 64 Seeds und ein Urteil von Mauritz. Vorschlag: „Steuern“ aus dem Baum nehmen (als festes Gold am Morgen) oder Kronwache und Manaquelle stärken. Messung unten |

### C – Detail (11 gefunden, 2 offen)

| # | Befund | Status |
|---|---|---|
| C1 | Toter Code: `tutorial.js`, Export/Import, FPS-Anzeige, `nightLabel`, `defeatAdvice`, `guideLift`, `canopy`, `countLabel`, `randInt`, `pick`, Nahrung als Bonus, Straßennamen, alte CSS-Regeln. | entfernt |
| C2 | 23 Bilder ohne Verwendung (8 MB): `keep-castle*`, `keep-wood`, `gatehouse*`, `fire-trap*`, `palisade-spikes`, `feature-*`, `decor-trees`, alte Ausbau-Bilder. | gelöscht, samt Zeilen in `requests.json`, `requests-art.json` und `ASSETS.md`. `release.test.js` „no leftovers“ |
| C3 | Fehlermeldungen im Code auf Deutsch. | Englisch |
| C4 | Der Bot hing an einem Spieltext („Nicht genug Kronpunkte“). | Regel statt Text (`tests/helpers.js`) |
| C5 | Im Nachschlagen stand der Preis nicht am Rand; der Bogenturm zeigte das alte Steinbild. | behoben |
| C6 | Ein Hinweis lag auf der Leiste beim Bauen. | Hinweise weichen, wenn man baut; die Meldung steht höher |
| C7 | Pulsierender Ring um wählbare Beschlüsse (Dauerbewegung im Fenster). | entfernt |
| C8 | Nachts ist ein Tor von der Seite geschlossen und zeigt keinen Durchgang. | offen (am Tag stehen die Flügel offen; nachts tragen bedrohte Tore ihr Schild) |
| C9 | Unter „Bewegung reduzieren“ liefen Rauch und Wetter weiter. | teils behoben: Rauch, Schnee, Nebel und Laub stehen still. **Offen:** Dorfbewohner, Tiere und Banner bewegen sich weiter (klein; sie gehören zum Spiel wie die Gegner). Szene `calm` |
| C10 | Siedlerhöfe stehen teils außerhalb eines engen Rings (NK-196 c). | gestrichen: Das ist die Wahl „enger oder weiter Ring“. Höfe kosten nichts und bauen sich selbst wieder auf |
| C11 | Die Karte der Einführung zeigte beim Turm-Bauen die Hinweise „+45 Reichweite“ auf vier Hügeln. | behoben: In der Einführung zählt nur die markierte Stelle. Szene `intro3` |

## v0.99 (27.12.)

| Punkt | Was geändert | Beleg |
|---|---|---|
| Rote CI zu 8d5e4d6 | Die Karte war bei 1133 × 744 höher als 150 px (153, WebKit 152). Mit c39bf6a behoben; dessen Lauf war für NK in allen vier Chromium-Größen und zwei WebKit-Größen grün, dann hat ihn ein neuerer Push abgebrochen. | Logs der Läufe 52157585644 und 52161663091 |
| „Schutz“ sagt „hält“, aber eine Mauer fällt | `sim/night-forecast.js` lässt die Nacht auf einer Kopie laufen, mit den Regeln des Spiels und ohne Eingriff des Spielers. Die Karte sagt „Burg hält · Mauer im Norden und 2 mehr fallen wohl“. Seiten mit Verlust tragen kein Häkchen. „Rat“ und Balance sind unverändert. | `tests/forecast.test.js`: Vorhersage = Ergebnis jeder Nacht ohne Eingriff auf zwei Karten |
| Rechenzeit | Eine Nacht kostet 5 bis 145 ms (Node, 72 Nächte); sie läuft in Scheiben von 5 ms je Bild (`nights.forecastMs`). Am iPad nicht gemessen. | Messung 27.12. |
| Tageskasten | Drei Textzeilen und eine Reihe Schritte. Höhe bei 1180 × 660: Morgen 3: 135 px, 4: 172, 8: 160 (vorher 176), 10 und 11: 160. Der Norden ist unter der Karte zu sehen; das Lager am Rand zeigt weiter das rote Schild. | Szenen `cardSize`, `card-3`, `card-8`, `card-12` |
| Sterne | Kartenwahl, Anleitung und Ende der Einführung hatten sie; neu im Pause-Menü mit Zahl der Verluste. | `forecast.test.js`, Szene `pause` |
| Niederlage | Durchbruch ohne Kaserne: „baue eine Kaserne“ statt „schicke einen Trupp“. Endbilder zeigen die ganze Burg. | Szenen `lost`, `won` |

## Gegenprobe 3 (27.12., fremder Tester auf v0.158: ganze Partie, Sieg mit 2 Sternen, 285 Befehle, 0 Konsolenfehler)

Bilder des Testers: `scripts/out/play/nk-t3/`. Behandelt in v0.159.0. Tests: `tests/gegenprobe3.test.js`; was nur der Browser zeigt, prüft `src/smoke.js`.

**Schwer**

| # | Befund | Ursache | Was geändert | Beleg |
|---|---|---|---|---|
| 1 | Bei Schutz 68 % (Startknopf rot) riet der „Rat“ zu einem Haus; Mauer und Turm fielen. Bei 90 % trotzdem „sichern“. | Zwei Schwellen: Der Rat ließ ab 65 % erst wachsen (v0.158), Balken und Knopf urteilten bei 90 %. „Sicher“ wurde an der ungerundeten Zahl geprüft, gezeigt wurde die gerundete. | **Eine Schwelle (`holds`):** Hält eine Seite nicht und ist ihr Schritt bezahlbar, ist er der Rat. Erst danach Haus, Stufe, Seite des Endgegners. Geurteilt wird an der Zahl, die dasteht (90 % hält, 89 % nicht). `threat.fair` ist gelöscht. | Test „finding 1“ (jeder Morgen von vier Partien: offene, bezahlbare Seite → Rat „sichern“); selbst gespielt |
| 2 | Nachts auf Mauer oder Schild „Kein Trupp hier“ getippt: Es kam die Gegner-Info, kein Trupp lief. | v0.158 fragte zuerst nach einem Gegner im Umkreis, dann erst nach der Mauer. | Trefferflächen statt Rangfolge (`sim/night-tap.js`): Das Schild über der Mauer und die Mauer selbst schicken den Trupp; der Gegner antwortet, wenn der Finger ihm näher ist als der Mauer. | „finding 2“; nachgespielt (`nk159`, Bilder 135 und 187: Gegner am Tor, Trupp läuft) |
| 3 | Der Rat schlägt einen Turmplatz vor, an dem er selbst rot warnt. Vorschau 58 %, eigener Platz 68 %. Kaserne statt billigerem Ballista-Ausbau. „Mauer 19 Gold“ statt Ruine für 8. | Der Platz wurde nach Nähe zum Mauerende gesucht, nicht nach Wirkung; die Warnung kannte nur „vor der Linie“. Der Plan kannte nur den ersten Ausbauweg. Ruinen kannte er nicht. | Der Platz: hinter der Mauer oder auf ihr, nie dort, wo Gegner vorbeikommen (`sim/exposure.js`: vor der Mauer an der Straße, am Weg um die Mauer), und von diesen der mit dem meisten Schussfeld. Der Plan vergleicht beide Ausbauwege und die Kaserne nach Wirkung je Gold. Eine gefallene Mauer heißt „Mauer wieder aufbauen“ zum Preis des Wiederaufbaus. Die Vorschau rechnet für den Platz unter dem Finger. | „finding 3“ (drei Karten bis Nacht 9: kein Vorschlag im Weg der Gegner oder vor der Mauer) |
| 4 | Speerträger für 24 Gold: „Schutz gegen ihn“ blieb bei 72 %. Vier Ausbauten ließen 98 % stehen. | Die Schätzung rechnete jeden Soldaten gleich. Ein Kauf zeigte seine Wirkung auf den Schutz nicht. | Die Schätzung zählt Stufe und Weg der Kaserne (Speere treffen Endgegner und Reiter härter) und den Drill. Jeder Kauf, der schützen kann, zeigt vorher „Schutz Westen 72 % → 75 %“ oder „Schutz Westen bleibt 98 %.“ – im Fenster je Ausbau und in der Leiste beim Bauen. Die Zahl ist auf einer Kopie des Dorfs gerechnet: Sie steht nach dem Kauf so da. | „finding 4“, „finding 6“ in `gegenprobe.test.js` (angesagte Zahl = Zahl nach dem Schritt) |
| 5 | Drei Tipps auf den Nordturm ohne Wirkung; nach Verschieben der Karte ging es. | Der Streifen, in dem die Karte des Morgens liegt, ist so hoch wie sie und nahm links und rechts von ihr jeden Tipp (`#ui > *` schlug `.hud-bar { pointer-events: none }`). | Der Streifen nimmt keine Tipps mehr; nur seine Kästen. Die Karte ist dazu ein Viertel niedriger und schmaler. | „finding 5“; Smoke „morning“ tippt neben die Karte; Szene `probe` vorher: 3 von 10 Türmen taub |
| 6 | „Lang genug. Kein Gegner geht herum“, später gehen Wölfe und Plünderer herum. | Der Satz galt nur für die Gegner dieser Nacht. | „Kein Gegner“ steht nur, wenn keine Art herumginge. Sonst: „Heute Nacht geht niemand herum. Wölfe gehen herum, wenn sie kommen.“ | „finding 6“ |

**Leicht**

| # | Befund | Was geändert | Beleg |
|---|---|---|---|
| 7 | Ringplan erscheint plötzlich; dass man frei ziehen kann, steht nirgends. | Die Leiste beginnt mit „Ringplan: 6 Stücke, zusammen 120 Gold. Der Haken baut nur dieses Stück“, darunter: „Das Kreuz schließt den Plan. Du kannst jede Mauer auch selbst mit dem Finger ziehen.“ | Test „findings 7, 12, 15, 16“ |
| 8 | Am dritten Tag „Schutz %“, „bis sicher“ und „Rüstung“ auf einmal; „Schutz“ nie eingeführt. | Der erste freie Morgen erklärt „Schutz“ und „Rat“ (erster Hinweis). „Bis sicher“ ist weg. Die Rüstung kommt einen Morgen später (`nights.bossWarn` 9 → 8). | Smoke „morning“ |
| 9 | Grüne Punkte nur durch Probieren verstanden; vorgeschlagener Hausplatz ohne Bonus. | Die Haus-Leiste sagt: „Grüne Punkte: Neben einem Hof bringt es 3 mehr.“ Der Vorschlag der Karte nimmt den Platz, der am meisten bringt, und keinen an einer Straße (`houseSite`). | „findings 9, 10, 18“ |
| 10 | Turm am Mauerende ohne „Mauer daneben +35“. | Der Bonus wurde von der Mitte der Mauer gemessen. Jetzt zählt ihre ganze Linie. | „findings 9, 10, 18“ |
| 11 | Bei zwei Seiten zeigt der Kasten nur einen Schutz. | Die Kopfzeile nennt jede Seite mit ihrer Zahl. | „findings 8, 11, 14, 17“, Smoke |
| 12 | „Mana“, „Segen lädt“, „Segen-Vorrat“. | Ein Wort: Mana („Mana je Sekunde“, „Mana höchstens“). | „findings 7, 12, 15, 16“ |
| 13 | „Neuer Turm 71 Gold“, die Karte sagt 25. | Ein neuer Turm kostet auf der Karte, was er kostet; sein Ausbau ist der nächste Schritt. | „finding 3“ |
| 14 | „Nachtkönig aus Südosten und Westen“. Kaserne für den Südosten im Nordwesten. | Mit dem Endgegner steht nur seine Seite. Die Kasernen-Leiste sagt: „Der Platz ist frei wählbar: Der Trupp läuft nachts zu jeder Mauer.“ | „findings 8, 11, 14, 17“ |
| 15 | Wörter: „Dein Trupp“ vor dem ersten Trupp, „Meisterstufe“, „Hier wächst die Burg“, „Kaserne voll“. | „Mit einer Kaserne: …“, „Gebäude-Stufe 3“, „Zu nah an der Burg.“; die Kasernen-Leiste nennt vorher „Höchstens fünf Trupps“. | „findings 7, 12, 15, 16“ |
| 16 | Dritter Stern erst am Ende zu sehen. | Die drei Bedingungen stehen in der Kartenwahl, in „So spielst du“ und im Satz am Ende der Einführung. | „findings 7, 12, 15, 16“ |
| 17 | Der Tageskasten deckt ein Drittel der Karte; „Rammbocksturm“ abgeschnitten; „Mauer gebaut“ halb verdeckt; Schild auf Reparaturpreis; drei Schilder übereinander. | Die Karte ist 110 bis 195 px hoch (vorher bis 260) und schmaler: eine Zeile Schutz, eine Reihe Schritte, zwei Zeilen Endgegner; sie zählt keine Gegner mehr auf (das tun die roten Schilder). Meldungen stehen über der Bau-Leiste und neben einem offenen Fenster. Der zweite Text am Straßen-Ring („Von hier: Norden“) ist weg. **Offen:** Ein Randpfeil kann einen Preis auf dem Feld kurz verdecken; er wandert mit der Karte. Kein Fall in meiner Partie. | Smoke „morning“ (Höhe), Bilder `nk159` |
| 18 | +103 statt erwarteter 97; „7 Gold“ gegen „+9“; „Je Haus 0 → 2“; 26 Gold der Burg; „bis sicher“ springt; Vorschau 93 % gegen 98 %. | Neben dem Gold steht, was der nächste Morgen bringt („+103“). Die Karte rechnet nach jedem Beschluss neu. „Zusätzlich je Haus“. „Die Burg bringt mindestens 26“. „Bis sicher“ ist weg. Die Vorschau rechnet für den gewählten Platz. | „finding 18“, „own find: the card is counted again …“ |

**Selbst gespielt** (`scripts/play.mjs`, Sitzung `nk159`: ganze Partie Kronland, 195 Befehle, immer dem „Rat“ gefolgt, Sieg mit 1 Stern, 1 Gebäude verloren, keine Konsolenfehler). Dabei gefunden und behoben:

| Fund | Was geändert |
|---|---|
| Zweiter Tipp auf „Weiter“ traf „Einführung überspringen“ (der Knopf rückte an dessen Stelle). | „Weiter“ steht fest links, „überspringen“ am Rand. |
| Nacht gestartet, während die Einführung noch spricht: „Baue erst …“, obwohl gebaut war. | „Tippe erst oben auf „Weiter“.“ |
| Zweites Schild „Von hier: Norden“ schob das rote Schild auf die Mauer. | Der Ring bleibt, sein Text ist weg. |
| Wolf vor einer langen Mauer: „Ziehe die Mauer lang“. | „Deine Mauer ist lang genug: Er muss sie brechen.“ |
| Nach „Handelsrouten“ sagte die Karte weiter „+7“. | Die Karte rechnet nach jedem Beschluss neu. |
| Vorgeschlagener Turm stand 80 px vor der Mauer neben dem Lager. | Vorschläge nur hinter der Mauerlinie oder auf der Mauer. |
| Kaserne im Weg der Gegner ohne Warnung. | Die Warnung gilt für jedes Gebäude. |
| Tipp auf die Türme der Festung rief die Trupps nicht. | Die Burg nimmt Tipps auf ihrem ganzen Bild (`keepAt`). |

**Ehrlich offen:** „Schutz“ schätzt, ob die Angreifer vor der Burg fallen. Gemessen mit dem Rat-Bot (48 Partien, 570 Nächte): ab 95 % ging in 77 % der Nächte nichts verloren, bei 90–95 % in 43 %; die Burg wurde ab 90 % nie getroffen. In der letzten Nacht fällt fast immer eine Mauer (die Karte sagt es: „Er schlägt Mauern ein“). In meiner Partie stand am letzten Morgen „Südosten 90 %“; ohne Trupp an der Mauer fiel sie, die Burg sank unter die Hälfte. Der Schutz zählt die Trupps mit (jetzt im Hinweis zum ersten Trupp). Eine schärfere Schätzung verschiebt die Balance der Bots und gehört in ein eigenes Paket.

## Gegenprobe 2 (27.12., fremder Tester auf v0.157: ganze Partie, Sieg mit 2 Sternen, 310 Befehle, 0 Konsolenfehler)

Bilder des Testers: `scripts/out/play/nk-t2/`. Behandelt in v0.158.0. Tests: `tests/gegenprobe2.test.js` („finding n“); was nur der Browser zeigt, prüft `src/smoke.js`.

| # | Befund | Ursache | Was geändert | Beleg |
|---|---|---|---|---|
| 1 | Reichweite falsch: Turm mit Hügel und Mauer zeigt 175, der Kreis ist größer. | Das Fenster zeigte den Wert der Stufe, Kreis und Kampf rechneten Hügel und Mauer dazu. | Eine Quelle `synergies.js towerRange` für Fenster, Kreis und Kampf. Das Fenster zeigt die ganze Zahl und darunter „Darin: Hügel +45 · Mauer daneben +35“. Ausbau-Zeilen nennen auch die neue Reichweite. | Test „finding 1“; nachgespielt (`nk158`, Bild 029: 220) |
| 2 | „Dein Gold reicht nur für eines“, obwohl es für keines reicht (wieder). | Mit dem Haus als „Ausbauen“ (18 Gold) stimmte der Satz rechnerisch; der Tester las „eines“ als Sichern oder Burg. Ein Satz über das Ganze kann nicht stimmen, wenn „Sichern“ aus Schritten besteht. | Der Satz ist weg. Jeder Schritt zeigt seinen Preis; rot, wenn das Gold fehlt. | „finding 6“ in `gegenprobe.test.js` (kein Satz mehr; Preis = Abzug an jedem Morgen einer Partie) |
| 3 | „Alles ist gesichert“ vor Nacht 11 und 12; am letzten Morgen fehlen 445 Gold. | Die Straße des Endgegners wurde erst am letzten Morgen ausgelost. Die Karte kannte nur die heutige Nacht. | **Regel:** Der Endgegner kommt über die Straße der ersten Nacht (alt: ausgelost). Vier Morgen vorher nennt die Karte seine Seite, den Schutz gegen ihn und den nächsten Schritt mit Preis (`bossSide`). „Alles ist gesichert“ gibt es nicht mehr. | „finding 3“ (vier Karten: Seite stimmt, Zufall unberührt), Szenen `card-8`, `card-10` |
| 4 | Haus zeigt „+7“, bringt mit Handelsrouten und Hof mehr. | Das Fenster zeigte den Wert der Stufe. | Eine Quelle `day.js houseIncome` für Fenster, Karte und Morgen-Gold; „Darin: Hof daneben +3 · Kronrat +2“. | „finding 4“ (Summe der Häuser = Gold am Morgen) |
| 5 | Ring: kostet 111, der Haken zeigt 28. | Der Haken baute ein Stück, die Karte nannte den ganzen Ring. | Die Leiste sagt: „Der Haken baut dieses Stück für 28 Gold. Danach kommt das nächste: 4 Stücke, zusammen 111 Gold.“ Nach dem Haken steht das nächste Stück bereit, bis der Ring zu ist. | „finding 5“ (Stücke = Preis des Rings) |
| 6 | Burgausbau erst vor Nacht 6 gefunden; ein Hinweis nannte die Burg, das Band bot nur das Haus. | „Ausbauen“ zeigte nur eines von beiden. | Die Karte zeigt rechts immer beide Zeilen mit Preis: Haus (oder Markt) und die nächste Stufe, ab dem ersten Morgen. Der Hinweis „Tippe auf deine Burg“ ist weg. Das „Rat“-Zeichen steht am Schritt, den das Spiel als Nächstes täte. | „findings 6–9“, Smoke „morning“, Bild `nk158` 024 |
| 7 | „Tippe auf ein Gebäude: Du kannst es ausbauen“ erst vor Nacht 9. | Ein Hinweis je Morgen, dieser stand hinten. | Die Karte bietet „Haus zum Markt · +8 Gold jeden Morgen · 18 Gold“ an, sobald das mehr bringt als ein neues Haus; „Turm ausbauen“ ist ein Schritt von „Sichern“. Der Hinweis rückt nach vorn. | „findings 6–9“, Bild `nk158` 032 |
| 8 | Rüstung des Nachtkönigs erst nach Nacht 7. | Die Zeile begann vier Morgen vorher. | Sie steht ab Nacht 3 (dem ersten freien Morgen) jeden Morgen da, mit dem Weg in Zahlen (`nights.bossWarn` 4 → 9). | „findings 6–9“ |
| 9 | Band empfiehlt „1 Kaserne“, der Startknopf warnt „Westen: kein Turm“. | Zwei Rechnungen. | Eine Stimme: Der Startknopf zeigt die Seite und die Zahl der Karte („Westen: Schutz 61 %“). | „findings 6–9“ |
| 10 | Schilder falsch oder verdeckt: „Norden“ unten im Süden, zehn Schilder beim Bauen, Kronrat-Knopf über einer Zahl, Karte springt. | Schilder wichen jedem Kasten nach unten aus. Beim Bauen stand jeder Bonus als Schild auf dem Feld. Die Kamera sprang. | Unter einem offenen Fenster wird ein Angriffsschild nicht gezeichnet (statt falsch zu stehen); neben den Eck-Knöpfen rückt es nach links. Beim Bauen liegen keine Bonus-Schilder mehr auf dem Feld (Hügel: gestrichelter Rand, Mauer: grüne Punkte, Zahlen in der Leiste). Bewegt das Spiel die Karte, gleitet sie. | Smoke „keep“ (kein Schild unter dem Fenster), „late morning“ (kein Schild unter Knöpfen); Bild `nk158` 027 |
| 11 | Grüne Punkte empfehlen Turmplätze vor der Mauer; der Turm dort fiel ohne Meldung. | Punkte lagen rund um die Mauer. Die Nacht meldete keine Verluste. | Punkte nur hinter der Mauer (`behindWall`). Davor warnt die Leiste: „Vor der Mauer: Hier erreichen ihn die Gegner zuerst.“ Jeder Verlust wird in der Nacht gemeldet (siehe 14). | „finding 11“ |
| 12 | „Südosten sichern“ schlägt Kasernen woanders vor; warum der Balken grün wurde, stand nirgends. | Der Schritt zeigte seine Wirkung nicht. | Jeder Schritt zeigt „Schutz 61 % → 78 %“, der Balken seine Zahl; grün heißt „Hält ab 90 %“. Die Kaserne steht innen, so nah an der Seite wie Platz ist. | „finding 6“, „findings 6–9“ |
| 13 | „Mauer schließen, 15 Gold“ schließt nichts; „Der Umweg wird länger“ – gut oder schlecht? „Ring zeigen“ nie eingeführt. | Die Karte bot auch Mauern an, die nur ein Ende schlossen. Der Text nannte eine Länge statt einer Folge. | „Mauer schließen“ gibt es nur, wenn danach niemand mehr herumgeht. Das Wort „Umweg“ ist weg: „Wölfe gehen weiter herum. Diese Mauer schließt die Lücke nicht.“ oder „Für Wölfe ist der Weg herum jetzt zu lang. Sie müssen die Mauer brechen.“ Bei Gebäuden steht nur etwas, wenn sich etwas ändert. „Ring zeigen“ trägt seinen Satz: „Ein geschlossener Ring: Niemand geht mehr um deine Mauern, an jedem Tor schießen Wachen.“ | „finding 13“ |
| 14 | Endkampf stumm: Mauer bricht ohne Meldung, „Alle Trupps stehen an Mauern“. | Die Nacht meldete nichts. | Meldung je Verlust („Die Mauer im Südosten ist gebrochen“, „Bogenturm im Norden zerstört“). Die Trupp-Zeile sagt dann: „Die Mauer ist gebrochen · Tippe auf die Burg“. | „finding 14“ |
| 15 | Tipp auf einen Gegner am Tor: „kein Trupp, baue Kaserne“. | Die Mauer ging vor. | Ein Gegner direkt unter dem Finger geht vor; ohne Trupp fragt eine Mauer nach nichts. | „finding 15“ |
| 16 | Magierturm ohne Zahlen vor dem Kauf; Kronwache nicht angesagt; Burgsegen: wie viel? Turm versetzen wird nie vorgeschlagen. | – | Türme zeigen vor dem Platz „Schaden 8, Reichweite 145“ und am Platz die Zahl mit Hügel und Mauer. Kronwache: „Ab dem nächsten Morgen …“. Burgsegen: „… um 80. Das kostet 30 Mana“. **Offen (Backlog):** „Turm versetzen“ als Vorschlag der Karte – ein eigener Planer, nicht einfach. | „findings 16–17“ |
| 17 | Unerklärt: fünf Punkte, Kreis um die Burg, „45 weiter“, grüne Quadrate, „Die Schafe ziehen weg“, Höfe von selbst, „5 von 5“, grüner Balken nicht voll. | – | „Stufe 1 von 5“ in Worten. Der Kreis erscheint nur mit seinem Grund („Zu weit draußen“). „Reichweite +45“. Kästchen nur im Mauer-Werkzeug mit seinem Satz, nicht an der Mauer der Karte. Das Schaf-Schild ist weg. „… steht. Neu: Kaserne. Siedler bauen von selbst dazu.“ „Voll: 5 Trupps“. „Schutz 93 % · Hält ab 90 %“. | „findings 16–17“ |

**Dabei selbst gefunden:** Wachen an den Toren schossen kurz nicht mehr (meine Änderung an der Reichweite; der Test `fortress.test.js` fing es, behoben).

**Nachgespielt** mit `scripts/play.mjs` (Sitzung `nk158`, 33 Bilder, keine Konsolenfehler): Einführung, erster freier Morgen (Karte mit Preis und Wirkung je Schritt, Rüstung ab Nacht 3), „sichern“ (Mauer, Turm am Mauerende: „Schaden 12 · Reichweite 220 (Hügel +45)“), Turm-Fenster (220, „Darin: Hügel +45“), „Haus zum Markt“. Späte Morgen als Szenen `card-8`, `card-10`, `card-12` mit echten Tipps.

## Gegenprobe 1 (27.12., fremder Tester auf v0.156: Einführung und eine Partie, 235 Befehle, Niederlage in Nacht 12)

Bilder des Testers: `scripts/out/play/nk-t1/`. Behoben in v0.157.0. Jeder Befund hat einen Test in `tests/gegenprobe.test.js` („finding n“) oder eine Prüfung im Browser-Check (`src/smoke.js`).

| # | Befund des Testers | Ursache | Status in v0.157 und Beleg |
|---|---|---|---|
| 1 | Die Siegbedingung der letzten Nacht kam zu spät. „Starke Treffer“: Was ist stark? Elf Nächte ohne Fehler, dann unlösbar. | Die Rüstung stand nur als Wort da. Die Karte „sichern“ riet gegen den Endgegner zu neun neuen Holztürmen (je 2 Schaden). Wer nur der Karte folgte, baute nie Häuser, nie Kasernen und kam nie zur Festung. | **behoben.** (a) Einführung, neuer Schritt: „Nacht zwölf bringt den Nachtkönig: Baue die Burg vorher zur Festung aus.“ (b) Fünf Punkte unter dem Leben der Burg; „Ausbauen“ zeigt „Stufe 3 von 5“. (c) Ab Nacht 8 jeden Morgen eine Zeile in der Karte: „Nachtkönig in 4 Nächten · Rüstung 10: Ein Turm auf Stufe 1 trifft ihn nur mit 2, auf Stufe 3 mit 13. Stufe 3 gibt es ab der Festung: noch 3 Stufen, 390 Gold.“ (Zahlen aus `config.js`, `sim/boss-plan.js`). (d) „Sichern“ plant Schritt für Schritt, was je Gold am meisten schützt: Turm ausbauen, neuer Turm, Kaserne (`weak-point.js`). (e) „Ausbauen“ bietet erst Häuser, dann die nächste Stufe (`morning-choice.js growStep`). (f) Der Schutzbalken am Morgen des Endgegners ist an ganzen Bot-Nächten geeicht. (g) Der Rat nach der Niederlage passt zur Burg. Tests „finding 1“ (5 Tests), Szenen `card-8`, `card-10`, `card-12`, `intro12` |
| 1 (Check) | Kann ein Spieler, der immer „sichern“ wählt, die Festung bezahlen? | – | **Check-Befund, behoben über den Rat der Karte, kein Wert geändert.** Bot `cardBot` (folgt nur der Karte). Vorher (v0.156-Karte, Normal, 48 Partien): Festung 0, Siege 0. Jetzt: Kronland Leicht 13 von 16 Siegen, Festung in 13 (im Schnitt Nacht 10,1); Normal: Kronland 4 von 16, Graupass 9 von 16, Weidenfurt siehe Messungen. Der gute Bot bleibt bei 14–16 von 16. **Offen für Gegenprobe 2:** Auf „Normal“ gewinnt, wer nur der Karte folgt, seltener als die Hälfte |
| 2 | Mauer-Logik nicht lesbar. Mauer bis an den Hügel, trotzdem „gehen herum“. Rote „Umweg“-Pfeile an Mauern, die „sichern“ selbst gebaut hatte, daneben „hält“. „Ring zeigen“ zeigte in den Südwesten, der Angriff kam aus Norden. | Ein Hügel hält niemanden auf; das stand nirgends. Die Mauer der Karte war eine feste kurze Linie. Der Schutzbalken rechnete Gegner, die herumgehen, als aufgehalten. | **behoben.** (a) Im Mauer-Werkzeug zeigen helle Kästchen, wo eine Mauer dicht anschließt (Wald, Fels, Wasser); der Text sagt es, auch: „Ein Hügel hält niemanden auf.“ (b) Die Mauer von „sichern“ wird an jedem Ende länger, bis niemand mehr herumgeht (`secureWallLine`). (c) Wer herumgeht, zählt beim Schutz als nicht aufgehalten. (d) Eine Sprache: rot und „Offen: Wölfe gehen herum“ nur, solange die Seite nicht gesichert ist; reichen die Türme, grau und „… gehen herum · Türme reichen“. (e) Die Karte nennt „Mauer schließen“ mit Preis und legt die Mauer vom offenen Ende zum nächsten Hindernis (`closeLeak`). (f) „Ring zeigen“ beginnt an der Seite, die heute angegriffen wird. Tests „finding 2“ (3 Tests), Szenen `anchors`, `place`, `tooClose` |
| 3 | „Unbesetzt · Mauer 56 %“ ohne Kaserne. „1 Trupp frei“, obwohl alle an Mauern stehen. Bricht die Mauer, bleibt nichts zu tun. | Das Schild kannte keine Dörfer ohne Trupp. „Frei“ hieß „versetzbar“. Trupps hatten nur Mauern als Ziel. | **behoben.** Ohne Trupp im Dorf zeigt das Schild nur „Mauer 56 %“. „Frei“ heißt: ohne Posten; sonst „Alle Trupps stehen an Mauern · Tippe auf eine andere Mauer“. Ein Tipp auf die Burg schickt alle freien Trupps davor (`defendKeep`); stehen Gegner an der Burg, sagt die Leiste „Gegner an der Burg · Tippe auf die Burg“. Test „finding 3“, Smoke „squads at the keep“, Szenen `card-12-night`, `card-12-keep`. **Ehrlich:** Gegen den Endgegner selbst richten Soldaten wenig aus (3 Schaden je Treffer nach Rüstung); gegen alles andere an der Burg helfen sie |
| 4 | Woher Kronpunkte kommen, stand nirgends. „Ein Kronpunkt blieb liegen“, obwohl nichts kaufbar war. Nach dem Kauf sprang die Karte auf „Zu wenig Kronpunkte“. | – | **behoben.** Im Kronrat steht oben: „Jede Nacht bringt 1 Kronpunkt, ein Endgegner 3.“ Übrige Punkte zählen nur, wenn ein Beschluss erreichbar war. Nach einem Beschluss zeigt die Karte den nächsten bezahlbaren, sonst den eben gefassten. Test „finding 4“ |
| 5 | Langbogen oder Ballista: geraten. „−20 % Schaden“ an Mauern unklar. „Zu nah am nächsten Turm“ ohne sichtbare Zone. „Nacht überspringen“: aufgeben? | – | **behoben.** Langbogen: „… erreicht Gegner früher, auch Flieger.“ Ballista: „… stark gegen dichte Gruppen.“ Stufe 3 zeigt „Trifft den Endgegner trotz Rüstung hart.“ Bonus der Kaserne: „Mauer nimmt 20 % weniger Schaden“. Die gesperrte Fläche um den Turm im Weg erscheint als roter Kreis. Der Knopf heißt „Nacht vorspulen“. Test „finding 5“, Szene `tooClose` |
| 6 | „Dein Gold reicht nur für eines“ bei 181 und 77 Gold; Sichern 225, Festung 185. | Der Satz kannte nur „beides“ oder „eines“. | **behoben.** Drei Fälle aus den Zahlen (`affordOf`): beides, eines, „Dein Gold reicht für keines ganz. Sichere, so weit es geht.“ Test „finding 6“ (alle Fälle, dazu jeder Morgen einer ganzen Partie) |
| 7 | Gleicher Turm: Karte „+35 Reichweite“, Fenster „+80 Reichweite durch die Lage“. | Die Karte zeigte den Nachbar-Bonus, das Fenster die Summe aus Hügel und Nachbar. | **behoben.** Eine Quelle (`synergies.js bonusParts`): Fenster und Karte nennen jede Quelle einzeln („Hügel: +45 Reichweite“, „Mauer daneben: +35 Reichweite“). Test „finding 7“ (Summe der Teile = Bonus des Turms) |
| 8 | Hinweis und „Stufe 2 erreicht“ verdeckten das Angriffsschild. | Die Meldung hatte einen festen Platz. | **behoben.** Die Meldung nimmt den ersten freien von drei Plätzen (über der Bauleiste, unter der Kopfleiste, Mitte) und liegt nie auf einem Schild, einem Angriffspfeil oder der Karte des Morgens. Smoke „late morning with a message“ |
| 9 | Tipp auf einen Turm am Mauerende wählte die Mauer; sie hieß dort „Quadermauer“. | Der Tipp zählte nur am Fuß; Mauern gewannen bei gleicher Nähe. | **behoben.** Ein Tipp zählt über die Höhe des Gebäudes, Haus und Turm gehen vor Mauer (`placement.js slotAtPoint`). Die Mauer heißt immer „Mauer“; ihr Material steht als Zeile darunter. Test „finding 9“ |
| 10 | Lebensbalken des Endgegners winzig. | – | **behoben.** Breiter Balken oben mit Namen und „1.769 von 3.600 Leben“, solange er lebt. Smoke „boss on the field“, Szene `card-12-night` |
| 11 | Nach dem Neustart sprang das Tempo von 2× auf 1×. | Das Tempo wurde nicht gemerkt. | **behoben.** Es steht im gemerkten Stand (`meta.pace`). Smoke, Szene `pace` (lädt die Seite neu und prüft „2×“) |

**Beim Nachspielen mit dem Finger selbst gefunden (alle behoben):**

| # | Befund | Status |
|---|---|---|
| E1 | Ein Tipp neben den Morgenbericht schloss ihn und startete mit demselben Tipp die Nacht (der Knopf lag darunter). So verlor ich eine Partie in Nacht 4. | behoben: Fenster schließen beim Loslassen, nicht beim Aufsetzen. Test „a tap beside a window …“ |
| E2 | Eine verblasste Meldung lag unsichtbar über der Karte und schluckte Tipps (auch schon in v0.156, über der Bauleiste). | behoben in `style.css`; der Browser-Check prüft es auf jedem Bildschirm |
| E3 | Ein Hinweis des Tages blieb über der Nacht stehen. | behoben: Nachtbeginn räumt ihn weg |
| E4 | Grüne Punkte hatten zwei Bedeutungen (Nachbar-Bonus und Mauer-Anschluss). | behoben: Anschlüsse sind helle Kästchen; in der Einführung bleiben sie weg |

**Nachgespielt:** Nächte 1–3 mit `scripts/play.mjs` (Sitzung `nk157`, 79 Bilder, keine Konsolenfehler): Einführung mit dem neuen Schritt, erster freier Morgen, „sichern“ (Mauer, dann Turm am Mauerende auf dem Hügel), „Haus bauen“. Nächte 8–12 als Szenen `card-*` mit echten Finger-Tipps auf einem Dorf, das nur der Karte folgt (`play.mjs` kann keinen Stand laden; ich darf `scripts/` nicht ändern). **Weiß ein Fremder jetzt, was er für Nacht 12 braucht?** Ja, an drei Stellen: in der Einführung, an den fünf Punkten und ab Nacht 8 jeden Morgen in Zahlen. Ob er es auch liest, zeigt Gegenprobe 2.

## Jede angezeigte Zahl und ihre Quelle

| Wo | Zahl | Quelle | Test |
|---|---|---|---|
| Kopfleiste | Gold | `Math.floor(state.gold)` (`ui.js update`) | Fuzz (nie negativ, nie NaN) |
| Kopfleiste | „Nacht 3 von 12“ | `state.night`, `lastNight(state)` = `CONFIG.campaigns[..].nights` | „German numbers“, Smoke |
| Kopfleiste | Leben der Burg, Balken | `Math.ceil(state.castle.hp)`, `hp / maxHp`; `maxHp` = `castleMaxHp` | Fuzz, `five-stages.test.js` |
| Tempo-Knopf | „2×“ | `fast` in `main.js`, gemerkt in `meta.pace` | Smoke, Szene `pace` |
| Kopfleiste | fünf Punkte der Burg | `state.castle.stage`, `CONFIG.castle.stages.length` | Smoke (Kopfleiste), „finding 1“ |
| Karte des Morgens | „Mauer + 1 Turm · 59 Gold“, „2 Türme ausbauen + 3 Kasernen · 324 Gold“ | `morningChoice` → `sideDefence` (Plan Schritt für Schritt, Preise aus `upgradeOptions`, `buildings`), Mauer aus `secureWallLine` oder `closeLeak` | „morning report and end screen …“, „finding 1“, „finding 2“ |
| Karte des Morgens | „Haus bauen · +7 Gold jeden Morgen · 18 Gold“ | `CONFIG.buildings.house`, `houseStep`, `growStep` | „finding 1: ausbauen offers houses first …“ |
| Karte des Morgens | „Nachtkönig in 4 Nächten · Rüstung 10 … mit 2 … mit 13 … noch 3 Stufen, 390 Gold“ | `bossPlan`: `CONFIG.enemies[boss].armor`, Schaden des Bogenturms Stufe 1 und 3, Summe der fehlenden `castle.stages[].cost` | „finding 1: from four mornings before the boss …“ |
| Nacht | Balken des Endgegners „1.769 von 3.600 Leben“ | `enemy.hp`, `enemy.maxHp` | Smoke „boss on the field“ |
| Gebäude-Fenster | „Hügel: +45 Reichweite“, „Mauer daneben: +35 Reichweite“ | `bonusParts` (Boden: `siteBonus`, Nachbar: `CONFIG.synergies.bonuses`) | „finding 7“ |
| Kronrat | „Jede Nacht bringt 1 Kronpunkt, ein Endgegner 3.“ | `CONFIG.council.pointsPerNight`, `pointsPerBoss` | „finding 4“ |
| Bau-Knopf, ✓ | Preis | `buildCostOf(state, type)` = `CONFIG.buildings[..].cost`; abgebucht wird derselbe Wert | „price shown = gold taken“, Smoke |
| ✓ an einer Mauer | Preis | `planWallPath(..).cost` oder `planWallLine(..).cost` (nach Länge) | „price shown = gold taken“, `wall-draw.test.js`, Smoke |
| Bau-Knopf Kaserne | „5 von 5“ | `CONFIG.troops.maxSquads` | `five-stages.test.js` |
| Frage des Morgens | „6 Wölfe und 2 Plünderer“ | `state.wave.attacks[..].counts` (der Plan der Nacht, `sim/waves.js planNight`) | `five-stages.test.js` |
| Frage des Morgens | Schutz-Balken | `sideDefence(state, attack).protection` (`sim/weak-point.js`) | `five-stages.test.js` |
| Frage des Morgens | „Mauer + 1 Turm · 44 Gold“ | `morningChoice`: Preis der vorgeschlagenen Mauer + Türme × Turmpreis | „morning report and end screen“ |
| Frage des Morgens | Preis der nächsten Stufe | `nextStage(state).cost` | „price shown = gold taken“ |
| Rotes Schild | Zahl je Gegnerart | `attack.counts` | `sign-edge.test.js` |
| Fenster Burg | „+8 Gold am Morgen“, „+78 Leben“, Preis | `nextStage`: Unterschied der Stufen aus `CONFIG.castle.stages` | „price shown = gold taken“ (Preis, Leben, Gold je Stufe), `five-stages.test.js` |
| Fenster Burg (fertig) | Schaden je Pfeil, Reichweite | `castleArrowDamage`, `castleRange` | `five-stages.test.js` |
| Fenster Gebäude | „Gold am Morgen“, „Schaden“, „Reichweite“, „Soldaten“, „Leben“ | `buildingDef(type, level, path)`, `maxHpOf` | „price shown = gold taken“ (die Karte ist der Wert nach dem Kauf) |
| Ausbau-Karte | „Schaden 12 → 16“, Preis | `buildingDef` vorher und nachher; `upgradeOptions(..).cost` (mit Gilde und Waffenkammer) | dieselbe, Smoke |
| Fenster Gebäude | „Versetzen · 7 Gold“ | `ceil(Preis × CONFIG.placement.moveFactor)` | dieselbe |
| Fenster Ruine | „Wieder aufbauen · 12 Gold“ | `rebuildCostOf` | dieselbe |
| Frage „Abreißen?“ | „Du bekommst 9 Gold zurück.“ | `floor(Preis × refundFactor)`; die Sim zahlt denselben Wert | dieselbe |
| Bauvorschau | „+3 Gold am Morgen“, „+35 Reichweite“, „Hügel: +45 Reichweite“ | `CONFIG.synergies.bonuses`, `siteBonus` | `rules.test.js`, `hill-*.test.js` |
| Ring-Wahl | Preis, „7 von 9 Gebäuden drinnen“ | `ringChoices(state)` | `fortress.test.js` |
| Kronrat | freie Punkte, Kosten | `state.council.points`, `CONFIG.council.nodes[..].cost` | `rules.test.js` |
| Kronrat | „26 → 38 Gold“ | `councilForecast`: dieselben Funktionen, mit denen die Sim rechnet | „the council: before → after“, Smoke |
| Nacht | „Noch 12 Gegner“ | `enemies.length + wave.queue.length − wave.next` | – (Zähler) |
| Nacht | „2 Trupps frei“ | `freeSquads(state).length` | `five-stages.test.js` |
| Nacht, Mauer | „8 Soldaten“, „Mauer 54 %“ | `wallSections(state)`, `hp / maxHp` | `five-stages.test.js` |
| Gegner-Karte | „Oger · 100 von 155 Leben“ | `e.hp`, `e.maxHp` | `enemy-info.test.js` |
| Bericht am Morgen | „+40 Gold“ | `state.report.income` = `morningIncomeSources` (Burg, Häuser, Kronrat) | „morning report and end screen“, Smoke |
| Bericht am Morgen | „100 %“ Leben der Burg | `castleHp / castleMaxHp` vor der Reparatur | dieselbe |
| Bericht am Morgen | zerstörte Gebäude, besiegte Gegner, verlorene Soldaten | `stats` am Ende − `stats` am Anfang der Nacht | dieselbe, `night-report.test.js` |
| Endbild | Besiegt, gebaut, verloren, Gold | `state.stats` | „morning report and end screen“ (Summe der Berichte = Endbild) |
| Endbild | „80 Gold blieben übrig. Das sind 3 Bogentürme.“ | `defeatCause`: `floor(gold)`, `floor(gold / Turmpreis)` | `rules.test.js` |
| Endbild | Sterne | `victoryResult`: Burg über 50 %, kein Gebäude verloren | `rules.test.js` |
| Titel, Menü | Version | `GAME.version` | Smoke, „flight mode“ |
| Einführung, Anleitung, Nachschlagen | zwölf Nächte, 7 Gold je Haus, 26 Gold der Burg, jede dritte Nacht, Preise, Leben, 65 % | `texts.js` aus `CONFIG` | „the texts say the numbers of the game“, „So spielst du“ |

Format: `num()` und `pct()` in `texts.js` (1.250 · 3,5 · −15 · 35 %), Test „German numbers“. Kein Wert kann NaN, undefined oder −0 zeigen (Fuzz, Test).

## Backlog

| Punkt | Status |
|---|---|
| NK-196 a Bildzeit Nacht 12 | gemessen (siehe unten), **am Gerät offen** (B17) |
| NK-196 b Langbogen und Ballista unterscheiden | **erledigt** (B11, Szene `closeTowers`) |
| NK-196 c Siedlerhöfe außerhalb des Rings | **gestrichen** (C10) |
| NK-195 b Seite ignorieren fällt spät | **nach dem Test** (B18) |
| NK-195 c Kronrat auf 12 Nächte prüfen | **erledigt** (A8) |
| NK-195 d ungenutzte Bilder löschen | **erledigt** (C2) |
| Prüfpunkt 1 „Freigabe am iPad“ | **am Gerät offen** |
| Prüfpunkt 2 „Niederlage: Rat und Neustart“ | **erledigt** (B10) |
| Prüfpunkt 3 „Bauvorschau: Nachbarschaftsboni“ | **erledigt** (B8) |
| FEEDBACK „Liebe zum Detail bei Mauern und Burg“ | **erledigt** im Bild (B11, B12); Urteil von Mauritz **am Gerät offen** |
| NK-006 Heiliger Hain, NK-009 Politur v1.0 | nach dem Test |
| Ideen (Obstbäume, Sammelpunkt, Kamera nach Eroberung) | nach dem Test |

## Checkliste

### 1. Verstehen und Einführung
- [x] In 10 Sekunden klar, was das Ziel ist und was zuerst zu tun ist. Beleg: Szene `title` (ein Hauptknopf), `intro1` („Das ist deine Burg: Halte sie zwölf Nächte lang.“, Ring an der Burg), `intro2` (Finger auf „Bogenturm“).
- [x] Tutorial und Anleitung erfüllen die Regeln. Beleg: `guide.test.js` (Reihenfolge Ziel → Handlung → Wirkung → Kaufen → Gefahr → Verlieren; ein Satz, höchstens 12 Wörter; erster Erfolg unter einer Minute: Nacht 1 dauert 11–13 Sekunden; nicht verlierbar; nach 8 Sekunden größer, nach weiteren 8 hilft das Spiel), Smoke, `release.test.js` „So spielst du“.
- [x] Überspringbar, im Menü neu startbar. Beleg: Knopf an der Karte; Titel und Pause „Einführung“ (fragt nach). Smoke.
- [x] Jede neue Mechanik wird beim ersten Auftreten erklärt. Beleg: `main.js TIPS` (Frage des Morgens, Kronrat, Ausbau der Burg, besondere Nacht, zwei Seiten, Endgegner, neue Straße, Ruine, Trupp, Ausbau), Smoke („the first free morning explains nothing“), Szene `firstMorning`.
- [x] Klappt bei falschem Tippen, Pause, App-Neustart. Beleg: Smoke (falsche Knöpfe ändern nichts; Tipp neben die Marke; Mauer neben der Straße), `guide.test.js` „closing the app at any step“.

### 2. Zahlen stimmen
- [x] Liste jeder Zahl mit Quelle: oben.
- [x] Ein Test je Zahlenart: Spalte „Test“.
- [x] Vorschau = Ergebnis: „price shown = gold taken“ (jede Ausbau-Karte ist der Wert nach dem Kauf), „the council: before → after“, Smoke (Turm und Beschluss im Browser).
- [x] Preis = abgebuchter Betrag, Erstattung = angezeigter Betrag: dieselben, Smoke (Turm, Mauer, Stufe der Burg, Ausbau).
- [x] Endbild stimmt mit der Partie: „morning report and end screen“.
- [x] Einheit, deutsches Format, nie NaN: „German numbers“, Fuzz, Smoke („12.345“).

### 3. Anzeige und Übersicht
- [x] In allen Größen nichts abgeschnitten oder überlappt: Smoke in vier Größen: 25 Prüfstellen je Durchgang, dazu jeder Schritt der Einführung; alles zweimal (normal und mit fremder Schrift).
- [x] Längster Text und größte Zahl passen: Smoke (Gold 9.999, Nacht 12 mit Endgegner und zwei Seiten, Endbild mit 12.345), Härteprüfung.
- [x] Schrift ab 13 px, Sätze 15 px, Zahlen der Kopfleiste 18 px: Test „type“, Smoke. Schilder auf der Karte: 17 px am Bildschirm, bei jedem Zoom.
- [x] Kontrast ab 4,5 : 1: Test „contrast“.
- [x] Farbenblind spielbar: Jeder Gegner hat ein eigenes Bild; die rote Seite trägt Pfeile und ein Schild mit Wort und Zahl; der Schutz ist ein Balken mit Länge und dem Wort „Schutz reicht“; Stufen sind Sterne. Kein Zustand hängt nur an der Farbe.
- [x] Höchstens 6 Dinge in der Kopfleiste (Gold, Nacht, Leben, Frage oder Einführung, Pause/Tempo, Menü), eine Meldung zur Zeit: Smoke; `ui.js showToast` (eine Meldung, die neue ersetzt die alte).
- [x] Jeder Bildschirm hat eine Hauptaktion (gelber oder dunkler Knopf): Szenen.
- [x] Sichere Ränder und Dreh-Hinweis im Code: Test „safe areas“, Szenen `notch`, `portrait`. **Am Gerät offen.**

### 4. Bedienung
- [x] Tap-Ziele ab 44 px, 8 px Abstand: Smoke je Bildschirm. Antwort in 100 ms: Der Zustand ändert sich im Tipp. **Am Gerät offen:** gefühlte Verzögerung.
- [x] Zwei Finger, Doppeltippen, Ziehen über den Rand, Abbruch: Smoke („stray fingers changed the game“), B15; `input.test.js`.
- [x] Jeder Kauf zeigt vorher Preis und Wirkung; gesperrte Knöpfe und Fehlversuche nennen den Grund („Kaserne: erst ab Palisadenburg.“, „Es fehlen 7 Gold.“, rote Mauer mit drei Wörtern); Abreißen, Neustart, neue Karte und Einführung fragen nach. Smoke, Fuzz.
- [x] Menü mit Weiter, Neu starten, Einführung, So spielst du, Version (dazu Karte wählen). Smoke.
- [x] Kein Zoom der Seite, keine Textauswahl, kein Scrollen der Seite: Test „safe areas, upright hint, no zoom“. **Am Gerät offen:** Doppeltipp-Zoom.

### 5. Stabilität und Spielstand
- [x] Keine Fehler in der Konsole: Smoke (vier Größen, zwei Durchgänge), Szene `soak` (30 Minuten, siehe Messungen), Selbstversuch (`play.mjs errors` leer).
- [x] Fuzz-Test: 3 × 2.000 zufällige Aktionen auf drei Karten, mit Nächten dazwischen. `release.test.js` „fuzz“.
- [x] Schließen an jeder Stelle: Jede Handlung speichert; in der Nacht alle 15 Sekunden und beim Verlassen. Ein Stand mitten in der Nacht spielt genau so weiter (`release.test.js` „closing the app in the middle of a night“); die Einführung findet ihren Schritt wieder (`guide.test.js`).
- [x] Defekter Spielstand: „broken save“, Szene `broken`.
- [x] Spielstand von v0.155 liegt bei und lädt: `tests/fixtures/save-v0.155.json` (Weidenfurt, Morgen von Nacht 7, 20 Gebäude) und `save-v0.155-lost.json`. Test „a save of v0.155 loads“.
- [x] Hintergrund: Pause, danach kein Zeitsprung: Smoke, Test „coming back from the background“. Ton gibt es nicht. **Am Gerät offen:** Anruf und Sperre.

### 6. Partie und Balance
- [x] Ganze Partie bis Sieg und bis Niederlage: Bots in `five-stages.test.js` und `maps.test.js` (ganze Partien auf allen 10 Karten); im Browser durch die echte Schleife und die echten Knöpfe in Szene `soak`; Endbilder in den Szenen `won`, `lost`. Von Hand gespielt: Einführung und Nacht 1–3.
- [x] Nichtstun verliert, gutes Spiel kann gewinnen: `maps.test.js`, `five-stages.test.js` (guter Bot 18–25 von 30, nur Verteidigung fällt gegen den Endgegner, wer die Seite ignoriert, gewinnt nie).
- [ ] Keine Wahl ist immer die beste oder nutzlos: beim Ausbau gemessen und erfüllt (unten). **Offen im Kronrat:** B20.
- [x] Niederlage nennt Grund und Rat, Neustart mit einem Tipp: Smoke, Szenen `lost`, `lostEarly`, `lostBoss`.

### 7. Leistung
- [x] Schwerste Szene gemessen: siehe Messungen. **Am Gerät offen:** 60 Bilder je Sekunde (B17).
- [x] 30 Minuten ohne wachsenden Speicher: siehe Messungen.
- [x] Start bis bedienbar unter 3 Sekunden: 0,3 Sekunden lokal. **Am Gerät offen.**

### 8. Gestaltung und Sprache
- [x] Ein Look laut `ART.md`, keine Platzhalter: Szenen; Icon und gefallene Burg sind keine Platzhalter mehr; 23 Alt-Bilder gelöscht.
- [x] Gleiche Dinge heißen und aussehen gleich: A7; Türme, Mauern und Tore tragen das Material der Burg; alle Namen aus `texts.js`.
- [x] Texte kurz, in Du-Form: Tests (Einführung höchstens 12 Wörter und ein Satz, Karten höchstens 3 Zeilen).
- [x] Alle Spieltexte an einer Stelle: `src/texts.js`, Test.
- [x] Wichtige Aktionen haben eine Rückmeldung: Bauen (Gebäude steht, Gold sinkt), Stufe der Burg (Kamera zur Burg, Welle im Material, Meldung), Ausbau („Stufe 2 erreicht“, Stern), Beschluss, Trupp geschickt (Weg sichtbar), Treffer (Ring und Blitz am Turm), Fehlversuch (Grund).
- [x] „Bewegung reduzieren“, kein schnelles Blitzen: Test „nothing flashes fast“ (nichts schneller als 3-mal je Sekunde).

### 9. Bereit für die App
- [x] Läuft im Flugmodus: keine fremde Adresse (`npm run guard`, Test „flight mode“), Schriften vom System, Bilder im Ordner.
- [x] Icon 1024 × 1024 ohne Transparenz: Test.
- [x] Keine Hinweise auf Browser, Safari, Homescreen: Test (jeder Text, `index.html`).
- [x] Entwickler-Funktionen unsichtbar: `window.__game` und `window.__smoke` sind nur über die Konsole erreichbar. Kein Knopf, kein Tastenkürzel, kein URL-Parameter (Test).

## Messungen

Gemessen im Headless-Chromium auf dem Bau-Rechner (ohne Grafikkarte). Am iPad sind Bildzeit und Start anders.

- **Bildzeit, Nacht 12, Festung, 1180 × 820** (Szene `perf`, 30 Sekunden nach Beginn des Angriffs, Tempo 1×):
  - Weidenfurt, 20 Gegner: Arbeit je Bild Median 6,5 ms, 95 % unter 7,9 ms; von Bild zu Bild Median 26,4 ms.
  - Graupass, 11 Gegner: Arbeit je Bild Median 6,2 ms, 95 % unter 7,3 ms; von Bild zu Bild Median 25,3 ms.
  - „Arbeit“ = Sim, Oberfläche und alle Zeichenbefehle. „Bild zu Bild“ enthält das Malen auf der CPU. Der CPU-Sampler zeigt: 76 % der Zeit liegen im Malen des Browsers, 15 % im Kopieren von Bildern (davon rund 3 ms je Bild für die Karte als ein großes Bild), 7 % im Code des Spiels.
  - Vorher (v0.155): dieselbe Szene Arbeit 5,6 ms und 5,3 ms im Median. Die Differenz von rund 1 ms ist die neue Oberfläche (Einführung, Hinweise) und liegt in der Streuung der Messung. Die Zahl „22,5 ms“ aus dem Auftrag ist „von Bild zu Bild“.
- **Speicher** (Szene `soak`: Die echte Bildschleife spielt mit dem Bot Partie um Partie über die echten Knöpfe, dreifaches Tempo):

  | Minute | JS-Speicher | DOM-Knoten | Partien beendet |
  |---|---|---|---|
  | 0 | 3,7 MB | 157 | 0 |
  | 5 | 7,8 MB | 180 | 1 |
  | 10 | 7,8 MB | 183 | 3 |
  | 15 | 8,9 MB | 183 | 4 |
  | 20 | 9,0 MB | 188 | 6 |
  | 25 | 8,6 MB | 186 | 8 |
  | 30 | 9,3 MB | 189 | 9 (8 gewonnen) |

  Nach der ersten Partie liegt der Speicher zwischen 7,8 und 9,3 MB und schwankt mit der Karte und der Nacht (späte Nacht = volle Burg = mehr). Kein Sprung, kein Absturz, keine Fehler in der Konsole. Ein leichter Anstieg (rund 1,5 MB und 9 Knoten in 25 Minuten) ist nicht ausgeschlossen; für eine Sitzung von 30 Minuten ist er ohne Folge. Zwei Läufe, gleiche Werte.
- **WebKit in der CI** (Läufe 52005995353, 52025066253 und 52028397228 = Endstand, alle grün): `nightfall-keep` in 1180 × 820, 1366 × 1024, 1133 × 744 und 1180 × 660 grün, in Chromium und WebKit.
- **Guter Bot, 64 Seeds, Normal** (Siege von 64; je Zeile ist eine Wahl geändert):

  | Wahl | Weidenfurt | Graupass |
  |---|---|---|
  | Grundlinie (Markt, Langbogen, Feuer; Kronrat gemischt, Steuern zuerst) | 58 | 44 |
  | Häuser zur Gilde statt zum Markt | 52 | 44 |
  | Türme zur Ballista statt zum Langbogen | 56 | 34 |
  | Magier zu Frost statt Feuer | 58 | 44 (der Bot baut kaum Magiertürme: keine Aussage) |
  | Kronrat: nur Wirtschaft | 54 | 34 |
  | Kronrat: Militär ganz zuerst | 50 | 8 |
  | Kronrat: Waffenkammer, Steuern, dann Militär | 57 | 18 |
  | Kronrat: Magie ganz zuerst | 8 | 0 |
  | Kronrat: Burgsegen, Steuern, dann Magie | 28 | 34 |

  Lesart: Beim Ausbau ist keine Wahl nutzlos und keine überall die beste (Ballista verliert am Graupass, hält an der Furt). Im Kronrat gewinnt der Bot gemischt am meisten; eine Reihe allein ist schwächer, Militär am Graupass und Magie an der Furt deutlich (B20). Die Spalte „Leben der Burg nach dem Sieg“ sagt nichts: Die Burg ist am Morgen wieder heil.
- **Wer nur der Karte des Morgens folgt** (`tests/helpers.js cardBot`: „sichern“, bis die Seite hält, dann „ausbauen“; 16 Seeds):

  | | Siege | Festung steht | im Schnitt in Nacht |
  |---|---|---|---|
  | vor v0.157, Normal, drei Karten (48 Partien) | 0 | 0 | – |
  | Kronland, Leicht (die erste Partie) | 13 von 16 | 13 von 16 | 10,1 |
  | Kronland, Normal | 4 von 16 | 4 von 16 | 11,0 |
  | Graupass, Normal | 9 von 16 | 0 von 16 | – |
  | Weidenfurt, Normal | 4 von 16 | 14 von 16 | 7,5 |
  | zum Vergleich guter Bot, Normal (Kronland · Graupass · Weidenfurt) | 14 · 16 · 15 von 16 | 10 · 0 · 15 | 11,0 · – · 9,5 |

  **v0.158** (die Karte rät: schwache Seite zuerst, ab 65 % Schutz erst wachsen, dann den Rest; „Rat“-Zeichen): Kronland Leicht 14 von 16 (Festung 14) · Kronland Normal 13 (v0.157: 4) · Graupass Normal 10 (9) · Weidenfurt Normal 15 (4). Guter Bot unverändert 14 · 16 · 15.

  **v0.159** (eine Schwelle: sichern, solange eine Seite nicht hält; 16 Seeds): Kronland Leicht 16 von 16 · Kronland Normal 16 (v0.158: 13) · Graupass Normal 16 (10) · Weidenfurt Normal 14 (15). Guter Bot 14 · 16 · 15 (v0.158: 14 · 16 · 15). Die Karte rechnet im Mittel 6 ms, höchstens 27 ms (nur wenn sich das Dorf ändert; v0.157: 0,8 und 10 ms).

  Der gute Bot gewinnt am Graupass ohne Festung (Türme auf Stufe 2, fünf Kasernen): Die Festung ist der Rat des Spiels, kein Muss. Darum sagt das Spiel „Baue … aus“ und nennt die Treffer in Zahlen.
- **Schutzbalken am Morgen des Endgegners** (105 Bot-Partien, vier Karten, vier Bots): ab 0,9 gewonnen 16 von 16; 0,8–0,9: 13 von 13; 0,65–0,8: 11 von 13; darunter 2 von 63. „Hält“ sagt die Karte erst ab 0,9.
- **Balance-Schranken unverändert** (`five-stages.test.js`): guter Bot 18–25 von 30, Burg nach dem Sieg im Schnitt unter 70 %, je Karte mindestens 1 von 3.

## Balance-Änderungen (alt → neu)

| Was | alt | neu | Warum |
|---|---|---|---|
| Handelsrecht, Drill, Manaspeicher (letzter Beschluss jeder Reihe) | 8 Kronpunkte | 5 | A8: 1 + 2 + 3 + 5 = 11 = die Punkte einer Kampagne vor der letzten Nacht. Wer den letzten Beschluss will, setzt alles auf eine Reihe. Ob sich das lohnt, ist offen (B20) |
| Einführung | – | Partie auf „Leicht“ (20 % weniger Gegner); in Nacht 1 und 2 fällt das Leben der Burg nie unter 30 % | Tutorial-Regeln |
| Freischalten von Steinkrone | nach der Einführung oder nach Graupass | nur nach Graupass | eine Regel für alle Karten |
| Zwei Seiten im Schild | „Mauer + 9 Türme“ mit Liste aller Gegner | unverändert in der Sache, kürzerer Text | B13 |

**v0.157 (Gegenprobe 1):** Kein Wert des Spiels ist geändert (Kosten, Schaden, Leben, Gegner). Geändert ist nur, was die Karte des Morgens rät und wie sie rechnet:

| Was | alt | neu | Warum |
|---|---|---|---|
| „Sichern“: der Plan | Mauer, dann neue Bogentürme (höchstens 9) | je Schritt, was je Gold am meisten schützt: Turm ausbauen, neuer Turm, Kaserne | Befund 1: neun Holztürme gegen Rüstung halfen nicht |
| „Ausbauen“ | immer die nächste Stufe der Burg | erst Häuser (bis 2 + Nacht, höchstens 9), dann die Stufe; ein Haus nur, solange es sich bis zur letzten Nacht lohnt | Check-Befund: ohne Häuser reicht das Gold nie für die Festung |
| Schutz gegen den Endgegner | wie gegen jeden Gegner (zu niedrig: 9 von 9 Türmen fehlten immer) | eigene Rechnung: sein Weg und die Zeit, bis die Burg fällt, × 1,7 (`threat.bossStay`, an Bot-Nächten geeicht) | der Balken sagte am letzten Morgen nie „hält“ |
| Gegner, die um die Mauer gehen | zählten als aufgehalten | zählen als nicht aufgehalten | Befund 2 |

Keine Schranke wurde gelockert.

**v0.158 (Gegenprobe 2):**

| Was | alt | neu | Warum |
|---|---|---|---|
| Straße des Endgegners | am Morgen der letzten Nacht ausgelost | die Straße der ersten Nacht; die Nacht davor nimmt die Hauptmacht eine andere (wo es drei Straßen gibt) | Befund 3: seine Seite muss früh genug bekannt sein, um sie zu bezahlen |
| Rüstung in der Karte | ab 4 Morgen vorher | ab 9 Morgen vorher (Nacht 3) | Befund 8 |
| Reihenfolge des Rats | Sichern bis 90 %, dann Wachsen | Sichern bis 65 %, dann Wachsen (Häuser, Stufe), dann Sichern bis 90 %, dann die Seite des Endgegners | Check: wer dem Rat folgt, gewinnt jetzt auch auf Normal |
| Test „Endlos“ | Seed 3 | Seed 1 | Die Straßen der Endgegner-Nächte sind andere. Von den Seeds 1–8 überstehen vorher wie nachher drei die Nacht 12. Die Schranke selbst (fällt vor Nacht 60, sieht einen Endgegner) ist unverändert |

Keine Schranke wurde gelockert. Kosten, Schaden, Leben und Gegnerzahlen sind unverändert.

**v0.159 (Gegenprobe 3):**

| Was | alt | neu | Warum |
|---|---|---|---|
| Reihenfolge des Rats | Sichern bis 65 %, dann Wachsen, dann Sichern bis 90 % | Sichern, solange eine Seite unter 90 % steht und der Schritt bezahlbar ist; dann Wachsen | Befund 1: eine Schwelle für Rat, Balken und Startknopf (`threat.fair` gelöscht) |
| Rüstung in der Karte | ab 9 Morgen vorher (Nacht 3) | ab 8 Morgen vorher (Nacht 4) | Befund 8: nicht alles am ersten freien Morgen |
| Schätzung „Schutz“ | jeder Soldat gleich | Stufe und Weg der Kaserne, Drill | Befund 4 |
| Bonus „Mauer daneben“ | Abstand zur Mitte der Mauer | Abstand zur Linie der Mauer | Befund 10: Türme am Ende langer Mauern bekommen +35 Reichweite |

Keine Schranke wurde gelockert. Kosten, Schaden, Leben und Gegnerzahlen sind unverändert.

## Fragen an Mauritz (über den CEO)

1. **Wörter:** Die Burg in der Mitte heißt jetzt überall „Burg“, Stufe 4 „Steinburg“ (vorher „Bergfried“ mit der Stufe „Burg“). So lassen?
2. **Weg sind** Export und Import des Spielstands und die Wahl der Schwierigkeit im Hauptmenü (sie steht jetzt in „Karte wählen“). Fehlt davon etwas für den Test?
3. **Tore von der Seite** stehen am Tag offen und zeigen ihre Flügel. Soll jedes Tor lieber von vorn gezeigt werden (klarer, aber nicht in der Richtung der Straße)?

## Am Gerät offen (Sammlung)

Safari am echten iPad (WebKit unter Linux prüft die CI; die Schriften des iPads sind andere) · 60 Bilder je Sekunde in Nacht 12 · Startzeit · sichere Ränder · Anruf, Sperre und App-Wechsel · Doppeltipp-Zoom · Gefühl beim Mauer-Ziehen und beim Schieben der Karte · Urteil von Mauritz zu Mauern und Burg im späten Spiel.

## Fehlende Bilder

Keine neuen bestellt. Aus Canvas gezeichnet sind: die fünf Bilder der Anleitung (aus Spielbildern zusammengesetzt), der Finger der Einführung, die Ballista und der Langbogen auf dem Turm, die Torflügel, das App-Icon (aus `keep-stage-4.png`). Schön wären später: eigene Bilder für Langbogen- und Ballista-Turm je Material (heute Canvas auf dem Turmbild) und ein Tor von der Seite je Stufe.
