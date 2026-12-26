# Ricochet Grid – Release-Check

Stand 26.12.2026, v0.17.1, RG-Lead. Maßstab: `docs/RELEASE_CHECK.md`. Geprüft in 1180 × 820, 1366 × 1024, 1133 × 744, 1180 × 660 und 852 × 393 mit Chromium (lokal und in der CI, Lauf 51990262828: 2.343 Tests grün, alle fünf Größen grün). **WebKit ist nicht geprüft:** In der CI startet der Browser nicht („FAIL webkit: Browser startet nicht“, schon im Lauf davor), lokal gibt es ihn nicht.

**Urteil:** Kein A-Punkt offen. Zwei B-Punkte offen (mit Grund), dazu, was nur am Gerät prüfbar ist. Offen sind die Prüfung in WebKit und die Gegenprobe mit fremden Testern.

Belege: Tests in `tests/` (`node --test "games/ricochet-grid/tests/*.test.js"`, 89 Tests), der Smoke-Test `window.__smoke` in `src/main.js` (läuft in allen fünf Größen und prüft jeden Bildschirm: alles im Fenster, Schrift ab 13 px, Tap-Ziele ab 44 px mit 8 px Abstand, kein Text von seinem Feld abgeschnitten, nichts ragt aus dem Kasten, der es anordnet). **Härteprüfung:** Der ganze Ablauf läuft ein zweites Mal mit einer fremden, breiten Schrift (DejaVu Serif) und 110 % Textgröße (`harden()` in `main.js`; Bilder: Szenen `hardShop`, `hardStar`, `hardLost`, `hardManual`, `hardIntro`). Kein Feld darf an den Maßen einer Schrift hängen: Am iPad sind sie anders als in jedem Test-Browser, Szenen in `scenes.mjs` (`node scripts/shots.mjs ricochet-grid <szene> [--vp 852x393]`).

## Befunde

Gefunden in v0.16.0 durch Fotos jedes Bildschirms, zwei Selbstversuche mit `scripts/play.mjs` (eine Partie bis zur Niederlage in Welle 8, App-Neustart im Shop) und Lesen des Codes.

### A – verhindert TestFlight (10 gefunden, 0 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| A1 | Die Einführung bestand aus drei Sätzen. Kein Finger am Objekt, kein Nachhaken, nicht überspringbar, nicht neu startbar. Kaufen, Uhr und Leben wurden nie erklärt. | behoben: `src/guide.js`, 10 Schritte als Daten. `tests/guide.test.js` (Reihenfolge, 8 Sekunden, Überspringen, Neustart der App), Smoke, Szenen `intro1`–`intro9` |
| A2 | Kein Menü: Pause bot nur „Weiter“ und „Zum Titel“. Kein Neustart, keine Version, Ton nur als Zeichen im Feld. | behoben: Menü in Welle und Shop. Smoke („The menu lacks …“), Szene `pause` |
| A3 | Keine Anleitung, kein Nachschlagen. | behoben: „So spielst du“. Smoke (5 Karten, 4 Listen, jede Einheit, jeder Gegenstand, jeder Gegner), `release.test.js` (Zahlen aus `config.js`), Szenen `manual1`–`5`, `lookup*` |
| A4 | 852 × 393: Der Smoke-Test brach am Titel ab; im Shop Schrift 12 px, Sterne 8 px, Abstand der Plätze 4 px. | behoben: Smoke grün in allen fünf Größen |
| A5 | Ein Spielstand, der sich lesen lässt, aber das Spiel bricht (unbekannter Typ, kaputte Zahl), führte über „Letzten Stand laden“ wieder in denselben Fehler. | behoben: Prüfung beim Laden (`save-format.js`), Backup, sonst neue Partie; bricht das Spiel zweimal vor einer geschafften Welle, wird die Partie entfernt. `release.test.js` „broken save“, Szene `broken` |
| A6 | „Neue Partie“ auf dem Titel löschte die gespeicherte Partie ohne Nachfrage. | behoben: Nachfrage (auch für „Neu starten“ und „Einführung“). Smoke, Szene `ask` |
| A7 | Die Werte-Liste zeigte an den Untergrenzen falsche Zahlen (Leben −5 bei echten 10, Lauftempo −80 % bei echten −60 %). | behoben: `mods.value`, Sim und Liste lesen dieselbe Zahl. `release.test.js` „the six values …“ |
| A8 | Erster Shop der ersten Partie: Im Selbstversuch brachte Welle 1 nur 9 Licht, keine Karte war bezahlbar. Kaufen wurde so nie gelernt. | behoben: Welle 1 der Einführung bringt mindestens 15 Licht (`CONFIG.guide.ease.light`). `guide.test.js`, zweiter Selbstversuch (16 Licht, Orbiter gekauft) |
| A9 | Neulinge spielen den schwächsten Kern: Prisma 8 Siege von 32, die anderen 13 bis 22 (guter Bot). | behoben (RG-020): Messung unten, `meta.test.js` „the cores are level“ |
| A10 | App-Icon nur 180 und 512 px, beide mit Alphakanal. | behoben: `icon-1024.png`, `-512`, `-180` als RGB ohne Alpha (`scenes.mjs` `icon`). `release.test.js` „app icon“ |

### B – stört (18 gefunden, 2 offen)

| # | Befund | Status und Beleg |
|---|---|---|
| B1 | Schriften mit 8, 10 und 12 px (Sterne der Plätze, Labels, Version, ganzer iPhone-Shop). | behoben: `release.test.js` „type“, Smoke je Bildschirm |
| B2 | Kein `safe-area-inset`. | behoben im Code: `#ui` hält die vier Ränder frei (`style.css`), Test „safe areas“, Szenen `notch`, `notchWave` mit simulierter Kerbe. **Am Gerät offen** |
| B3 | Der Hochformat-Hinweis nannte „iPad“ auch am iPhone, die Welle lief darunter weiter. | behoben: neuer Hinweis mit Zeichen, Drehen pausiert. Szene `portrait` |
| B4 | „Bewegung reduzieren“ galt nur für die Oberfläche, nicht für das Feld (Ruck, Pulsieren, Karten-Flug). | behoben: `view.calm` in `render.js`, `ui.tick`. Test „nothing flashes fast“ |
| B5 | Schnelles Blinken: geschützter Kern 6-mal je Sekunde, Stürmer 7,5-mal, verlöschende Spur 7-mal, Boss-Warnung am Rahmen 3-mal. | behoben: höchstens 3-mal je Sekunde (Test), Kern blass mit ablaufendem Ring |
| B6 | Pause nur bei `visibilitychange`. Anruf oder Kontrollzentrum (`blur`), `pagehide` und Drehen pausierten nicht. | behoben: `away()` in `main.js`. Smoke („Going to the background …“), Test „coming back from the background“ |
| B7 | Spieltexte lagen in `config.js`, `ui.js` und `index.html`. | behoben: `src/texts.js`. Test „all words live in texts.js“ |
| B8 | Shop: „Neu 2“, „Welle 5“ als Knopf ohne Verb, Preise ohne Zeichen für Licht. | behoben: „Neue Karten“, „Welle 5 starten“, Licht-Raute vor jedem Betrag. Szene `shop` |
| B9 | Zu teure Karte: Preis durchgestrichen, Kauf-Knopf ohne Grund. | behoben: „Es fehlen 15“. Smoke, Szene `shopPoor` |
| B10 | Eigene Einheit: nur ein Knopf „Verkaufen“, der über den Karten lag. | behoben: Name, Wirkung, Schaden und Verkaufspreis im Fuß. Szene `shopSell` |
| B11 | Niederlage: Der Grund kam aus der ganzen Partie statt aus der letzten Welle; kein Rat zum Kaufen. | behoben: `sim/advice.js`, `release.test.js` „lost run“, Szenen `lost`, `lostEarly` |
| B12 | Kopfleiste: Uhr ohne Einheit, das Ziel „von 20“ fehlte, Ton und Pause lagen 4 px auseinander. | behoben: „Welle 3 von 20“, „12 s“, ein Menü-Zeichen. Szene `wave3` |
| B13 | Kontrast: Nebentext auf gewählter Karte 3,6 : 1; alte Werte mit 60 % Deckkraft. | behoben: `release.test.js` „contrast“ |
| B14 | Neue Gegner kamen ohne ein Wort. | behoben: eine Zeile beim ersten Auftreten, ebenso Zinsen und zweiter Stern. Szene `tip` |
| B15 | Doppeltipp auf „Neu“ kostete zweimal. | behoben: 350 ms Sperre nur für diesen Knopf (`main.js`) |
| B16 | Der Kern ragte am Rand aus dem Bild, der Lebensring war abgeschnitten. | behoben: `CONFIG.core.edge` 36 (vorher 26) |
| B17 | **iPhone: Das Feld ist klein.** Bei 852 × 393 misst es 561 × 393, links und rechts bleiben Balken, der Kern ist 20 px groß. Alles ist bedienbar und lesbar, aber eng. | **offen.** Grund: Das Feld zu füllen ändert, was man sieht (Ausschnitt statt ganzes Feld), also das Spielprinzip. Frage an Mauritz (RG-021) |
| B18 | In Welle 1 trifft der Läufer allein oft erst nach 8–10 Sekunden. Der Satz „Dein Läufer kämpft von selbst“ steht dann vor einem Feld ohne Treffer. | **offen.** Grund: Balance nur auf Auftrag; der erste Erfolg (Welle geschafft, erste Karte) kommt nach etwa 30 Sekunden. Mit der Rückmeldung der Tester entscheiden (RG-022) |

### C – Detail (10 gefunden, 4 offen)

| # | Befund | Status |
|---|---|---|
| C1 | Toter Code: `rng.randInt`, `rng.pick`, `view.hint`, CSS für Ton- und Pause-Knopf, `CONFIG.core.hp` doppelt zu `values.hp.base`. | entfernt |
| C2 | Schadenszahlen im Feld waren am iPhone 12 px groß. | behoben: mindestens 14 px |
| C3 | Der Smoke-Test hing vom Zufall ab (Angebote im Shop). | behoben: fester Würfel im Smoke-Test |
| C4 | Fehlermeldungen im Code auf Deutsch, Kommentare mit Spielnamen. | behoben |
| C5 | Bankhaus-Zinsen: Der Hinweis nannte die Grundregel. | behoben: Zahlen aus `interestPer`, `interestCap` |
| C6 | Ein Ankunfts-Kreuz kann unter der Uhr liegen. | offen (selten, kostet kein Leben) |
| C7 | „Schaden 16“ beim Spurleger gilt je Sekunde, bei den anderen je Treffer. | offen (Idee im Backlog) |
| C8 | Die Start-Einheit zeigt „Verkaufen +0“. Die Zahl stimmt. | offen |
| C9 | iPhone-Titel: Der Kern der Schau-Partie liegt hinter den Knöpfen. | offen |
| C10 | WebKit (CI-Lauf 51991872196, alle fünf Größen): „The card of Läufer ★★ cuts its content“. Die Vorschau war ein Canvas, das selbst im Layout stand; die Maschinen messen das verschieden. Dazu hingen die Sterne der Plätze an der Breite eines Schriftzeichens. | behoben in v0.17.1: Jedes Canvas füllt einen einfachen Block, Sterne sind gezeichnete Formen, feste Höhen mit Text sind Mindesthöhen. Beleg: Härteprüfung in allen fünf Größen |

## Jede angezeigte Zahl und ihre Quelle

| Wo | Zahl | Quelle | Test |
|---|---|---|---|
| Kopfleiste | Leben | `Math.ceil(state.core.hp)`; Balken `hp / maxHp` (`ui.js frame`); geändert nur in `sim/core.js hitCore` | „the six values …“, `core.test.js` |
| Kopfleiste | „Welle 3 von 20“ | `state.wave`, `CONFIG.waves` | Smoke |
| Kopfleiste | Uhr in Sekunden | `secondsLeft(state)` (`sim/waves.js`) | „HUD and end sheet“ |
| Kopfleiste, Shop | Licht | `state.light` | Fuzz (nie negativ), „shop: selling pays …“ |
| Banner | Nummer der Welle, Name des Bosses | `state.wave`, `bossOf` | `feel.test.js` |
| Shop oben | „Welle 4 geschafft“, „+27“, „+3 Zinsen“ | `state.wave − 1`, `state.last.collected`, `state.last.interest` | „shop: … interest is what the header says“ |
| Karte | Preis | `offer.price` (`sim/shop.js priceOf`); abgebucht wird genau `offer.price` | „card: before → after … price paid = price shown“, Smoke |
| Karte Einheit | „Schaden 13“, „25 → 48“ | `powerOf(state, type, tier)` = Grundwert × Sterne × Schaden-Wert | „card: the damage it names is the damage one hit does“, „card: before → after“ |
| Karte Anker | „Bremse 35 %“ | `CONFIG.units.anchor.slow[tier − 1]`; die Sim bremst mit `1 − slow` | dieselben, `units.test.js` |
| Karte Gegenstand | „+30 % Schaden“, „−15 Leben“ | `CONFIG.items[id].fx` (`ui.js itemFx`) | `shop.test.js` „items: what the list shows before …“ |
| Kauf-Knopf | „Es fehlen 15“ | `offer.price − state.light` | Smoke |
| Werte-Liste | sechs Werte, vorher → nachher | `values(state[, item])` → `value(m, key)` mit Untergrenze | „the six values are the numbers the sim uses“ |
| Plätze | Sterne | `unit.tier` (Vorschau `tier + 1`) | `units.test.js` |
| Eigene Einheit | Schaden, „Verkaufen +8“ | `powerOf`, `sellValue(unit)` = halber gezahlter Preis | „shop: selling pays the shown amount“ |
| „Neue Karten 2“ | Preis | `rerollCost(state)` | dieselbe |
| „Welle 5 starten“ | Nummer | `state.wave` | Smoke |
| Endbild | Welle, Besiegt, Licht | `state.wave`, `state.stats.kills`, `state.stats.collected` | „HUD and end sheet“ |
| Endbild | „Stürmer: −38 Leben“, „nur 2 Einheiten“, „41 Licht übrig“ | `advise(state)`: `state.last.by`, `state.units.length`, `state.light − last.collected` | „lost run“ |
| Feld | Zahl eines schweren Treffers | `Math.round(dmg)` aus `sim/enemies.js hurt` | `feel.test.js` |
| Titel, Menü | Version | `CONFIG.version` | Smoke |
| Titel | Vorteil und Nachteil der Kerne, Regeln der Gefahr | `texts.js` aus `CONFIG.cores`, `CONFIG.danger` | `meta.test.js`, „shop: … Bankhaus“ |
| Einführung, Anleitung, Nachschlagen | 20 Wellen, 20 bis 60 Sekunden, Welle 10 und 20, 9 Sekunden, 0,7 Sekunden, je 10 Licht 1 Zins bis 5, Spur 3,2 Sekunden | `texts.js` aus `CONFIG` | „So spielst du“ |

Format: `num()` und `pct()` in `texts.js` (1.250 · 3,5 · −15 · +15 %), Test „German numbers“. Kein Wert kann NaN, undefined oder −0 zeigen (Fuzz, Test).

## Backlog

| Punkt | Status |
|---|---|
| RG-020 Kerne angleichen | **erledigt** in v0.17.0, Messung unten |
| RG-018 Laufgefühl am iPad (Tempo 300, Stick-Weg 44 px, Totzone 5 px), Bildrate in Welle 18 | **am Gerät offen**. Im Headless-Browser: Bildzeit siehe Messungen |
| RG-017 Klang am iPad abhören | **am Gerät offen** |
| RG-019 Härte nach der ersten Rückmeldung | **nach dem Test** |
| FEEDBACK „Laufgefühl und Härte am iPad prüfen“ | wie RG-018 und RG-019 |
| Idee „Mehr Gegenstände, Einheiten-Kombinationen“ | nach dem Test |
| neu: RG-021 Feldgröße am iPhone | Frage an Mauritz |
| neu: RG-022 erster Treffer in Welle 1 | nach dem Test |

## Checkliste

### 1. Verstehen und Einführung
- [x] In 10 Sekunden klar, was das Ziel ist und was zuerst zu tun ist. Beleg: Szenen `intro1` („Du bist der Kern: Überlebe 20 Wellen“, Ring am Kern), `intro2` (Finger zieht, Pfeil am Kern), Selbstversuch.
- [x] Tutorial und Anleitung erfüllen die Regeln. Beleg: `guide.test.js` (Reihenfolge Ziel → Handlung → Wirkung → Kaufen → Gefahr → Verlieren; ein Satz je Schritt; 8 Sekunden; nicht verlierbar), Smoke, `release.test.js` „So spielst du“.
- [x] Überspringbar, im Menü neu startbar. Beleg: Smoke („Skipping must end the guide for good“), Menü „Einführung“ mit Nachfrage.
- [x] Jede neue Mechanik wird beim ersten Auftreten erklärt. Beleg: Szene `tip`; `main.js talk()`; Zinsen und Stern im Shop.
- [x] Klappt bei falschem Tippen, Pause, App-Neustart. Beleg: Smoke (Welle startet nicht vor dem ersten Kauf; zu teure Karte führt zurück), `guide.test.js` „closing the app“.

### 2. Zahlen stimmen
- [x] Liste jeder Zahl mit Quelle: oben.
- [x] Ein Test je Zahlenart: Spalte „Test“.
- [x] Vorschau = Ergebnis: „card: before → after …“ für jede Einheit und jeden Stern; `shop.test.js` für jeden Gegenstand.
- [x] Preis = abgebuchter Betrag, Erstattung = angezeigter Betrag: „shop: selling pays …“, Smoke.
- [x] Endbild stimmt mit der Partie: „HUD and end sheet“, „lost run“.
- [x] Einheit, deutsches Format, nie NaN: „German numbers“, Fuzz.

### 3. Anzeige und Übersicht
- [x] In allen Größen nichts abgeschnitten oder überlappt: Smoke in fünf Größen, 30 Bildschirm-Zustände je Größe.
- [x] Längster Text und größte Zahl passen: Smoke (jede Karte neu und mit ★★★★, Preis 188, Licht 9.999, breite Werte).
- [x] Schrift ab 13 px, Fließtext 15 px, HUD-Zahlen ab 17 px: Test „type“, Smoke.
- [x] Kontrast ab 4,5 : 1: Test „contrast“ (jede Textfarbe auf Glas und auf gewählter Karte).
- [x] Farbenblind spielbar: jede Einheit und jeder Gegner hat eine eigene Form (`units.test.js` „colour and silhouette“); besser/schlechter trägt + und −.
- [x] Höchstens 6 Dinge in der Kopfleiste (Leben, Welle mit Uhr, Licht, Menü), eine Meldung zur Zeit (`talk()`).
- [x] Jeder Bildschirm hat eine Hauptaktion (heller Knopf): Szenen.
- [x] Sichere Ränder und Dreh-Hinweis im Code: Test „safe areas“, Szenen `notch`, `portrait`. **Am Gerät offen:** Kerbe und Home-Balken am echten iPhone.

### 4. Bedienung
- [x] Tap-Ziele ab 44 px, 8 px Abstand: Smoke je Bildschirm. Antwort in 100 ms: Zustand ändert sich im Tipp (`act`). **Am Gerät offen:** gefühlte Verzögerung.
- [x] Zwei Finger, Doppeltipp, Ziehen über den Rand: Smoke (zweiter Finger), `core.test.js` (Stick), `pointercancel` und `lostpointercapture` lassen los; Doppeltipp auf „Neue Karten“ zählt einmal.
- [x] Jeder Kauf zeigt vorher Preis und Wirkung; gesperrte Knöpfe nennen den Grund („Es fehlen 15“, „Alle Plätze voll: Verkaufe eine Einheit“, gesperrte Gefahr-Stufe, gesperrter Kern); Neustart fragt nach. Smoke.
- [x] Menü mit Weiter, Neu starten, Einführung, So spielst du, Version, Ton. Smoke.
- [x] Kein Zoom, keine Textauswahl, kein Scrollen: Test „safe areas, upright hint, no zoom …“. **Am Gerät offen:** Doppeltipp-Zoom in Safari.

### 5. Stabilität und Spielstand
- [x] Keine Fehler und Warnungen über eine ganze Partie: Selbstversuch (9 Wellen, `play.mjs errors` leer), Szene `soak` (30 Minuten, keine Fehler).
- [x] Fuzz-Test: 3 × 2.000 zufällige Aktionen. `release.test.js` „fuzz“.
- [x] Schließen an jeder Stelle: Der Stand hält immer den Shop vor der Welle; jeder Kauf wird gesichert. Selbstversuch (Neustart im Shop), `meta.test.js` „a save comes back …“. In der Welle geschlossen: Die Welle beginnt neu (siehe Fragen).
- [x] Defekter Spielstand: „broken save“, Szene `broken`.
- [x] Spielstand von v0.16 liegt bei und lädt: `tests/fixtures/save-v0.16.json`, Test „a save of v0.16 loads“.
- [x] Hintergrund: Pause, Ton aus, kein Zeitsprung: Smoke, Test „coming back from the background“. **Am Gerät offen:** Anruf und Sperre am echten Gerät.

### 6. Partie und Balance
- [x] Ganze Partie bis Niederlage: Selbstversuch (Welle 8). Bis Sieg: Bots in `balance.test.js` (ganze Partien); im Browser mit echter Oberfläche in Szene `soak`; Endbild Szene `won`. Ein Sieg von Hand wurde nicht gespielt.
- [x] Nichtstun verliert, gutes Spiel kann gewinnen: `balance.test.js`. Keine Wahl ist immer die beste oder nutzlos: Messung unten (Kerne, Einheiten, Gegenstände).
- [x] Niederlage nennt Grund und Rat, Neustart mit einem Tipp: Smoke, Szene `lost`.

### 7. Leistung
- [x] Schwerste Szene gemessen: siehe Messungen. **Am Gerät offen:** 60 Bilder je Sekunde am iPad.
- [x] 30 Minuten ohne wachsenden Speicher: siehe Messungen.
- [x] Start bis bedienbar unter 3 Sekunden: siehe Messungen. **Am Gerät offen.**

### 8. Gestaltung und Sprache
- [x] Ein Look laut `ART.md`, keine Platzhalter: Szenen; keine Bild-Dateien außer den drei Icons.
- [x] Gleiche Dinge heißen und aussehen gleich: ein Zeichen je Einheit im Feld, auf der Karte, im Platz, im Nachschlagen (`render.js iconUrl`); alle Namen aus `texts.js`.
- [x] Texte kurz, Du-Form: Tests (Karten höchstens 4 Wörter, Einführung höchstens 11 Wörter und ein Satz).
- [x] Alle Spieltexte an einer Stelle: `src/texts.js`, Test.
- [x] Wichtige Aktionen haben eine Rückmeldung: Kauf (Karte fliegt, Ton), Stern, Fehlkauf (Geldbeutel ruckt), volle Plätze, Licht (Zähler springt), Treffer, Wellenstart.
- [x] „Bewegung reduzieren“, kein schnelles Blitzen: Test.

### 9. Bereit für die App
- [x] Läuft im Flugmodus: keine fremde Adresse (`npm run guard`, Test), Schriften vom System.
- [x] Icon 1024 × 1024 ohne Transparenz: Test.
- [x] Keine Hinweise auf Browser, Safari, Homescreen: Test (jeder Text).
- [x] Entwickler-Funktionen unsichtbar: `window.__game` und `window.__smoke` sind nur über die Konsole erreichbar, kein Knopf, kein Tastenkürzel, kein URL-Parameter führt dorthin.

## Messungen

Gemessen im Headless-Chromium auf dem Bau-Rechner (2 Kerne, Software-Grafik). Am iPad sind Bildzeit und Start anders.

- **Kerne (RG-020), guter Bot, Siege von 64 Seeds:** vorher (v0.16, 32 Seeds): Prisma 8, Magnet 17, Pendel 19, Bankhaus 22, Spiegel 22, Glutkern 13. Jetzt (64 Seeds): Prisma 19, Magnet 13, Pendel 17, Bankhaus 16, Spiegel 13, Glutkern 19. Die Streuung liegt bei etwa ± 4 Siegen.
- **Einheiten als Liebling** (Bot kauft sie zuerst, 32 Seeds, Werte von v0.16): Läufer 13, Orbiter 8, Schütze 8, Pendler 12, Spurleger 13, Pulsar 12, Weber 8, Anker 15. Keine ist nutzlos, keine die einzige Wahl.
- **Gegenstände als Liebling** (24 Seeds, Werte von v0.16): 2 bis 9 Siege, ohne Liebling 6. Wucht, Linse und Federn helfen, Panzer und Sohlen zuerst gekauft schaden. Keiner ist ein Selbstläufer.
- **Balance-Schranken unverändert:** Stehen bleiben fällt bis Welle 4, Ausweichen ohne Kauf bis Welle 9, guter Bot 8–14 von 32 (Prisma). Die Schranke je Kern ist neu gefasst: vorher 8 Seeds, höchstens 6 Siege, Median ab Welle 9; jetzt 16 Seeds, 1–11 Siege, Median ab Welle 9.
- **Bildzeit, Welle 18:** Median 1,3 ms, 95 % der Bilder unter 2,9 ms (1180 × 820, 43 Gegner, 6 Einheiten); bei 1366 × 1024 mit doppelter Schärfe Median 3,5 ms, 95 % unter 5,5 ms. Budget für 60 Bilder je Sekunde: 16,7 ms. Szene `perf`.
- **Speicher über 30 Minuten Spielzeit** (Bots spielen Partie um Partie durch die echte Schleife, jeder Frame wird gezeichnet): 0 min 1,47 MB · 5 min 2,50 · 10 min 2,51 · 15 min 2,58 · 20 min 2,60 · 25 min 2,63 · 30 min 2,64 MB (nach erzwungener Bereinigung). 146 bis 153 DOM-Knoten. Zwei Partien beendet, eine davon gewonnen, die dritte in Welle 16. Nach dem Aufwärmen wächst der Speicher um 0,14 MB in 25 Minuten (Zeichen-Bilder, die einmal erzeugt werden). Szene `soak`.
- **Start bis bedienbar:** 165 ms vom ersten Byte bis zum tippbaren Titel (lokaler Server, Szene `start`). Es wird nichts nachgeladen: keine Bilder, keine Schriften.

## Balance-Änderungen (alt → neu)

| Was | alt | neu | Warum |
|---|---|---|---|
| Prisma | kein Vorteil | +15 Leben | RG-020: Kern der Neulinge |
| Magnet | +100 % Sammelradius, −15 % Schaden | +50 %, −20 % | RG-020 |
| Pendel | alle anderen −15 % Schaden | −35 % | RG-020 |
| Bankhaus | nur 4 Plätze | 4 Plätze, −25 % Schaden | RG-020 |
| Spiegel | kein Orbiter, kein Pulsar | dazu: alle anderen −30 % Schaden | RG-020 |
| Glutkern | 60 Leben | 70 Leben | RG-020 |
| Kern am Rand | 26 px vom Rahmen | 36 px | B16: Lebensring im Bild |
| Einführung | – | Welle 1 nicht verlierbar, Licht verlischt nicht, mindestens 15 Licht; Treffer −30 % bis Welle 5 | Tutorial-Regeln |

## Fragen an Mauritz (über den CEO)

1. **iPhone:** Das Feld bleibt 1200 × 840 und sitzt mit Balken in der Mitte (Kern 20 px). Soll es am iPhone das Glas füllen und dem Kern folgen? Das ändert, wie viel man sieht.
2. **App schließen mitten in der Welle:** Die Welle beginnt danach neu, mit dem Shop davor. Das schützt vor Verlust, erlaubt aber einen zweiten Versuch. So lassen?

## Am Gerät offen (Sammlung)

Alles in Safari/WebKit (bis die CI WebKit startet) · Sichere Ränder am iPhone mit Kerbe · Laufgefühl (RG-018) · Klang (RG-017) · 60 Bilder je Sekunde in Welle 18 · Startzeit · Anruf, Sperre und App-Wechsel · Doppeltipp-Zoom · Haptik (in Safari ohne Wirkung, in der App über `haptics.js`).

## Fehlende Bilder

Keine. Alle Grafik ist Canvas. Ein Store-Bild ist nicht bestellt.
