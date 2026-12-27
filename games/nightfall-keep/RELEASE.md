# Nightfall Keep – Release-Check

Stand 27.12.2026, v0.156.0, NK-Lead. Maßstab: `docs/RELEASE_CHECK.md`. Geprüft in 1180 × 820, 1366 × 1024, 1133 × 744 und 1180 × 660 mit Chromium; WebKit (Safari-Technik) läuft nur in der CI: dort sind alle vier Größen grün (siehe „Messungen“).

**Urteil:** Kein A-Punkt offen. Drei B-Punkte offen (mit Grund: B17 am Gerät, B18 und B20 Balance nach dem Test), dazu, was nur am Gerät prüfbar ist. Offen ist die Gegenprobe mit fremden Testern.

**Belege:**
- Tests in `tests/` (`node --test "games/nightfall-keep/tests/*.test.js"`, 316 Tests; neu: `release.test.js`, `guide.test.js`).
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

## Jede angezeigte Zahl und ihre Quelle

| Wo | Zahl | Quelle | Test |
|---|---|---|---|
| Kopfleiste | Gold | `Math.floor(state.gold)` (`ui.js update`) | Fuzz (nie negativ, nie NaN) |
| Kopfleiste | „Nacht 3 von 12“ | `state.night`, `lastNight(state)` = `CONFIG.campaigns[..].nights` | „German numbers“, Smoke |
| Kopfleiste | Leben der Burg, Balken | `Math.ceil(state.castle.hp)`, `hp / maxHp`; `maxHp` = `castleMaxHp` | Fuzz, `five-stages.test.js` |
| Tempo-Knopf | „2×“ | `fast` in `main.js` | Smoke |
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
- **Balance-Schranken unverändert** (`five-stages.test.js`): guter Bot 18–25 von 30, Burg nach dem Sieg im Schnitt unter 70 %, je Karte mindestens 1 von 3.

## Balance-Änderungen (alt → neu)

| Was | alt | neu | Warum |
|---|---|---|---|
| Handelsrecht, Drill, Manaspeicher (letzter Beschluss jeder Reihe) | 8 Kronpunkte | 5 | A8: 1 + 2 + 3 + 5 = 11 = die Punkte einer Kampagne vor der letzten Nacht. Wer den letzten Beschluss will, setzt alles auf eine Reihe. Ob sich das lohnt, ist offen (B20) |
| Einführung | – | Partie auf „Leicht“ (20 % weniger Gegner); in Nacht 1 und 2 fällt das Leben der Burg nie unter 30 % | Tutorial-Regeln |
| Freischalten von Steinkrone | nach der Einführung oder nach Graupass | nur nach Graupass | eine Regel für alle Karten |
| Zwei Seiten im Schild | „Mauer + 9 Türme“ mit Liste aller Gegner | unverändert in der Sache, kürzerer Text | B13 |

Keine Schranke wurde gelockert.

## Fragen an Mauritz (über den CEO)

1. **Wörter:** Die Burg in der Mitte heißt jetzt überall „Burg“, Stufe 4 „Steinburg“ (vorher „Bergfried“ mit der Stufe „Burg“). So lassen?
2. **Weg sind** Export und Import des Spielstands und die Wahl der Schwierigkeit im Hauptmenü (sie steht jetzt in „Karte wählen“). Fehlt davon etwas für den Test?
3. **Tore von der Seite** stehen am Tag offen und zeigen ihre Flügel. Soll jedes Tor lieber von vorn gezeigt werden (klarer, aber nicht in der Richtung der Straße)?

## Am Gerät offen (Sammlung)

Safari am echten iPad (WebKit unter Linux prüft die CI; die Schriften des iPads sind andere) · 60 Bilder je Sekunde in Nacht 12 · Startzeit · sichere Ränder · Anruf, Sperre und App-Wechsel · Doppeltipp-Zoom · Gefühl beim Mauer-Ziehen und beim Schieben der Karte · Urteil von Mauritz zu Mauern und Burg im späten Spiel.

## Fehlende Bilder

Keine neuen bestellt. Aus Canvas gezeichnet sind: die fünf Bilder der Anleitung (aus Spielbildern zusammengesetzt), der Finger der Einführung, die Ballista und der Langbogen auf dem Turm, die Torflügel, das App-Icon (aus `keep-stage-4.png`). Schön wären später: eigene Bilder für Langbogen- und Ballista-Turm je Material (heute Canvas auf dem Turmbild) und ein Tor von der Seite je Stufe.
