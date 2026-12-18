# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Richtung steht in `VISION.md` → „Richtung 2.0“. Sie ist verbindlich.

## Übergabenotiz (2026-12-17, HT-Reserve, v0.73.0)

- **Wachstumsmessung vorbereitet:** 30 Minuten, Seeds 1/7/23: aktive Strategie 4,45–5,55 Mio. € Unternehmenswert und 21–25 Routen; etabliert 3,59–3,62 Mio. € und 3 Routen; passiv 1,73 Mio. € und 1 Route. Die unterschiedlichen Botstrategien sind kein kontrollierter Vergleich des gleichen Dreiecks. Nachbau: `node games/hub-tycoon/tests/growth-measure.mjs`.
- **52 angezeigte Wochen, Seed 1:** Passiv erreicht das Ende mit 14,31 Mio. € Wert und praktisch null Ruf. Etabliert scheitert bei Simulationstag 868 am Ruf, aktiv bei Tag 567 an Pleite; beide erreichen die 2.548 Simulationstage nicht. Verschiedene Strategien, kein kontrollierter Vergleich; kein menschlicher Spieltest.
- **Gegenprobe Seeds 7/23:** Passiv erreicht ebenfalls 14,31 Mio. € und nahezu null Ruf; etabliert verliert an Tag 869/814 durch Ruf, aktiv an Tag 931/567 durch Pleite. Das bestätigt die drei Botläufe, ersetzt aber keinen Vergleich identischer Ausgangsnetze.
- **Gleiches Dreieck, Seeds 1/7/23:** Start künstlich mit 3 Mio. € finanziert, BER–PAR Turboprop und je ein Narrowbody auf LON–PAR und BER–LON. Wachstum schließt erreichbare neue Städte ab 600.000 € Reserve mit je einem Turboprop an; keine Ausbauten oder Preiseingriffe. Rufverlust beendet Wachstum nach 406–416 Simulationstagen (13 Routen), das unveränderte Dreieck nach 1.964–2.017 Tagen (3 Routen); beide erreichen 52 angezeigte Wochen nicht. Kein Beleg für menschliches Spiel. Nachbau: `node games/hub-tycoon/tests/growth-triangle.mjs`.
- **Kapazitätsbefund an Simulationstag 350:** Im wachsenden Netz sind 5–6 Flughäfen mindestens voll, im Dreieck 2; insgesamt 44.241–44.359 gegenüber 15.069–15.380 abgewiesenen Gästen. Die Zähler und die fehlenden Terminalausbauten sprechen für Kapazitätsdruck; sie isolieren keine einzelne Ursache.
- **Gegenprobe Terminalausbau:** Dieselbe Wachstumsregel baut bei 70 % Füllung und 600.000 € Reserve Terminals aus. Seeds 1/7/23: 20–21 Ausbauten, Rufverlust an Simulationstag 570–597 statt 406–416. Bis Tag 350: 8.590–8.660 statt 44.241–44.359 abgewiesen, aber 44.012–44.890 statt 5.115–5.314 aufgegeben. Keine zusätzliche Flugzeugkapazität; Entscheidungen und Folgezustände können auseinanderlaufen. Nachbau `tests/growth-triangle.mjs`.
- **Gegenprobe Terminal und Flotte:** Zusätzlich kauft die Strategie je Simulationstag höchstens einen Turboprop für die Route mit den meisten Wartenden (ab 100, 600.000 € Reserve). Seeds 1/7/23: nur 5 Routen, 69–70 zusätzliche Flugzeuge, Ruf bei Verlust 83–99, Pleite an Tag 1.463–1.498. Der naive Kauf konkurriert mit dem Netzwachstum; dies ist kein isolierter Kapazitätsvergleich und keine empfohlene Spielstrategie.
- **Begrenzte Flotte:** Gleiche Wachstums- und Terminalregel, höchstens zwei Flugzeuge je Route. Seeds 1/7/23: 13 Routen, 13 zusätzliche Flugzeuge und 22 Terminalausbauten; Rufverlust an Simulationstag 1.378–1.390 bei 84,8–85,1 Mio. € Kasse. Diese Variante erreicht 52 angezeigte Wochen nicht; andere Entscheidungen und Folgezustände sind möglich.
- **Nachfragebasierte Flotte:** Gleiche Wachstums- und Terminalregel; ein Turboprop wird bei mindestens 100 Wartenden nur ergänzt, wenn die geplanten Sitze unter 90 % der direkten Nachfrage liegen. Seeds 1/7/23: 13 Routen, 21 Ausbauten, 2–4 zusätzliche Flugzeuge; Rufverlust an Tag 739–796. Direkte Nachfrage erfasst Umsteiger und Richtungsengpässe nicht vollständig, daher ist dies keine abschließende Handlungsempfehlung.
- **Richtungs- und Umsteigerprognose:** Gleiche Wachstums- und Terminalregel; bei mindestens 100 Wartenden wird ein Turboprop ergänzt, wenn der prognostizierte Strom einschließlich Umsteigern in einer Richtung 110 % der halben Sitzkapazität übersteigt. Seeds 1/7/23 erreichen alle 52 angezeigten Wochen (2.548 Simulationstage): 13 Routen, 24 Terminalausbauten, 78–79 zusätzliche Flugzeuge, 595,9–603,9 Mio. € Kasse und 74–76 Ruf. Bis Tag 350 werden 1.506–2.202 Passagiere abgewiesen und keine geben auf. Dies ist eine automatisierte Strategie mit künstlicher Startfinanzierung und Prognoseannahmen, kein Nachweis für menschliche Bedienbarkeit oder eine isolierte Ursache.
- **v0.73.0 (QA 17.12.):** Weg zum nächsten Ring. `ringRoute(state, city)` in `sim/route-forecast.js`: jede mögliche neue Route der Stadt mit 1 Flugzeug (kleinstes Modell mit Reichweite) durchgerechnet (`cityFlow` = gleiche Einstiegsregel wie `routeWeek`, Umsteiger dabei), beste Zunahme → `{ to, gain, type, cost }`. Panel: `cityGrowth` in `panels.js` (Ringbild, Balken, Knopf → `ctx.openRoute`, neu in `main.js`, auch fürs Ziehen), Memo je Spielertag. Karte: Farbe `cityRing`, Ring 3 px/Abstand 8 px. Tests in `city-area.test.js` (Prognose trifft die Simulation ±40 %).
- **v0.72.0:** Ringe um die Stadtfläche: `cityPassengers`, `cityRings`, `ringText` in `sim/airport.js`, Stufen `CONFIG.ui.cityRings` [1, 500, 1.500, 3.000].
- **v0.70.1/v0.70.2/v0.69.0:** Rat zum Flugzeug in `sim/price-advice.js` (`planeMarginal`, `queuePlaneOffer`, `priceFix`).
- **Befund Wirtschaft (offen, Grundsatzfrage an Mauritz):** Selbst beim besten Preis senkt der zweite Turboprop auf Berlin–Paris den Tagesgewinn (43 → 14 Tsd. €), ein volles Flugzeug zahlt sich in 2–4 Tagen ab, die passive Airline hortet Geld. Lösung braucht höhere Flugzeugpreise oder niedrigere Margen – nicht ohne seine Wahl.
- **Idee (nicht gebaut):** Die Ring-Route wählt die größte Zunahme, nicht die beste pro Euro (Narrowbody nach Madrid schlägt Turboprop nach Amsterdam). Falls QA das stört: Zunahme je Euro (Route + Flugzeug) vergleichen.
- **Schuld:** week/month/year im Code heißen beim Spieler Tag/Woche/Monat; Umbenennen nur mit Migration. Knopf „Weiter“ im letzten Tutorial-Schritt beendet das Tutorial – evtl. „Fertig“.
- **Offen:** Ziehen, Finger und Rat-Knöpfe am echten iPad prüfen (HT-101). Nächstes: Balance-Auftrag 30.11. in `FEEDBACK.md` (Messung von v0.25, zuerst neu messen; hängt am Befund Wirtschaft), sonst HT-104 (Mittelspiel).

## Jetzt

Reihenfolge: Spaß der ersten 15 Minuten → Mittelspiel → Inhalte → Politur.

### HT-101 Gegenprobe am iPad und Feinschliff der ersten 10 Minuten (M)
- **Terminal-Touch 14.12., v0.61.5:** Bei 70 % Füllung und ausreichender Reserve wurde Londons Terminal nach 241 s per Touch für 100.000 € ausgebaut, die Stufe geprüft. 20 Aktionen in 600 s, längste Pause 32 s, 20.481 Reisende, 8 Flugzeuge, 1.409.163 € Kasse, Ruf 95,3; keine Seitenfehler. Vergleichslauf mit Ausbau erst bei vollem Terminal: kein Ausbau, 17.954 Reisende, 7 Flugzeuge, 1.392.250 € Kasse, Ruf 90,1. Die Strategien wählten danach unterschiedliche Aktionen: kein isolierter Kausalvergleich. Echte iPad-Gegenprobe offen. Nachbau: `HT_PROBE_AIRPORT=1 HT_REQUIRE_ACTIVE=1 node games/hub-tycoon/tests/ten-minute-touch.mjs`.
**Nutzen:** Die ersten 10 Minuten fühlen sich auf dem echten Gerät so an, wie die Bots es messen.
- **Aktiver Touch-Lauf 14.12., v0.61.2:** Zehn Minuten bei 1×, 1180 × 820: 20 bestätigte Routen-, Leasing- und Preisentscheidungen, längste Pause 32 s, zweites Flugzeug nach 91 s. Ende: 17.854 Reisende, 7 Flugzeuge, 1.388.961 € Kasse, Ruf 87,7; keine Browserfehler. Preisoptimierung berücksichtigt nur prognostizierte Verbesserungen ab 500 €/Tag. Flughafenausbauten und Mauritz’ iPad-Gegenprobe bleiben offen; der Lauf belegt eine Strategie, keine menschliche Spielweise.
- **Touch-Überdehnung 13.12., v0.61.2:** Bei 1× drei Routen nach 0/31/61 s per Touch gezogen, zweites Flugzeug nach 91 s geleast, danach keine Eingriffe. Nach 10 Min. 5.091 Reisende, 406.652 € Kasse, Ruf 1,0; keine Browserfehler. Die letzte Entscheidungslücke beträgt rund 509 s: Dies ist keine aktive Zehn-Minuten-Probe und keine iPad-Gegenprobe. Nachbau: `tests/ten-minute-touch.mjs`.
- **Messung:** Das Touch-Skript berechnet die längste Pause einschließlich der Zeit nach der letzten Aktion; mit `HT_REQUIRE_ACTIVE=1` schlägt ein Lauf fehl, der nicht zehn Minuten dauert oder 45 Sekunden überschreitet. Der aktive Ablauf nach Sekunde 91 fehlt weiterhin.
- **Bot-Befund 13.12., v0.61.1:** `node games/hub-tycoon/tests/ten-minute-measure.mjs` (Seeds 1/7/23, je gleich): Aktiver Bot setzt das zweite Flugzeug nach 78 s ein; Ziel sind 90–180 s. Nach 10 Min. aktiv 25.638 Reisende, 13 Flugzeuge, 82.349 €; passiv 7.290 Reisende, 1 Flugzeug, 621.900 €. Geldkurven stehen im Skript-Ausgang. Das ist kein menschlicher Spieltest und belegt keine Entscheidungslücken.
- **Entscheidungsabstand:** Im selben aktiven Botlauf beträgt die längste Pause zwischen protokollierten Entscheidungen 78 s (Ziel höchstens 45 s). Das beschreibt das Botverhalten, nicht die Verfügbarkeit anderer sinnvoller Aktionen.
- **Touch-Probe 13.12., v0.61.1, 1180 × 820:** Zehn Minuten bei 1×, Berlin–Paris per Touch gezogen, zweites Flugzeug nach zwei Minuten geleast, danach keine weiteren Aktionen. Ende: 5.900 Reisende, 676.906 € Kasse, keine Seitenfehler. Diese wenig aktive Einzelpartie belegt weder den 45-Sekunden-Rhythmus noch die iPad-Gegenprobe durch Mauritz; beides bleibt offen.
- Mauritz spielt 10 Minuten „Neues Spiel“. Jeder Punkt aus seinem Feedback steht als Auftrag in `FEEDBACK.md`.
- Ein Playwright-Lauf spielt 10 Minuten bei 1× mit Tippen und Ziehen (nicht mit `dispatch`) und endet ohne Fehler.
- Zwischen zwei sinnvollen Entscheidungen liegen in Minute 1 bis 10 höchstens 45 Sekunden (Messung im Lauf).
- Das zweite Flugzeug kommt nach 1,5 bis 3 Minuten. Falls Mauritz es zu früh findet: Startgeld senken, nicht das Tempo.

### HT-102 Warteschlange als Figuren-Reihe wie in Mini Metro (M)
- **Stand v0.61.6:** Bis zu sechs Zielblöcke mit je bis zu zehn Reisenden, Plus bei weiteren, roter Voll-Ring, Einsteigezeichen (bei reduzierter Bewegung aus) und bestehende Landemünze. Flughafenfenster erklärt die Rundung und zeigt genaue Zahlen.
- **Leistung:** Synthetisch, 18 Städte/40 Flugzeuge, 1180 × 820, DPR 2: Overlay 58–60 FPS (5 Messpunkte), Render 1,21–1,67 ms. Vergleich davor 60 FPS, Render 1,30–2,20 ms; Einzelmessung in Desktop-Chromium, kein iPad und keine Garantie von durchgehend 60 FPS. Nachbau: `tests/queue-performance.mjs`.
- **Touch-Probe:** 600 s bei 1×, 20 Aktionen, längste Pause 31 s, 20.415 Reisende, 8 Flugzeuge und 1.398.583 €; Londoner Terminal nach 241 s ausgebaut, keine Browserfehler. Vorheriger Lauf: 20.481 Reisende und 1.409.163 €; Einzelpartien, kein isolierter Wirkungsnachweis. Die Prüfung auf echtem iPad und durchgehend 60 FPS bleibt offen.
**Nutzen:** Ich sehe auf einen Blick, wo es brennt, ohne ein Panel zu öffnen.
- Jede Stadt zeigt eine Reihe aus Ziel-Symbolen (1 Symbol = 10 Passagiere) statt des Kastens mit Balken.
- Ein Ring um die Stadt füllt sich, wenn das Terminal voll ist. Er ist das einzige rote Element auf der Karte.
- Beim Einsteigen wandern Symbole sichtbar zum Flugzeug, beim Aussteigen fliegt eine Münze zur Kasse.
- 60 FPS mit 18 Städten und 40 Flugzeugen (Messung im Entwickler-Overlay).

### HT-104 Mittelspiel kalibrieren: Minute 10 bis 30 (L)
**Nutzen:** Nach dem Start bleibt das Geld knapp genug für echte Entscheidungen und üppig genug für tolle Käufe.
- Der aktive Bot hat nach 20 Minuten 12 bis 20 Flugzeuge und nach 30 Minuten 18 bis 30 (heute: 28 nach 30 Minuten).
- Ein Narrowbody lohnt sich auf einer vollen Route messbar mehr als zwei Turboprops (Test).
- Gates begrenzen spürbar: Ein Flughafen mit 3 Routen und 6 Flugzeugen braucht den Gate-Ausbau (Test).
- Neuer Bot „Überdehnt im Mittelspiel“ (10 Routen, 6 Flugzeuge) verliert innerhalb von 10 Minuten Ruf oder Geld.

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
- Ein eigenes Icon für jede Ressource und jeden Effekt (Rest des Info-Passes vom 29.11.).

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

- **v0.73.0 – Der Weg zum nächsten Ring:** Flughafenfenster mit Block „Stadt“: Ringbild, Balken zum nächsten Ring, beste neue Route mit Preis und Fluggästen pro Tag als Knopf; Ringe auf der Karte kräftiger.
- **v0.72.0 – Deine Städte wachsen:** Bis zu 4 Ringe um die Stadtfläche nach geflogenen Fluggästen pro Tag; Flughafenfenster nennt Zahl und nächsten Ring.
- **v0.71.0 – Städte mit Gewicht:** Weiche Stadtfläche (56/80/110 px nach Stadtgröße) mit 4–8 Häuserblöcken unter jeder Stadt; neue Stadt blendet in 300 ms ein.
- **v0.70.2 – Der graue Knopf sagt, warum:** Rat und grauer Flugzeug-Knopf nennen Zusatz-Fluggäste, Preis, Nachfrage und vorhandene Sitze.
- **v0.70.1 – Kleine Wirkung, ruhiger Knopf:** Flugzeug mit weniger als 5 % (mind. 1.000 €) Gewinnwirkung ist neutral grau „lohnt sich kaum“; kein Farbwechsel mehr bei ±1 Tsd. €.
- **v0.70.0 – Grau heißt: kostet Gewinn:** Abgeratener Flugzeug-Knopf `.btn.dim` mit „senkt den Gewinn um … € pro Tag“; Heute-Bonus als Notiz unter dem Gewinn.
- **v0.69.0 – Preis vor Flugzeug:** Senkt das angebotene Flugzeug den Gewinn, steht „Preis auf … € erhöhen“ blau vorn, das Flugzeug grau darunter.
- **v0.67.0 – Rat als Knopf:** „Turboprop leasen · 15 Tsd. €“ bzw. „… einsetzen · aus dem Hangar“ unter dem Sitz-Rat, ein Tipp führt ihn aus.
- **v0.66.1 – Tutorial-Karte frei:** Rechtes Panel endet über der Karte (gemessene Höhe); Schritt 2 nur „Tippe auf Paris …“.
- **v0.66.0 – Finger zeigt die erste Geste:** Gestrichelter Bogen + gleitender Finger bis zur ersten Berührung; Schritt 2 tippt auf die Zielstadt.
- **v0.65.2 – Ziehen nennt die Lücke:** Zweite Zeile beim Ziehen „Es fehlen noch N Sitze ≈ k × Typ“; Touch-Probe ohne Fehler-Toast im Bild.
- **v0.65.1 – Ziehen zeigt Vorher/Nachher:** „Sitze je Tag 0 → 686 · Nachfrage 972“ statt „+686 · danach zu wenig“.
- **v0.65.0 – Karte bleibt frei nach dem Ziehen:** Nach dem Ablegen kein Routenfenster, nur Meldung „… fliegt London – Paris · Route ›“; Touch-Probe repariert (Finger-ID) und prüft den Knopf.
- **v0.64.0 – Flugzeug per Ziehen (HT-103):** Aus dem Hangar auf eine Route ziehen, fliegendes Flugzeug auf andere Route ziehen (wechselt nach der Landung), Vorschau „+ Sitze je Tag“ mit Urteil vorher → nachher; Weg über das Routenfenster bleibt.
- **v0.63.0 – Wünsche machen Fans:** Erfüllter Wunsch gibt der Zielstadt einmal +20 % Reisende für immer, Lohn vorher sichtbar, ♥ auf der Karte, Ziele ohne Fans zuerst, Save v31 (QA-Spaß 16.12.).
- **v0.62.0 – Wünsche der Passagiere (HT-105):** Alle 90 s ein Wunsch mit Frist als Ring, Lohn doppelter Normalpreis, verpasst ohne Schaden, höchstens 2, 22 Gruppen als Daten; aktiver Bot erfüllt ≥ 60 % (Test).
- **v0.61.0 – Die Wartenden rechnen mit:** Preisfenster mit gestrichelter Linie „heute mit Wartenden“, Wahl Flugzeug oder Preis mit Zahlen, Routenrechnung nennt Wartende (QA-Spaß 12.12.).
- **v0.60.0 – Tippe auf den Platz, den du bauen willst:** Tipp auf freien Platz rollt zur Ausbau-Karte und hebt sie hervor; Schrift im Bild so groß wie der Panel-Text (QA-Spaß 10.12.).
- **v0.59.0 – Dein Flughafen zeigt den Weg:** Jeder freie Platz im Flughafen-Bild nennt Schwelle, fehlende Routen oder Preis; der nächste Platz ist blau (QA-Spaß 09.12.).
- **v0.58.0 – Dein Flughafen als Bild:** Bild mit festen Plätzen und Umrissen im Flughafen-Panel, Stufe als Punkte (Art 02.12.); QA 02.12. Zielkarte geprüft und geschlossen.
- **v0.57.0 – Eine ruhige Europakarte:** weiche Küsten, Startansicht mit Nordsee und Ärmelkanal (Art 09.12.).
- **v0.56.0 – Ist die rote Kasse gefährlich?** Kauf/Leasing sagt, ob das Netz die Fixkosten deckt oder morgen Geld fehlt; nie Empfehlung und Warnung zugleich (QA-Spaß 09.12.).
- **v0.55.0 – Was bleibt in der Kasse?** Kauf/Leasing zeigt „Kasse danach“, Fixkosten-Warnung, empfiehlt nie einen Verlust (QA-Spaß 09.12.).
- **v0.54.1 – Lohnt sich das Flugzeug?** Kauf/Leasing aus der Flottenleiste zeigt den Gewinn auf der besten Route (QA 05.12.).
- **v0.54.0 – Ziele auf einen Blick:** Ziel-Symbole in Anthrazit auf weißer Scheibe (Art 06.12.), Ringe für erreichbare Städte nach dem Sprung über den Atlantik (QA 09.12.).
- **v0.52.0 – Jede Wahl zeigt vorher ihren Preis:** Restzeit des Städte-Bonus, Mitgehen/Bleiben gegen Nordlicht Air, Netzkosten beim Ziehen der 4. Route.
- **v0.51.0 – Neue Städte ohne starre Frist (D3):** neue Stadt erst nach dem ersten Flug der letzten, Willkommensbonus sinkt täglich, keine Strafe, Bot-Test Geldkurve Tag 1–30.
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
