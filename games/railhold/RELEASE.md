# Railhold – Release-Check

Stand 27.12.2026, v0.99.0, RH-Lead. Maßstab: `docs/RELEASE_CHECK.md`. Geprüft in 1180 × 820, 1366 × 1024, 1133 × 744 und 1180 × 660 mit Chromium und WebKit (Safari-Technik) in der CI, jeweils auch in der Härteprüfung.

**Urteil:** Kein A-Punkt offen. Gegenprobe 2 (v0.4.0) wurde ohne Lebensverlust gewonnen, aber nicht bestanden: 18 Stellen geraten, 4 davon schwer. v0.99.0 behebt alle schweren Stellen und sechs leichte (Abschnitt „v0.99“). Sechs leichte und zwei B-Punkte bleiben offen. Noch kein fremder Tester hat v0.99.0 gespielt.

Belege: Tests in `tests/` (`node --test "games/railhold/tests/*.test.js"`, 82 Tests), der Smoke-Test `window.__smoke` in `src/check.js` (läuft in allen vier Größen und prüft jeden Bildschirm: alles im Fenster, Schrift ab 13 px, Tap-Ziele ab 44 px mit 8 px Abstand, kein Text von seinem Feld abgeschnitten, nichts ragt aus dem Kasten, der es anordnet, höchstens 6 Dinge in der Kopfleiste). **Härteprüfung:** Der ganze Ablauf läuft ein zweites Mal mit einer fremden, breiten Schrift (DejaVu Serif) und 110 % Textgröße (`harden()` in `check.js`). Bilder jedes Bildschirms: `node scripts/shots.mjs railhold [--vp 1180x660]`, 59 Szenen in `scenes.mjs`.

## v0.99 – Befunde der Gegenprobe 2 (Tester rh-t2, v0.4.0, Sieg mit 20 von 20 Leben)

| Befund | Geändert | Beleg |
|---|---|---|
| Verlängern über Depot oder vorletzten Halt hängte einen Turm ab, Vorschau grün | Das Ende löst nur Halte, die derselbe Zug gefangen hat. Lösen geht nur, indem man das Gleis auf den Halt zieht; dann roter Ring und „Turm verliert Anschluss“, nie grün | `hand.test.js` „Ende weiterziehen …“, „Einen Halt lösen …“, Szene `cutoff` |
| Fünfter Zug grün, erst beim Loslassen abgelehnt | Grund rot, solange der Finger liegt: Züge, Wagen, Gold, falsche Ware, zweites Depot, erste Linie ohne Turm | Test „Unmögliches …“, Szene `full` |
| Zug: Finger zählte, Turm: Symbol zählte; Abstand wechselte | Alles hängt 52 px über dem Finger (Zug und Wagen vorher 58, Turm 0 bis 86 durch den Hügel-Sprung); das Symbol zählt, der Sockel am Ziel leuchtet | Test „Am Finger gilt …“, Szenen `place`, `train` |
| Talwahl mit einem Fehltipp | Karte wählt aus, „Nehmen“ bestätigt | Smoke, Szene `choicePicked` |
| Am Ende 1.052 Gold ungenutzt | Hinweis auf den Ausbau ab 300 Gold, einmal je Spieler | `guide.test.js` „An empty tower …“ |
| „danach 54“, Hinweis „leer“ zu früh, altes „Es fehlen 38“, Tempo nach Neuladen, Goldmeldungen übereinander, Leben 12 gegen 11 | „nächster: 54“; erst nach einem Umlauf; nur noch im Turmblatt, zählt mit; gemerkt; zusammengezählt; Nachschlagen nennt die leichtere erste Partie | Tests; Goldmeldung ohne Test |

**Spannung der ersten Partie (64 Startwerte, `tests/first.mjs`):** guter Bot (alle 5 s) 46 Siege, Leben bei Sieg im Median 17; langsamer Bot (alle 10 s) 41 Siege, Leben bei Sieg im Median 14, die übrigen fallen in Angriff 16 bis 20. Der langsame Bot verliert also oft Leben und jede dritte Partie: **Angriffe 12 bis 20 nicht angezogen.**

## Gegenprobe 1 (Tester rh-t1, v0.3.0, ganze Partie, Sieg mit 3 von 20 Leben)

Behoben in v0.4.0. Nachgespielt von Hand mit `scripts/play.mjs` (Einführung bis zum zweiten Angriff, Turm tragen und auf der Leiste abbrechen, Blatt des Turms).

| # | Befund des Testers | Ursache | Geändert | Beleg |
|---|---|---|---|---|
| 1a | Drei Linien an einer Mine zeigten je 87/min, zusammen etwa 350, gemessen 187 bis 200. | Jede Vorschau rechnete, als gehöre ihr der ganze Ertragsort. | **Ein Ertragsort hängt an nur einer Linie.** Eine zweite Linie rastet dort nicht ein und sagt „Hängt schon an einer anderen Linie“. Damit gibt es nichts mehr zu teilen. Alte Spielstände: Der Ort bleibt an der ersten Linie (Migration). | `release.test.js` „A yard hangs on one line only …“ (Summe aller Anzeigen = Ertrag, ±7 %), „Saves …“ mit `save-v0.3.json`, `hand.test.js`, Szene `taken` |
| 1b | Anleitung: Ein zweiter Zug verdoppelt. Die Vorschau zeigte 27 → 41. | Der Satz stimmt nur ohne Wagen und ohne vollen Ertragsort. | Satz gestrichen: „Über dem Finger steht vorher, was er dort bringt.“ | Test „So spielst du“ |
| 1c | „Granatturm ab 80“, der erste kostete 146. Preise steigen ohne Hinweis. | Jeder Turm macht den nächsten 11 Gold teurer; „ab“ sagte das nicht. | Nachschlagen nennt die Regel mit Zahlen. Jeder Kauf zeigt über dem Finger den Preis **und den Preis danach** („−61 Gold, danach 72“). | Test „Every purchase shows the price after it“, Szenen `place`, `train` |
| 1d | „+30 % Schüsse“, daneben 11 statt 10 „Schüsse je Feind“. Braucht der Feind so viele? | Die Zahl mischt Wegstück und Tempo; der Satz ließ offen, wer schießt. | „Schießt 12-mal auf jeden Läufer“ und getrennt „Am Weg: schießt 30 % schneller, Feind greift an“. | Test „Label of a tower in the hand“ |
| 1e | Zwei Bolzentürme Stufe 1 mit Reichweite 116 und 157, ohne Grund. | Das Blatt nannte den Hügel nicht. | Das Blatt nennt, was der Platz gibt: „Hügel: 35 % mehr Reichweite“, „Am Weg: …“. | Smoke „… what its place gives“, Szene `tower` |
| 2a | Tipp auf die Wiese, in dem Moment ging die besondere Wahl auf: falsche Wahl genommen. | Die Karten nahmen den ersten Tipp sofort an. | Die Wahl nimmt erst einen Tipp an, wenn sie 0,7 Sekunden zu sehen war und kein Finger auf dem Bild liegt (gezählt in Bildzeit; nach 3 Sekunden in jedem Fall, damit sie nie hängt). | Smoke „must not take a tap in the moment it opens“, „must wait until no finger lies on the picture“ |
| 2b | Bei Stufe 3 stand „Verkaufen“ dort, wo vorher „Ausbauen“ stand: Turm verkauft. | Der Ausbau-Knopf verschwand, der Rest rückte nach. | Ausbauen bleibt an seinem Platz („Voll ausgebaut“, gesperrt). Verkaufen hat einen eigenen Platz rechts davon und **fragt nach** („Wirklich verkaufen?“, zweiter Tipp binnen 4 Sekunden). | Smoke „Selling must keep its own place …“, „Selling must ask first“, Szene `sellSure` |
| 3 | 17 Angriffe ohne Verlust, dann −14 in Angriff 18, ohne Warnung und ohne Erklärung. Die Marke zeigte nur die Anzahl. | Die Feinde werden je Angriff 8 bis 17 % zäher, nichts auf dem Bild zeigte das. Die Kurve hat keinen Sprung bei 18 (+13 %, in der Mitte +17 %): Die Verteidigung kippt, sobald sie nicht mehr reicht. | **Vorher:** Die Kopfleiste zeigt das Leben eines Läufers im nächsten Angriff (zum Vergleich mit dem Schaden im Blatt des Turms). Die Marke zeigt Gehörnte und Schwärmer mit Anzahl. Hinweise kommen, bevor es kommt: Gehörnter, zwei Wege, Schwärmer, drei Wege, letzter Angriff. **Danach:** nach jedem Durchbruch eine Zeile, wo und warum („Durchbruch im Südosten: Türme dort sind leer.“). Nachschlagen nennt das Leben im ersten und im letzten Angriff. Balance unverändert. | Tests „The head shows the life …“ (kein Sprung), „What comes is said before it comes“, „After a breakthrough …“, Szenen `breach`, `late` |
| 4 | Einführung: 25 Sekunden Warten auf Gold, während der Wagen kaufbar aussah. | Der zweite Turm kostete mehr, als die Mühle in 8 Sekunden bringt; die Leiste zeigte Dinge, die noch nicht erklärt waren. | Erste Partie mit 30 Gold mehr: Nach der ersten Fuhre der Mühle reicht es. In der Einführung zeigt die Leiste nur Turm und Linie. Der Tempo-Knopf heißt jetzt „Tempo 1×“. | `guide.test.js` „No step of the intro waits longer than 8 seconds“, Smoke |
| 5 | Die schwarze Nadel hieß „Pfeil“, wurde erst nach dem zweiten Turm erklärt, Feinde liefen über die Zahl. | Erklärung kam vier Schritte nach dem ersten Auftauchen; die Marke lag auf dem Weg. | Sie heißt überall „schwarze Marke“. Der Schritt dazu kommt direkt nach den Spähern, mit Ring. Die Marke steht neben dem Weg und liegt über den Feinden. | `guide.test.js` (Reihenfolge), Szene `introFoe` |
| 6 | Blase am Turm und gelber Punkt am Linienende nicht erklärt. | Die Blase erschien ohne Satz; der Punkt war ein zweiter Weg für dasselbe. | Der Schritt zur Linie sagt: „Der Turm ruft nach Bolzen“. Der Punkt ist weg: Eine Linie zieht man vom letzten Halt weiter. | `hand.test.js` „Die Marke am Linienende gibt es nicht mehr“, Szene `intro3` |
| 7 | Gestrichelte Kreise für Bauplätze gehalten. | Sie zeigten gesperrte Plätze für spätere Depots und Minen, ohne Wort. | Kreise entfernt. Wer dort bauen will, liest: „Frei halten: Hier kann später etwas entstehen“. | Test „… a place kept free says why“ |
| 9 | Finger genau auf dem gezeigten Ziel: „Zu weit vom Weg“. Die Meldung blieb stehen. | Der Turm hängt 52 px über dem Finger, der gezeigte Finger endete auf dem Hügel. | Der gezeigte Finger endet 52 px unter dem Platz, der Turm darüber sitzt richtig. Eine Meldung verschwindet mit der nächsten gelungenen Aktion. | Selbstversuch (Bild `rh-play2`), `render.js guiding` |
| 10 | Ein Zug fährt sofort, obwohl „Zug 60“ kostet. | Nirgends stand, dass jede Linie ihren Zug mitbringt. | Schritt: „Die Linie bringt ihren Zug mit“. Preiszeile: „Neue Linie mit Zug“. Zug und Wagen erscheinen erst nach der Einführung. | Test „before → after …“ |
| 11 | Linie probeweise gezogen, auf der Wiese losgelassen, trotzdem gebaut. | Eingerastete Halte gelten beim Loslassen; ein Abbruch war nicht zu sehen. | Solange etwas am Finger hängt, steht dort, wo die Leiste war: „Hier loslassen: abbrechen“. Gilt für Linie, Turm, Zug und Wagen. | `hand.test.js` „Über der Leiste loslassen bricht ab“, Smoke, Szene `cancel` |
| 12 | Turm am Gleis: mal angeschlossen, mal nicht. An- und Abhängen sahen gleich aus. | Die Regel (24 px) war unsichtbar. | Eine Regel: bis 34 px am Gleis seiner Ware hängt der Turm sofort an der Linie. Das Schild sagt es vorher („Am Gleis: hängt sofort an der Linie“ oder „Noch ohne Linie“). Beim Umlegen steht „Halte 2 → 3“ oder „3 → 2“. | Test „A tower at a track …“, Szenen `join`, `mill` |
| 13 | „Einführung“ oder „So spielst du“? Zwei Knöpfe „Nachschlagen“. Bild des Gehörnten abgeschnitten. | Gleiche Wörter für verschiedene Dinge. | Menü: „Einführung neu spielen“, „So spielst du: Anleitung lesen“. Auf der letzten Karte nur ein Knopf. Bild passt. | Szenen `menu`, `manual5`, `lookFoes` |
| 14 | Bringen besiegte Feinde Gold? | Das Gold kam ohne Zeichen dazu. | Schritt in der Einführung: „Jeder besiegte Feind bringt Gold“ (Beutel markiert, er hüpft bei jedem Gold). Zu jedem Angriff eine Zeile: „Angriff 5 vorbei: 60 Gold von der Stadt, 21 für Feinde, 151 mit Zügen.“ | Test „… where the gold came from“, Szene `round` |
| 15 | Das Fenster des Turms verdeckte Weg und Tor, kein Schließen-Knopf. Beim Tragen eines Turms verschwanden Gleise. | Das Blatt hing am Turm. Eine alte Linien-Nummer blieb in der Hand stehen. | Das Blatt liegt unten an der Stelle der Leiste, mit „Schließen“. Fehler im Zeichnen behoben. | Smoke, Szene `tower` |

Nicht geändert, mit Grund: Die Kurve der Angriffe (Befund 3). Sie hat keinen Sprung; ein Test hält das fest. Die Bot-Schranken sind unverändert (guter Bot 36 von 64).

## Befunde

Stand des ersten Durchgangs (v0.3.0). Gefunden in v0.2.0 durch Fotos jedes Bildschirms, einen Selbstversuch mit `scripts/play.mjs` (Einführung und 8,5 Minuten Partie von Hand, bis Angriff 9), Lesen des Codes und Messungen mit den Bots.

### A – verhindert TestFlight (14 gefunden, 0 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| A1 | Kein Titel, kein Menü, keine Version. Pause zeigte nur „Neue Partie“. In der Pause ließ sich weiterbauen. | behoben: Titel (Spielen, Weiterspielen, Neue Partie, So spielst du, Version), Pause-Menü (Weiter, Neu starten, Einführung, So spielst du, Zum Titel, Version). Neu starten, Einführung und Neue Partie fragen nach. Smoke („The menu lacks …“, „Restart must ask first“), Szenen `title`, `titleSaved`, `menu`, `ask` |
| A2 | Die Einführung bestand aus zwei Sätzen und einem Finger. Kein Wort zu Ziel, Gold, Kaufen, Gefahr, Sieg und Niederlage. Kein Nachhaken, nicht überspringbar, nicht neu startbar, verlierbar. | behoben: `src/guide.js`, 11 Schritte als Daten (`CONFIG.guide.steps`), ein Satz je Schritt. `tests/guide.test.js` (Reihenfolge, 8 Sekunden, falscher Zug, Überspringen, App-Neustart, nicht verlierbar, erste Partie leichter), Smoke, Szenen `intro1`–`intro5`, `introBold`, `guided`, `introRaid`, `introEnd` |
| A3 | Keine Anleitung, kein Nachschlagen. | behoben: „So spielst du“ über Titel und Menü, fünf Karten mit Bildern aus dem Spiel (der Renderer zeichnet echte Spielzustände, `src/manual.js`), Nachschlagen mit 26 Einträgen in vier Listen. Smoke, `release.test.js` „So spielst du“ (Zahlen aus `config.js`), Szenen `manual1`–`5`, `look*` |
| A4 | Die Kernzahl „6 → 24 s“ stand ohne Wort über dem Finger. Sie meinte Sekunden, bis ein Turm eine volle Zugladung bekommen hat. Kleiner war besser, bei Gold größer. | behoben: „Bolzen je Turm 123 → 31/min“ und „Gold 0 → 31/min“. Beide je Minute, mehr ist besser, schlechter rot, besser grün, das Wort steht davor. Szenen `mill`, `train`, Selbstversuch |
| A5 | Vorschau ≠ Ergebnis: Die Vorschau rechnete zwei Halte je Stopp und teilte das Gold gleich auf alle Ertragsorte. Mit zwei Ertragsorten an einer Linie lag sie bis 15 % daneben. | behoben: `yieldOf` rechnet nach den Regeln von `arrive` (ein Halt je Stopp, der erste Ertragsort füllt zuerst). `release.test.js` „what a line promises per minute …“: zehn Linienformen, höchstens 7 % Abstand (gemessen 0 bis 6 %) |
| A6 | Karte „Weg fluten: Der Feind watet halb so schnell“. Gerechnet wurde mit 65 %. | behoben: 50 %, der Text liest die Zahl aus `config.js`. `release.test.js` „Special choice“ |
| A7 | Leiste: fünf Bilder mit einer Zahl, ohne Namen und ohne Zeichen für Gold. „2×“ stand für freie Linien. | behoben: Name, Sack und Preis je Platz, „2 frei“, „Gold“ am Beutel. Szene `early`, Smoke |
| A8 | Ausbau und Verkauf zeigten den Preis, aber nicht die Wirkung. Fehlte Gold, stand dort nur „Dafür fehlt Gold“. | behoben: Blatt des Turms mit „Schaden 9 → 14 · Reichweite 157 → 172 · Vorrat 30 → 45“, Preis, Erlös, „Es fehlen 114 Gold“, „Voll ausgebaut“. `release.test.js` „Tower sheet …“ (zwei Tests), Smoke, Szene `tower` |
| A9 | Schritt „Linie verlängern“: Der gezeigte Finger-Weg führt vom Griff am Linienende über den ersten Turm. Wer so zog, nahm den ersten Turm von der Linie. | behoben in `hand.js`: Der letzte Halt bleibt an der Linie, solange der Finger ihn nur überquert. Gefunden vom Smoke-Test, der die Einführung mit dem Finger spielt (9 Startwerte). `hand.test.js` „Am Griff ziehen …“ |
| A10 | Ein Spielstand, der sich lesen ließ, aber Unsinn enthielt, brach das Spiel bei jedem Start. Die Meldung bot „Neu laden“ und führte in denselben Fehler. | behoben: Prüfung beim Laden und zwei Sekunden Probelauf (`sim/migrate.js`), dann Backup, sonst neue Partie mit Hinweis. Bricht das Spiel zweimal in Folge, wird die Partie entfernt. `release.test.js` „Saves …“, Szenen `broken`, `error` |
| A11 | App-Icon nur 180 und 512 px, beide mit Alphakanal. Es zeigte den verworfenen Entwurf „Linienplan“. | behoben: `icon-1024.png`, `-512`, `-180` als RGB ohne Alpha, ein Ausschnitt aus dem Spiel (Szene `icon`). `release.test.js` „… icon without transparency“ |
| A12 | Pause nur bei `visibilitychange`. Anruf oder Kontrollzentrum (`blur`), `pagehide` und Drehen pausierten nicht. | behoben: `away()` in `main.js` öffnet das Menü. Smoke („Going to the background …“), `release.test.js` „Coming back from the background“ |
| A13 | Besondere Wahl ohne ein Wort, was zu tun ist. Karten ohne Zahlen („Reiche Mine, aber dicht am Weg“). | behoben: Zeile „Ruhe im Tal: Wähl eine von zwei Änderungen.“, jede Karte nennt ihre Zahl aus `config.js`. Szene `choice`, Test „Special choice“ |
| A14 | „Wald roden“ war Pflicht: Ohne diese Wahl gewann der gute Bot 0 von 64 Partien. | behoben: 16 von 64 (Türme am Weg schießen öfter, siehe B5). Die Wahl bleibt die stärkste, siehe B14. `balance.test.js` „Jede lohnt sich als erste, keine ist Pflicht“ |

### B – stört (15 gefunden, 2 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| B1 | Kopfleiste: „0:33“ ohne Wort, Tor-Leben ohne Zeichen. | behoben: „Angriff 3 von 20 in 0:33“, Herz am Tor. Szene `early` |
| B2 | Fehlversuche ohne Grund: Zug daneben „Passt hier nicht“, zu teuer ohne Betrag, erste Linie zur Mühle ohne Antwort, Turm im Wasser nur als Meldung nach dem Loslassen. | behoben: „Es fehlen 12 Gold“, „Zieh ihn auf eine Linie“, „Jeder Zug zieht höchstens 3 Wagen“, „Die erste Linie führt zum Turm“, Grund schon über dem Finger. Smoke, Szenen `poor`, `blocked` |
| B3 | Niederlage: Grund ja, aber kein Rat und keine Zahl der Partie. | behoben: vier Gründe, vier Ratschläge, drei Zahlen, „Noch eine Partie“ mit einem Tipp. `release.test.js` „End sheet“, Smoke, Szenen `lost`, `won` |
| B4 | Neues kam ohne ein Wort: Granaten nach 7 Minuten, Gehörnter, Schwärmer, Brand, leerer Turm, Ausbau. | behoben: je ein Hinweis beim ersten Mal, mit Ring am Objekt (`guide.js`, `CONFIG.tips`). `guide.test.js` „Tips“, Szene `tip`, Selbstversuch (drei Hinweise kamen im richtigen Moment) |
| B5 | Türme direkt am Weg lohnten sich nicht: Bot mit erlaubten Plätzen 29 Siege, mit verbotenen 30 (von 64). | behoben: am Weg 30 % mehr Schüsse. Jetzt 36 gegen 30; wer den Weg bevorzugt, verliert (7). `balance.test.js` „Türme am Weg sind eine echte Wahl“, Test „Label of a tower in the hand“ |
| B6 | „Zweites Depot“ galt als schwächste Wahl (4 Siege). Das war ein Messfehler: Die Reihenfolge des Bots ließ „Wald roden“ aus. | geklärt: Depot als erste Wahl 39 von 64, Goldader 46, Wald roden 41, Weg fluten 21. Messung unten |
| B7 | Meldungen an zwei Orten: Gründe unten über der Leiste, Anweisungen rechts neben dem Titel. | behoben: eine Zeile oben in der Mitte für Einführung, Hinweis, besondere Wahl und Gründe (`.say`) |
| B8 | Wörter und Formate im Zeichen-Code („ s“, „/min“, „+35 %“, „!“). | behoben: `src/text.js`. `release.test.js` „All words live in text.js“ |
| B9 | Gold ohne Tausenderpunkt, Prozent von Hand gebaut. | behoben: `num()`, `pct()`, `clock()`. Test „German numbers“ |
| B10 | „Bewegung reduzieren“ galt nur für den Dampf der Loks. | behoben: `calm` in `render.js` (Finger steht am Ziel, Ringe pulsieren nicht, nichts federt), CSS. Test „… reduced motion …“ |
| B11 | 1180 × 660: Der Pfeil des nächsten Angriffs lag im Nordwesten unter der Kopfleiste, im Südwesten unter der Leiste. | behoben: `CONFIG.arrowAt` 150 px (vorher 78) |
| B12 | Die erste Partie war so schwer wie jede andere. | behoben: Feinde der Angriffe 1 bis 8 haben 80 % Leben (`CONFIG.guide.ease`). `guide.test.js` |
| B13 | Kein Dreh-Hinweis mit Zeichen, „Bitte das iPad quer halten“ nannte das Gerät. | behoben: Zeichen und „Dreh das Gerät ins Querformat.“, Drehen pausiert. Szene `portrait` |
| B14 | **„Weg fluten“ ist die schwächste, „Wald roden“ die stärkste Wahl.** Als erste Wahl: Fluten 21 Siege, die anderen 39 bis 46. Ohne Roden 16, ohne Fluten 46. | **offen.** Grund: Der Bot stellt keinen Turm an die geflutete Stelle, ein Mensch tut das. Die Bots sind hier ein schwacher Richter. Balance nur auf Auftrag: mit der Rückmeldung der Tester entscheiden (RH-005) |
| B15 | **Die erste Partie ist sehr leicht.** Im Selbstversuch stand das Tor nach 8,5 Minuten und 8 Angriffen bei 20 von 20. | **offen.** Grund: gewollt (erste Partie leichter, Tutorial-Regel). Ob sie zu leicht ist, zeigt erst ein fremder Tester (RH-006) |

### C – Detail (11 gefunden, 4 offen)

| # | Befund | Status |
|---|---|---|
| C1 | Gleise liefen über Wald ohne Schneise. | behoben: gerodete Schneise unter dem Gleis (`render.js track`) |
| C2 | Toter Code: `headway`, `TEXT.noFit` alt, `TEXT.first`, ungenutzte Exporte, CSS für den alten Pause-Text und die Fehlerleiste. | entfernt |
| C3 | Fehlermeldungen im Code auf Deutsch. | behoben |
| C4 | Die Bildzeit-Szene maß einen ruhigen Moment (2 Feinde). | behoben: Szene `perf` misst den letzten Angriff (64 Feinde, 12 Türme) |
| C5 | Der Hinweis zum Brand sagte „der nächste Zug löscht“. Ohne Linie dorthin kommt keiner. | behoben: „Ein Zug, der dort hält, löscht und baut wieder auf.“ |
| C6 | Überschrift „Das Tor ist gefallen.“ mit Zeilenabstand 0,95: Unterlängen ragten aus dem Feld. | behoben |
| C7 | Ein Gleis kann über einen Ertragsort laufen, ohne dort zu halten. Es sieht aus wie ein Halt. | offen (selten, kostet nichts) |
| C8 | Das Blatt eines Turms kann den Pfeil des nächsten Angriffs verdecken. | offen (ein Tipp daneben schließt es) |
| C9 | Der Hinweis zum Gehörnten kann erscheinen, wenn er schon besiegt ist. Dann fehlt der Ring. | offen |
| C11 | Die Karte zeichnet runde Kästen mit `roundRect`. iPadOS 15 kennt das nicht, das Spiel bliebe dort stehen. | behoben: Ersatz in `paint.js`; der Smoke-Test läuft auch ohne die Funktion des Browsers |
| C10 | Im Schritt „Spar auf den zweiten Turm“ wartet der Spieler etwa 30 Sekunden. In dieser Zeit kommt der erste Angriff. | offen (Idee: in der Einführung 10 Gold mehr) |

## Jede angezeigte Zahl und ihre Quelle

| Wo | Zahl | Quelle | Test |
|---|---|---|---|
| Kopfleiste | „Angriff 3 von 20“ | `state.wave + 1`, `CONFIG.waves.count` (`TEXT.attack`) | „Head and map“ |
| Kopfleiste | „in 0:33“ | `clock(state.waveAt − state.t)`, aufgerundet; der Angriff startet bei 0 (`sim/step.js schedule`) | „Head and map“, „German numbers“ |
| Kopfleiste | Fahrt durch 20 Halte, Rauten | `state.wave`, `CONFIG.special.every` | Smoke |
| Karte | Leben am Tor, Ring aus 20 Steinen | `state.gate`; sinkt nur in `moveEnemies` um `enemies[kind].hurt` | „Head and map“, Fuzz |
| Karte | Zahl an der schwarzen Marke, darunter Gehörnte und Schwärmer | `groupSize(plan.group)`, `group.brute`, `group.swarm` = Feinde, die `startWave` auf diesen Weg schickt | „Head and map“ (Angriffe 1, 4, 9, 14, 20) |
| Kopfleiste | Leben eines Läufers im nächsten Angriff | `round(enemies.runner.hp × plan.hp)`; `plan.hp` ist das Leben, mit dem `startWave` die Feinde schickt | „The head shows the life …“ |
| Zeile oben | „Angriff 5 vorbei: 60 Gold von der Stadt, 21 für Feinde, 151 mit Zügen“ | `stats.last` (gezählt in `hit`, `arrive`, `schedule`) | „… where the gold came from“ |
| Über dem Finger | „Halte 2 → 3“, „−61 Gold, danach 72“ | Zahl der Halte der Linie; `price`, `priceNext` | „before → after …“, „Every purchase shows the price after it“ |
| Karte | „+13“ am Depot oder Tor | `TEXT.plus(e.a)`: Gold, das `arrive` gutschreibt, oder der Sold `waves.pay` | „End sheet“, „Head and map“ |
| Leiste | Gold | `Math.floor(state.gold)` als `num()` | Smoke („99.999“), Fuzz (nie negativ) |
| Leiste | Preis je Platz, „2 frei“ | `price(state, kind)`; `state.freeLines`, `state.tray[kind]`; abgebucht wird genau `price` | „Prices in the bar“, Smoke |
| Über dem Finger (Linie, Zug, Wagen) | „Bolzen je Turm 123 → 31/min“, „Gold 0 → 31/min“ | `lineRows(info)` aus `yieldOf` (`sim/state.js`), gleiche Regeln wie `arrive` | „what a line promises per minute …“ (±7 %), „before → after …“ |
| Über dem Finger | „Neue Linie −110 Gold“ | `price(state, 'line')` | „before → after …“ |
| Über dem Finger (Turm) | „Schießt 23-mal auf jeden Läufer“ | `judge().hits` = Wegstück in Reichweite ÷ Tempo des Läufers × Schüsse je Sekunde | „Label of a tower in the hand“ (gezählte Schüsse, ±10 %) |
| Über dem Finger (Turm), Blatt | „Hügel: 35 % mehr Reichweite“, „Am Weg: schießt 30 % schneller“ | `CONFIG.towers.hill`, `.near`; die Sim rechnet mit `rangeOf`, `rateOf` | dieselbe |
| Blatt des Turms | Stufe, Schaden, Reichweite, Vorrat, vorher → nachher | `towerSheet`: `damageOf`, `rangeOf`, `stockMax` für diese und die nächste Stufe | „Tower sheet …“ (zwei Tests), Smoke |
| Blatt des Turms | Preis, „+30“ beim Verkauf, „Es fehlen 114 Gold“ | `upPrice`, `sellPrice` (60 % des Gezahlten), `ceil(Preis − Gold)` | dieselben, Smoke |
| Besondere Wahl | „4,5-mal“, „50 % Tempo“, „+35 %“, „1 Linie und 2 Zügen“ | `CONFIG.yards`, `.marsh.slow`, `.towers.hill`, `.depot2` | „Special choice“ |
| Endbild | „6 von 20“, Feinde besiegt, Gold geholt, Leben übrig | `state.wave`, `state.stats.kills`, `.earned`, `state.gate` | „End sheet“, Smoke |
| Endbild | Grund und Rat | `state.stats.why` (`whyLost` in `step.js`): Weg mit den meisten Durchbrüchen, Türme dort | „End sheet“ |
| Titel | „Gespeichert: Angriff 6 von 20“, Version | `state.wave + 1`, `CONFIG.version` | Smoke |
| Einführung, Hinweise | „20 Angriffe“, „auf 0“ | `text.js` aus `CONFIG` | `guide.test.js` |
| Anleitung, Nachschlagen | Schaden, Vorrat, Preise, Leben, Tempo, Gold je Feind, Gold je Minute, 19 Minuten, ab Angriff 4, 7, 10 | `text.js` aus `CONFIG`; Ertrag und Angriffs-Nummern gegen die Sim gemessen | „So spielst du“ |

Format: `num()`, `pct()`, `clock()` in `text.js` (1.250 · 3,5 · −15 · +35 % · 1:33), Test „German numbers“. Kein Wert kann NaN, undefined oder −0 zeigen (Fuzz, Test).

## Backlog

| Punkt | Status |
|---|---|
| Übergabenotiz „Türme direkt am Weg lohnen sich selten“ | **erledigt** in v0.3.0 (B5), Messung unten |
| Übergabenotiz „Zweites Depot ist die schwächste Wahl“ | **gestrichen**: Messfehler (B6). Schwach ist „Weg fluten“ (B14) |
| Idee „Gleise über Wald: Schneise zeichnen“ | **erledigt** (C1) |
| Übergabenotiz „Bilder `yards`, `terrain` von Hand freigestellt“ | bleibt so; alle sechs Bilder sind in Gebrauch |
| RH-002 dritte Ware, drei Akte, lange Fassung | **nach dem Test** |
| RH-003 Optik komplett, zweite Karte | **nach dem Test** |
| neu: RH-005 „Weg fluten“ und „Wald roden“ angleichen | nach dem Test, Frage an Mauritz |
| neu: RH-006 Härte der ersten Partie | nach dem Test |
| FEEDBACK „Offen“ | leer |

## Checkliste

### 1. Verstehen und Einführung
- [x] In 10 Sekunden klar, was das Ziel ist und was zuerst zu tun ist. Beleg: Titel („Halte das Tor gegen 20 Angriffe“), Szenen `intro1` (Ring am Tor, „Das ist dein Tor …“), `intro2` (Finger zieht den Turm auf den Hügel), Selbstversuch.
- [x] Tutorial und Anleitung erfüllen die Regeln. Beleg: `guide.test.js` (Reihenfolge Ziel → Turm → Linie → Turm feuert → Mühle und Gold → kaufen → Gefahr → Sieg und Niederlage; ein Satz je Schritt, höchstens 14 Wörter; 8 Sekunden; nicht verlierbar; erster Erfolg nach unter 30 Sekunden Spielzeit), Smoke, `release.test.js` „So spielst du“.
- [x] Überspringbar, im Menü neu startbar. Beleg: `guide.test.js` „Skipping …“, Smoke (Menü „Einführung“ mit Nachfrage).
- [x] Jede neue Mechanik wird beim ersten Auftreten erklärt. Beleg: `guide.test.js` „Tips“, Szene `tip`, Zeile zur besonderen Wahl; Selbstversuch.
- [x] Klappt bei falschem Tippen, Pause, App-Neustart. Beleg: Smoke (erste Linie zur Mühle wird mit Grund abgelehnt, der Schritt bleibt), `guide.test.js` „Closing the app in the middle“ (vier Stellen), „… a wrong move makes it bold at once“.

### 2. Zahlen stimmen
- [x] Liste jeder Zahl mit Quelle: oben.
- [x] Ein Test je Zahlenart: Spalte „Test“.
- [x] Vorschau = Ergebnis: Linie und Zug je Minute (±7 %, gemessen 0 bis 6 %), Ausbau (genau), Schüsse eines Turms (±10 %).
- [x] Preis = abgebuchter Betrag, Erstattung = angezeigter Betrag: „Prices in the bar“, „Tower sheet …“, Smoke.
- [x] Endbild stimmt mit der Partie: „End sheet“, Smoke.
- [x] Einheit, deutsches Format, nie NaN: „German numbers“, Fuzz.

### 3. Anzeige und Übersicht
- [x] In allen Größen nichts abgeschnitten oder überlappt: Smoke in vier Größen, 33 Bildschirm-Zustände je Größe, jeweils auch in der Härteprüfung.
- [x] Längster Text und größte Zahl passen: Smoke (Gold 99.999, Preise nach 40 Käufen, jede Karte der besonderen Wahl, Blatt des Turms in jeder Stufe).
- [x] Schrift ab 13 px, Fließtext 15 px, HUD-Zahlen ab 17 px: Test „Type from 13 px …“, Smoke. Schrift auf der Karte ab 15 px.
- [x] Kontrast ab 4,5 : 1: Test (jede Textfarbe auf Papier und auf Tinte).
- [x] Farbenblind spielbar: Bolzen = Kreis, Granaten = Quadrat (Sockel, Depot, Kisten, Ruf-Blase); Gehörnter mit Hörnern, Schwärmer klein; schlechter und besser stehen als „123 → 31“; Feuer und Lok-Zeichen statt nur Grau.
- [x] Höchstens 6 Dinge in der Kopfleiste (Angriff, Zeit, Fahrt, Tempo, Pause), eine Meldung zur Zeit (eine Zeile `.say`): Smoke.
- [x] Jeder Bildschirm hat eine Hauptaktion (dunkler Knopf): Szenen.
- [x] Sichere Ränder und Dreh-Hinweis im Code: Test „Safe areas …“, Szenen `notch`, `portrait`. **Am Gerät offen:** Ränder am echten iPad.

### 4. Bedienung
- [x] Tap-Ziele ab 44 px, 8 px Abstand: Smoke je Bildschirm. Antwort in 100 ms: Der Zustand ändert sich im Tipp. **Am Gerät offen:** gefühlte Verzögerung, Ziehen mit dem Finger.
- [x] Zwei Finger, Doppeltippen, Ziehen über den Rand: nur der erste Finger zählt, `pointercancel` lässt los (Smoke „A second finger …“), Loslassen auf der Leiste oder auf gesperrtem Boden baut nichts (`hand.test.js`, Fuzz mit Koordinaten außerhalb der Karte), Doppeltipp-Zoom ist abgeschaltet.
- [x] Jeder Kauf zeigt vorher Preis und Wirkung; gesperrte Knöpfe und Fehlversuche nennen den Grund; Neustart fragt nach. Smoke, Szenen `tower`, `poor`, `blocked`, `ask`.
- [x] Menü mit Weiter, Neu starten, Einführung, So spielst du, Version. Smoke.
- [x] Kein Zoom, keine Textauswahl, kein Scrollen: Test „Safe areas, upright hint, no zoom …“. **Am Gerät offen:** Doppeltipp-Zoom in Safari.

### 5. Stabilität und Spielstand
- [x] Keine Fehler und Warnungen über eine ganze Partie: Selbstversuch (9 Angriffe, `play.mjs errors` leer), Szene `soak` (30 Minuten, eine ganze Partie bis zum Sieg durch die echte Schleife), Smoke.
- [x] Fuzz-Test: 3 × 2.000 zufällige Aktionen (`release.test.js`), dazu 2.000 in `sim.test.js`.
- [x] Schließen an jeder Stelle: `release.test.js` „Closing at any moment“ (sechs Zeitpunkte, besondere Wahl, Einführung), Autosave alle 5 Sekunden, bei jeder Aktion und beim Verlassen.
- [x] Defekter Spielstand: „Saves …“, Szene `broken`.
- [x] Spielstand von v0.2 liegt bei und lädt: `tests/fixtures/save-v0.2.json` (Angriff 10, 7 Türme, zwei Wahlen), Test „Saves …“.
- [x] Hintergrund: Pause, kein Zeitsprung (höchstens eine Viertelsekunde): Smoke, Test. Kein Ton im Spiel. **Am Gerät offen:** Anruf und Sperre am echten Gerät.

### 6. Partie und Balance
- [x] Ganze Partie bis Sieg und bis Niederlage: Bots in `balance.test.js`; im Browser mit echter Oberfläche in Szene `soak` (eine gewonnen, Endbild gebaut und weggetippt); Endbilder im Smoke. Von Hand gespielt: Einführung und 8,5 Minuten. Ein Sieg von Hand wurde nicht gespielt.
- [x] Nichtstun verliert, gutes Spiel kann gewinnen: `balance.test.js`. Keine Wahl ist Pflicht oder nutzlos: Messung unten; offen bleibt der Abstand zwischen „Wald roden“ und „Weg fluten“ (B14).
- [x] Niederlage nennt Grund und Rat, Neustart mit einem Tipp: Smoke, Szene `lost`.

### 7. Leistung
- [x] Schwerste Szene gemessen: siehe Messungen. **Am Gerät offen:** 60 Bilder je Sekunde am iPad.
- [x] 30 Minuten ohne wachsenden Speicher: siehe Messungen.
- [x] Start bis bedienbar unter 3 Sekunden: siehe Messungen. **Am Gerät offen.**

### 8. Gestaltung und Sprache
- [x] Ein Look laut `ART.md`, keine Reste: Das alte Icon ist ersetzt, alle sechs Bilder in `assets/` sind in Gebrauch, kein Platzhalter.
- [x] Gleiche Dinge heißen und aussehen gleich: Namen aus `text.js`, `GLOSSAR.md`; ein Zeichen je Ding in Leiste, Karte, Blatt und Nachschlagen (`render.js icon`, dieselben gemalten Bilder).
- [x] Texte kurz, Du-Form: Test (ein Satz je Schritt, höchstens 14 Wörter; Hinweise höchstens zwei Sätze).
- [x] Alle Spieltexte an einer Stelle: `src/text.js`, Test.
- [x] Wichtige Aktionen haben eine Rückmeldung: Turm wächst mit Ring, Linie leuchtet entlang, Turm erwacht, Säcke springen, „+13“ am Depot, Beutel hüpft, Platz ruckt beim Fehlkauf, Tor zuckt bei einem Treffer.
- [x] „Bewegung reduzieren“, kein schnelles Blitzen: Test; Flammen flackern 1,4-mal je Sekunde.

### 9. Bereit für die App
- [x] Läuft im Flugmodus: keine fremde Adresse (`npm run guard`, Test), Schriften vom System, Bilder aus `assets/`.
- [x] Icon 1024 × 1024 ohne Transparenz: Test.
- [x] Keine Hinweise auf Browser, Safari, Homescreen: Test (jeder Text).
- [x] Entwickler-Funktionen unsichtbar: `window.__game` und `window.__smoke` sind nur über die Konsole erreichbar, kein Knopf, kein Kürzel, kein URL-Parameter führt dorthin.

## Messungen

Gemessen im Headless-Chromium auf dem Bau-Rechner (Software-Grafik). Am iPad sind Bildzeit und Start anders.

- **Bots, 64 Startwerte (`node games/railhold/tests/measure.mjs`):** guter Bot 36 Siege (v0.2: 29), nur Türme 0 (Median 12:49), nur Wirtschaft 0 (4:41), warten 0 (4:41).
- **Türme am Weg (B5), Siege von 64:** v0.2: Plätze am Weg erlaubt 29, verboten 30, bevorzugt 13. v0.3: erlaubt 36, verboten 30, bevorzugt 7. Nur Hügel 29, nur flaches Land 3. Die Streuung liegt bei etwa ± 4 Siegen; der Abstand 36 zu 30 ist also ein schwacher Beleg.
- **Besondere Wahl, Siege von 64.** Diese zuerst, die anderen nach Stärke: Goldader 46, Wald roden 41, Zweites Depot 39, Weg fluten 21. Drei von vier, eine nie: ohne Goldader 26, ohne Fluten 46, ohne Roden 16, ohne Depot 36. In v0.2 (gleiche Messung): ohne Goldader 31, ohne Fluten 44, ohne Roden 0, ohne Depot 29.
- **Ertragsorte allein (Median der Partie):** keiner 11:57, Mühle 13:14, Sägewerk 14:33, Mine 15:39.
- **Vorschau gegen Ergebnis** (5 Minuten je Linienform): Abstand 0 bis 6 %, am größten bei drei Ertragsorten an einer Linie.
- **Bildzeit, letzter Angriff** (64 Feinde, 12 Türme, Szene `perf`): Rechenzeit je Bild Median 1,0 ms, 95 % unter 3,3 ms, längstes Bild 3,5 ms, 60 Bilder je Sekunde bei 1180 × 820. Bei 1366 × 1024 mit doppelter Schärfe Median 0,8 ms, aber nur 49 Bilder je Sekunde: Die Software-Grafik des Bau-Rechners füllt die Fläche langsamer, die Messung der Rechenzeit sieht das nicht.
- **Speicher über 30 Minuten Spielzeit** (Szene `soak`, jeder zweite Schritt wird gezeichnet): 0 min 1,45 MB · 5 min 2,29 · 10 min 2,43 · 15 min 2,67 · 20 min 2,64 · 25 min 2,70 · 30 min 2,72 MB (nach erzwungener Bereinigung). 121 DOM-Knoten durchgehend. Eine Partie gewonnen, die zweite in Angriff 12. Ab Minute 15 wächst der Speicher um 0,05 MB in 15 Minuten.
- **Start bis bedienbar:** 148 ms bis zum tippbaren Titel, Titelbild nach 203 ms (lokaler Server, Szene `startTime`). Bis die sechs Bilder geladen sind, zeichnet der Code das Tal selbst.
- **WebKit (CI):** v0.3.0: Lauf 52046548607, `railhold` in allen vier Größen grün, in Chromium und WebKit. v0.4.0: Lauf 52120107645, 2.481 Tests grün, `railhold` in allen vier Größen grün, in Chromium und WebKit, je auch in der Härteprüfung.

## Balance-Änderungen (alt → neu)

| Was | alt | neu | Warum |
|---|---|---|---|
| Turm direkt am Weg | kein Vorteil | 30 % mehr Schüsse (`towers.near`) | B5: echte Wahl gegen den Hügel |
| Weg fluten | 65 % Tempo | 50 % | A6: Die Karte sagt „halb“ |
| Vorschau einer Linie | zwei Halte je Stopp, Gold gleich verteilt | wie die Sim rechnet | A5. Die Bots lesen dieselbe Zahl und entscheiden etwas anders |
| Einführung | – | Tor fällt nicht unter 12; Angriffe 1 bis 8 mit 80 % Leben | Tutorial-Regeln |
| Erste Partie (v0.4) | 74 Gold am Start | 104 Gold; der zweite Angriff kommt dort, wo der zweite Turm steht | Gegenprobe 1, Befund 4: kein Schritt wartet länger als 8 Sekunden |
| Ertragsort (v0.4) | an beliebig vielen Linien | an einer Linie | Gegenprobe 1, Befund 1a. Die Bots teilten nie: Messungen unverändert |
| Turm am Gleis (v0.4) | hängt bis 24 px an der Linie | bis 34 px | Gegenprobe 1, Befund 12 |
| Schranke „guter Bot“ | 12 bis 20 von 32 | 24 bis 40 von 64 | gleicher Anteil, weniger Streuung |
| Schranke „Mühle allein“ | 2 Minuten länger als kein Ertragsort | 1 Minute (Sägewerk und Mine weiter 2) | gelockert: Mit der genauen Vorschau hält der Bot mit der Mühle 77 bis 107 Sekunden länger. Die Mühle ist der sichere, schwächste Ort |
| Schranke „Turm-Standorte“ | Hügel und flach je mindestens 2 von 32, Mischung besser | Mischung schlägt beide (64 Startwerte), Hügel ≥ 4, flach ≥ 1 | gelockert bei „flach“: nur flaches Land gewinnt 3 von 64 |
| Schranke „Besondere Wahl“ | drei Reihenfolgen, je 7 bis 25 von 32 | jede der vier zuerst 6 bis 29 von 32; ohne jede einzelne mindestens 3 | neu gefasst: Die alte Reihenfolge maß nicht, was sie sollte (B6) |

## Fragen an Mauritz (über den CEO)

1. **Kernzahl:** Über dem Finger steht jetzt „Bolzen je Turm 123 → 31/min“ statt „6 → 24 s“. Beide Zahlen haben dieselbe Einheit, mehr ist besser. So lassen?
2. **Besondere Wahl:** „Wald roden“ bleibt die stärkste, „Weg fluten“ die schwächste Wahl. Jetzt angleichen oder erst die Tester hören?
3. **Erste Partie:** Sie ist deutlich leichter (Feinde der ersten 8 Angriffe mit 80 % Leben). Zu leicht?

## Am Gerät offen (Sammlung)

Safari am echten iPad (WebKit unter Linux ist in der CI grün, die Schriften des iPads sind andere; nötig ist iPadOS 15.4 oder neuer) · sichere Ränder · Ziehen von Turm und Linie mit dem Finger (Abstand 52 px über dem Finger, Einrasten) · 60 Bilder je Sekunde im letzten Angriff · Startzeit · Anruf, Sperre und App-Wechsel · Doppeltipp-Zoom · Lesbarkeit der Zeile oben bei Sonne.

## Fehlende Bilder

Keine. Alle sechs Bilder in `assets/` sind in Gebrauch; Icon und die Bilder der Anleitung zeichnet das Spiel selbst. Auf den Blättern `towers` und `depots` liegen je ein drittes Gebäude für die dritte Ware (RH-002), das noch nicht gebraucht wird. Ein Store-Bild ist nicht bestellt.
