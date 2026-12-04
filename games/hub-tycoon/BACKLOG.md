# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Richtung steht in `VISION.md` → „Richtung 2.0“. Sie ist verbindlich.

## Übergabenotiz (2026-12-04)

- **v0.45.0:** Kauf und Leasing ab Start; Vergleich mit Kosten heute, pro Woche, Routenertrag und Empfehlung. Spielstandformat unverändert.
- **Bot:** Kauf 24 Flugzeuge/17 Routen und Leasing 10/7 nach 30 Minuten; beide überleben, passiv verliert. Vergleich bei 1180×820 geprüft. Spiel-Smoke beide Größen grün; Gesamt-Smoke rot wegen fehlendem `/favicon.ico` der Startseite. Nächstes Paket: Stationen und Hubs stärken.


- **v0.44.0:** Neue freie Fluggesellschaften starten günstiger; ab der vierten Route steigen die Slotkosten mit dem Netz. Bot (Seed 1): 17 Routen, 24 Flugzeuge nach 30 Minuten; passiv und überdehnt verlieren durch Ruf.
- **Offen:** Kameraführung bei geöffnetem Routenfenster am Gerät prüfen; Kauf und Leasing als nächster Auftrag. Hub-Tycoon-Smoke grün; Gesamtlauf rot wegen fehlendem `/favicon.ico` der Startseite (außerhalb des Spielordners).


- **v0.43.0:** Wartende Ziele als maximal sechs Symbole, Terminalfüllung als Ring; keine Änderung an Nachfrage oder Spielständen.
- **Als Nächstes:** Wirtschaftskurve von Hub Tycoon 2.1 mit Bots über Woche 1–30 glätten.
- **Offen:** Sichtprüfung und Smoke; Playwright ist in der Cloud nicht vorhanden.

## Übergabenotiz (2026-12-03, nach dem Überarbeitungs-Push)

- **Stand v0.42.0.** Eine Uhr (8 s je Tag, Woche ≈ 1 Minute). Berlin–Paris fliegt 6,4 s. Start mit 100 Tsd. € und einem Turboprop. Meilensteine schalten Werkzeuge frei. Spielstandversion 25.
- **Messung.** `tests/bots.js` spielt aktiv, passiv, untätig und überdehnt in echten Sekunden. `tests/first-minutes.test.js` prüft das Zielbild. Ändere Balance nur mit diesen Bots.
- **Falle 1: drei Arten von Spielständen.** `createNewGame('free')` = neues Spiel mit Leiter (`progress.gated`). Kapitel = feste Werkzeuge. `createState(seed)` = Sandbox ohne Leiter und mit 2 Mio € (nur Tests und alte Stände).
- **Falle 2: alte Schalter.** `quietStart`, `rhythm` und `chapterRules` leben weiter, weil alte Stände sie brauchen. Neue Regeln hängen nur an `progress` und `rhythm`. Siehe HT-109.
- **Falle 3: Fixkosten laufen täglich** (`chargeFixedCosts`). Tests, die eine Woche von Hand abrechnen, nutzen `weekSettlement` aus `tests/funded.js`.
- **Falle 4: Reisenden-Vorrat.** `cityShare` verteilt die Nachfrage einer Stadt auf alle ihre Routen. Die Prognose für eine noch nicht gebaute Route rechnet mit dem alten Netz.
- **Falle 5: Kapitel.** Die Sternziele sind mit dem aktiven Bot gemessen, nicht von Hand gespielt. Kapitel 2 bis 4 brauchen einen Spieltest (HT-108).
- **Offen aus dem Push.** Finanz-, Bilanz- und Preisfenster sind noch die alten, dichten Fenster. Das Mittelspiel (Minute 10 bis 30) ist nur grob gebremst. Die Karte folgt neuen Städten nur mit einem Sprung.

## Jetzt

Reihenfolge: Spaß der ersten 15 Minuten → Mittelspiel → Inhalte → Politur.

### HT-101 Gegenprobe am iPad und Feinschliff der ersten 10 Minuten (M)
**Nutzen:** Die ersten 10 Minuten fühlen sich auf dem echten Gerät so an, wie die Bots es messen.
- Mauritz spielt 10 Minuten „Neues Spiel“. Jeder Punkt aus seinem Feedback steht als Auftrag in `FEEDBACK.md`.
- Ein Playwright-Lauf spielt 10 Minuten bei 1× mit Tippen und Ziehen (nicht mit `dispatch`) und endet ohne Fehler.
- Zwischen zwei sinnvollen Entscheidungen liegen in Minute 1 bis 10 höchstens 45 Sekunden (Messung im Lauf).
- Das zweite Flugzeug kommt nach 1,5 bis 3 Minuten. Falls Mauritz es zu früh findet: Startgeld senken, nicht das Tempo.

### HT-102 Warteschlange als Figuren-Reihe wie in Mini Metro (M)
**Nutzen:** Ich sehe auf einen Blick, wo es brennt, ohne ein Panel zu öffnen.
- Jede Stadt zeigt eine Reihe aus Ziel-Symbolen (1 Symbol = 10 Passagiere) statt des Kastens mit Balken.
- Ein Ring um die Stadt füllt sich, wenn das Terminal voll ist. Er ist das einzige rote Element auf der Karte.
- Beim Einsteigen wandern Symbole sichtbar zum Flugzeug, beim Aussteigen fliegt eine Münze zur Kasse.
- 60 FPS mit 18 Städten und 40 Flugzeugen (Messung im Entwickler-Overlay).

### HT-103 Flugzeug per Ziehen einsetzen und verschieben (M)
**Nutzen:** Ich reagiere mit einer Geste auf eine volle Stadt, statt drei Fenster zu öffnen.
- Ziehe ein Flugzeug aus der Flottenleiste auf eine Route: Es startet dort.
- Ziehe ein Flugzeug auf der Karte auf eine andere Route: Es wechselt nach der Landung.
- Die Zielroute zeigt beim Ziehen „+ Sitze je Woche“ und das neue Urteil (zu wenig, passt, leer).
- Der alte Weg über das Routen-Panel bleibt.

### HT-104 Mittelspiel kalibrieren: Minute 10 bis 30 (L)
**Nutzen:** Nach dem Start bleibt das Geld knapp genug für echte Entscheidungen und üppig genug für tolle Käufe.
- Der aktive Bot hat nach 20 Minuten 12 bis 20 Flugzeuge und nach 30 Minuten 18 bis 30 (heute: 28 nach 30 Minuten).
- Ein Narrowbody lohnt sich auf einer vollen Route messbar mehr als zwei Turboprops (Test).
- Gates begrenzen spürbar: Ein Flughafen mit 3 Routen und 6 Flugzeugen braucht den Gate-Ausbau (Test).
- Neuer Bot „Überdehnt im Mittelspiel“ (10 Routen, 6 Flugzeuge) verliert innerhalb von 10 Minuten Ruf oder Geld.

### HT-105 Wünsche der Passagiere: kleine Aufträge mit Frist (M)
**Nutzen:** Alle 1 bis 2 Minuten gibt es einen Grund, das Netz umzubauen – und einen Lacher.
- Etwa alle 90 Sekunden erscheint ein Wunsch an einer Stadt („40 Fußballfans wollen von Berlin nach London“).
- Ein Wunsch hat eine Frist als Ring und eine Belohnung in Euro. Erfüllt = Münzen und ein Satz Lob. Verpasst = kein Schaden.
- Höchstens 2 Wünsche zur gleichen Zeit. Texte als Daten in `config.js` (mindestens 20).
- Der aktive Bot erfüllt mindestens 60 % der Wünsche (Test).

### HT-106 Kopfleiste und Meldungen nach §4a (S)
**Nutzen:** Der Bildschirm bleibt ruhig. Ich sehe nur, was ich jetzt brauche.
- Höchstens eine Meldung zur Zeit an einem festen Platz (Hinweis, Wochenband und Toast teilen sich einen Platz; die Stadt-Frist ersetzt den Hinweis schon seit v0.42.0).
- Die Karte gleitet in 0,4 Sekunden zum neuen Ausschnitt, wenn eine Stadt erscheint (heute: Sprung).
- Die Kasse zeigt den Wochenstand als kleinen Pfeil. Ein Tipp öffnet eine Bilanz mit 5 Zeilen.
- Monats- und Jahresbilanz erscheinen erst mit dem Meilenstein „Finanzen“.
- Der Smoke-Test zählt die Elemente der Kopfleiste (≤ 6) und prüft, dass keine zwei Meldungen überlappen.

### HT-107 Der nächste Meilenstein als Ziel-Karte (S)
**Nutzen:** Ich weiß immer, worauf ich hinarbeite und was ich dafür bekomme.
- Ein Tipp auf die Passagierzahl zeigt die Leiter: erreichte Stufen, nächste Stufe mit Belohnung und neuem Werkzeug.
- Beim Erreichen pulsiert das neue Werkzeug einmal (zum Beispiel der Ausbau-Knopf einer Stadt).
- Ein neues Werkzeug erklärt sich beim ersten Öffnen mit einem Satz (Daten in `config.js`).

### HT-108 Kapitel neu spielen und einstellen (M)
**Nutzen:** Die Kampagne führt in 4 kurzen Kapiteln durch alle Werkzeuge und fühlt sich fair an.
- Jedes Kapitel ist einmal von Hand gespielt (Playwright-Lauf mit Bild). Die Sternziele passen: 1 Stern mit einfachem Spiel, 3 Sterne mit gutem Netz.
- Jedes Kapitel dauert 7 bis 20 Minuten bei 1×. Das Menü nennt die Dauer.
- Die Zielkarte verdeckt keine Startstadt (offener QA-Befund Alpenkreuz).
- Transatlantik: Ein Widebody allein reicht für 2 Sterne, der dritte Stern braucht eine zweite Entscheidung (Test vorhanden, Werte prüfen).

### HT-109 Code: alte Schalter zusammenlegen (M)
**Nutzen:** Neue Regeln brauchen eine Stelle im Code statt vier. Das Spiel bleibt stabil.
- `quietStart`, `rhythm` und `chapterRules` sind durch ein Feld `rules` ersetzt (Migration mit Test, alte Stände laufen).
- `panels.js` ist in drei Dateien geteilt: Route, Flughafen, Fenster. Keine Datei über 400 Zeilen.
- `demand.js` hat nur noch einen Ankunftsweg (die Tages-Welle der Sandbox entfällt, Tests ziehen um).
- `npm test` und der Fuzz-Test bleiben grün. Kein Verhalten ändert sich für neue Spiele.

### HT-110 Ausbau mit sichtbarer Wirkung (M)
**Nutzen:** Ein Kauf fühlt sich sofort gut an: Ich sehe den Flughafen wachsen.
- Jede Terminal-Stufe, Gates, Startbahn, Lounge und Hangar zeichnen sich sichtbar an der Stadt (Canvas, mit Bild als Ersatz). Das Panel zeigt den Flughafen als ein Bild (offene Art-Befunde zum Stadt-Panel).
- Nach dem Kauf wächst der Flughafen in 0,5 Sekunden und der neue Wert blinkt einmal.
- „Stadtwerbung“ hat 3 Stufen und zeigt „Reisende je Woche: vorher → nachher“.
- Die Ausbauwahl nennt für jede Option die Wirkung in einer Zahl.

### HT-111 Ende mit Gefühl: Ergebnis und „Noch einmal“ (S)
**Nutzen:** Eine Niederlage erklärt sich selbst und macht Lust auf die nächste Partie.
- Das Endfenster zeigt den Grund in einem Satz, 3 Zahlen (Passagiere, Flugzeuge, Wochen) und den Bestwert.
- Ein Verlauf der Kasse als kleines Diagramm zeigt den Moment des Absturzes.
- „Noch einmal“ startet sofort ein neues Spiel.

## Später

**Inhalte**
- Alle 24 Städte Europas mit Größen, Sprüchen und Symbolen. Zweite Karte „Nordamerika“ als spätes Kapitel.
- Ereignisse: Ferien, Messe, Streik, Nebel (je eine sichtbare Regel und eine Frist).
- Vierter Flugzeugtyp (Regionaljet, 90 Sitze) zwischen Turboprop und Narrowbody.
- Kampagne mit 8 Kapiteln: je Kapitel ein Werkzeug und ein eigenes Ziel (nicht nur Passagiere).

**Ausbau-Tiefe**
- Airline-Profil als späte Wahl (Billig oder Premium) bei 30.000 Passagieren, mit sichtbarer Wirkung auf Flugzeuge und Figuren.
- Hubs mit eigenen Stufen (Umsteigezeit, Kapazität). Zweite Konkurrenz-Airline im späten freien Spiel.
- Airline-Entwicklung als sichtbarer Baum mit 12 Knoten.

**Optik**
- Tag und Nacht über der Karte (ruhig, alle 7 Tage). Wetter als dünne Wolkenschicht.
- Flugzeug-Bilder je Typ in Routenfarbe. Sanfte Schatten unter fliegenden Flugzeugen.
- Hauptmenü mit lebender Karte (Flugzeuge fliegen im Hintergrund).

**App-Vorbereitung**
- Englisch: alle Texte in eine Sprachdatei, Zahlen und Währung je Sprache. Witzige Texte brauchen eine eigene englische Fassung.
- App-Speicher (Capacitor Preferences statt localStorage), Pause beim Wechsel der App, Safe Areas am iPad mit Home-Balken.
- Store-Paket: Icon, 5 Bilder, kurzer Film der ersten 30 Sekunden.
- Bildschirm-Prüfung wie in Supply Line (automatisch: Überlappung, Schriftgröße, Tap-Ziele).

## Ideen

_(vom CEO im Push vorgeschlagen, noch nicht priorisiert)_

- **Sichtbare Passagiere mit Geschichte.** Tippe auf eine Figur: „Oma Erna fliegt zum Enkel nach Lissabon.“ Jede zehnte Figur hat einen Namen und einen Satz. Kommt sie an, erscheint ein Herz. Das gibt dem Netz ein Gesicht.
- **Die Ansage.** Vor jedem zehnten Flug steht eine kurze Kabinen-Ansage im Wochenband („Wir bitten um Verständnis: Der Tomatensaft ist aus.“). Der Spieler sammelt die Ansagen in einem Heft.
- **Tagesflug.** Jeden Tag dieselbe Startlage für alle (fester Seed): 10 Minuten, ein Ziel, ein Ergebnis als kurzer Code zum Teilen. Ohne Server.
- **Lieblingsflugzeug.** Ein Flugzeug sammelt Flüge und bekommt Aufkleber (100, 500, 1.000 Flüge). Ein altes Flugzeug zu verkaufen tut dann ein wenig weh – eine echte Entscheidung mit Gefühl.
- **Der Rivale mit Charakter.** Nordlicht Air schickt freche Postkarten („Schöne Route. Wäre schade drum.“). Wer den Rivalen von einer Route verdrängt, bekommt dessen Flugzeug günstig.
- **Gewitterfront.** Eine Wolke zieht langsam über die Karte. Routen darunter fliegen langsamer. Der Spieler lenkt um oder wartet – Mini Metro kennt so etwas nicht.
- **Nachtflug-Modus.** Die Karte wird dunkel, Städte leuchten, Flugzeuge ziehen Lichtspuren. Nachts ist die Nachfrage klein, aber Fracht bringt Geld.
- Kamera: Doppeltipp auf eine Stadt zoomt hin. „Alles zeigen“-Knopf, wenn neue Städte außerhalb des Bildes erscheinen.

## Erledigt

- **v0.43.0 – Warteanzeige:** Ziel-Symbole und Kapazitätsring schaffen Platz auf der Karte.

**Überarbeitungs-Push „Richtung 2.0“ (CEO-Session, 2026-12-03)**

- Münzen fliegen zur Kasse, schlankes Flughafen-Panel mit einem empfohlenen Ausbau, neue Städte immer im Bild, eine Meldung oben – v0.42.0
- Schlanke Kopfleiste, schlankes Routen-Panel mit Urteil und „Details“, Kondensstreifen, Steigflug, Münze bei der Landung, ungeduldige Figuren, Flugzeugnamen, Städte-Sprüche, Lob-Meldungen – v0.41.0
- „Neues Spiel“ ohne Profilwahl, Route öffnet sofort, freies Flugzeug startet von selbst, Tutorial mit 2 Schritten – v0.40.0
- Meilensteine mit Geld, Lob und Freischaltung (Ausbau, Narrowbody, Preise, Entwicklung, Hubs, Finanzen) – v0.40.0
- Neue Wirtschaft: kleiner Start, tägliche Fixkosten, steigende Eröffnungskosten, Reisenden-Vorrat je Stadt, Bonus für den ersten Flug einer neuen Stadt – v0.40.0
- Eine Uhr für alle Modi, schnelle Flugzeuge, kurze Bodenzeiten, Kapitelziele neu gemessen – v0.40.0
- Bot-Tests in echten Sekunden: aktiv gewinnt, passiv verliert langsam, untätig und überdehnt verlieren – v0.40.0

**Vor dem Push**

- HT-044 Eine aktuelle Pleitewarnung in der Kasse – v0.34.2
- HT-043 Pleitewarnung neben dem Routenpanel – v0.34.1
- HT-042 Kompakte Routenwahl, Menü-Flughafen und Nordlicht Air – v0.34.0
- HT-041 Eindeutige Stadtmeldung und lesbare Leasing-Markierung – v0.33.1
- HT-040 Profilvergleich für ein und zwei Flugzeuge – v0.33.0
- HT-039 Pleitewarnung bei naher Gefahr – v0.32.1
- HT-038 Kompakte Flugzeugkarten mit Routenvorschau – v0.32.0
- HT-037 Lesbare Anschlussfristen und Stadtmeldungen – v0.31.0
- HT-036 Flughafen-Baukasten mit Ausbaubildern und Vorher-Nachher-Werten – v0.30.0
- HT-035 Kampagnenkapitel „Transatlantik“ mit Widebody und Nordatlantik-Karte – v0.29.0
- HT-034 Entscheidungsvorschauen für Profil, Hub und Streckenausbau – v0.28.0
- HT-033 Wochenverlust und Vorlauf für Nordlicht Air – v0.27.0
- HT-031 Nordlicht Air und Preisvergleich auf umkämpften Routen – v0.26.0
- HT-032 Startwirtschaft und klare Pleite-Warnung – v0.25.1
- HT-030 Kauf und Leasing mit Wertvorschau – v0.25.0
- HT-029 Laufendes Jahr und Jahresabschluss – v0.24.0
- HT-028 Investitionsvorschau und Terminalstufen – v0.23.0
- QA: Kopfleiste bei 1180 px und Tutorial-Abschluss in Berlin–Paris – v0.22.1
- HT-027 Nachfragekurve und Kostenvergleich vor der Preiswahl – v0.22.0

- HT-026 Unternehmenswert im HUD, Wochenverlauf und Wertziel für den dritten Stern – v0.21.0

- HT-025 Städte-Takt mit Anschlussfrist, verteilte Ankünfte und ruhige Terminalwarnung – v0.20.0

- HT-024 Wartende Figuren nach Ziel und sichtbare Warnung vor Rufverlust – v0.19.0

- HT-023 Kauf oder Leasing, Kostenvergleich, Rückgabe im Hangar und Terminal-Grafik – v0.18.0

- HT-022 Europa-Kampagne, gestaffelte Freischaltung, Flugzeug-Sprites und gefüllte Ergebnissterne – v0.17.0

- HT-021 Ruhiger Start und Referenz-Bots für alle drei Szenarien – v0.16.0

- HT-016 Airline-Profil, Kredit, Verwaltung und Pleite-Prognose – v0.15.0

- HT-020 Drei Szenarien, sichtbare Ziele, Sternbilanz, Reputation und Entwicklungspfade – v0.14.0

- HT-015 Monatsgewinn und Kosten direkt im Routenpanel – v0.13.0

- HT-018 Karte und sichtbare Flughafen-Ausbauten – v0.12.0

- HT-019 Europanetz und kompletter Referenzlauf – v0.11.0

- HT-014 Ruhiger Start im freien Spiel – v0.10.0

- HT-013 Hauptmenü, Freies Spiel und Szenario Berlin–Paris – v0.9.0

- HT-006 Airline-Entwicklung – v0.8.0

- HT-011 Geführtes Tutorial – v0.7.0

- HT-005 Flughäfen ausbauen – v0.6.0

- HT-004 Flotte mit Turboprop, Narrowbody und Widebody, Reichweite, Routenwechsel und Sitzplätze pro Woche – v0.5.0
- HT-003 Umsteigen (max. 1 Umstieg, Umweg-Grenze, Umbuchen), Hub-Status (Bonus, Kapazität, Gebühr), Reputation über Service-Quote – v0.4.0
- HT-002 Ticketpreise (3 Preisstufen pro Route), Routen-Gewinn, Monatsbilanz mit schwächster Route – v0.3.0
- HT-010 Stil- und Stabilitäts-Pass: Kartenpapier-Look nach ART.md (`theme.js`), Städte-Symbole, Überlastungs-Ring, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz-, Determinismus- und Langlauf-Test, Entwickler-Anzeige, Glossar – v0.2.0
- HT-001 Spielbarer Kern-Loop: Europakarte, Routen per Drag, Narrowbody, Passagiere mit Zielsymbolen, Terminal-Kapazität, Wirtschaft, Reputation, Game Over – v0.1.0
- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
