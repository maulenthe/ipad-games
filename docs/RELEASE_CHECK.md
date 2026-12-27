# Release-Check: testreif für TestFlight (verbindlich)

Stand 26.12.2026 (Gesellschafter). Die Spiele gehen an Leute, die sie nicht kennen und niemanden fragen können. **Jeder versteht jedes Spiel ohne Hilfe, spielt eine ganze Partie ohne Fehler, und jede Zahl auf dem Bildschirm stimmt.** Verständlichkeit geht vor Optik und Umfang.

Je Spiel führt `games/<slug>/RELEASE.md` die Befunde (A = verhindert TestFlight, B = stört, C = Detail), die Liste aller angezeigten Zahlen mit Quelle im Code, den Status jedes Backlog-Punkts (erledigt mit Beleg, gestrichen mit Grund, am Gerät offen, nach dem Test) und diese Checkliste. **Jeder Haken nennt seinen Beleg** (Test, Bild, Messung). Was nur am echten iPad prüfbar ist, bekommt „am Gerät offen“ statt eines Hakens.

## Werkzeuge
- Größen: 1180×820, 1366×1024, 1133×744, 1180×660 (Safari mit Tab-Leiste); Ricochet Grid auch 852×393. `npm run smoke -- <slug>` prüft alle; die CI zusätzlich in WebKit (Safari-Technik).
- Bilder: `node scripts/shots.mjs <slug> [szene] [--vp BxH] [--browser webkit]`, Szenen in `games/<slug>/scenes.mjs`.
- Spielen wie ein Mensch: `node scripts/play.mjs` (Hilfe ohne Argumente). Finger-Schritte, danach ein Bild; die Spielzeit steht zwischen den Befehlen.

- Maße (Tap-Ziele, Überlappung, Schriftgröße) über die Layout-Boxen prüfen (`getBoundingClientRect`, `getComputedStyle`), am besten als feste Prüfung in `window.__smoke`. Zentrieren per `transform` täuscht einfache Rechnungen.
- Speicher über 30 Minuten: eine Szene `soak`, die die Bildschleife mit einem Bot durch 30 Minuten Spielzeit pumpt und Speicher und DOM-Knoten am Anfang und Ende misst (Vorbild: `games/ricochet-grid/scenes.mjs`).
- Bot-Vergleiche zwischen Varianten (Kerne, Karten, Wahlen) brauchen 64 Seeds; 32 streuen um ±3 Siege.
- Vorbild für Aufbau und Tiefe von `RELEASE.md`: `games/ricochet-grid/RELEASE.md`.

## Tutorial (in jedem Spiel)
- Zeigen statt erklären: Finger-Animation und Markierung am echten Objekt. Höchstens ein Satz zur Zeit, kein Fachwort, das noch nicht eingeführt ist.
- Reihenfolge: Ziel → erste Handlung → sichtbare Wirkung → Kaufen und warum → Gefahr → wie ich gewinne und verliere.
- Der erste Erfolg kommt in den ersten 60 Sekunden. In der Einführung kann man nicht verlieren.
- Macht der Spieler 8 Sekunden nichts oder das Falsche, zeigt das Spiel den nächsten Schritt noch einmal deutlicher.
- Die erste Partie danach ist leichter. Neues kommt einzeln dazu.

## Anleitung „So spielst du“ (in jedem Spiel)
- Erreichbar über Titel und Pause-Menü. Das Spiel pausiert solange.
- Höchstens 5 kurze Karten mit Bild aus dem Spiel: Ziel, Steuerung, Geld und Ausbau, Gegner oder Gefahren, 3 Tipps.
- Dazu ein Nachschlagen: jedes Symbol, jede Einheit und jeder Gegner mit Name, Bild und einem Satz Wirkung. Texte und Zahlen kommen aus `config.js`, damit sie immer zum Spiel passen.

## Checkliste

### 1. Verstehen und Einführung
- [ ] In 10 Sekunden ist klar: Was ist mein Ziel, was tue ich zuerst?
- [ ] Tutorial und Anleitung erfüllen alle Punkte oben.
- [ ] Einführung überspringbar und im Menü neu startbar.
- [ ] Jede neue Mechanik wird beim ersten Auftreten kurz erklärt.
- [ ] Klappt auch bei falschem Tippen, Pause und App-Neustart.

### 2. Zahlen stimmen
- [ ] `RELEASE.md` listet jede angezeigte Zahl mit ihrer Quelle im Code.
- [ ] Ein Test je Zahlenart: Anzeige = Wert, mit dem die Simulation rechnet.
- [ ] Vorschau = Ergebnis: „25 → 48“ ergibt nach dem Kauf genau 48.
- [ ] Preis = abgebuchter Betrag. Erstattung = angezeigter Betrag.
- [ ] Endbild stimmt mit der Partie überein.
- [ ] Einheit dabei, deutsches Format (1.250 / 3,5 s), gleich gerundet. Nie NaN, undefined, −0 oder unerwartet negative Werte.

### 3. Anzeige und Übersicht
- [ ] In allen Größen nichts abgeschnitten, überlappt oder verdeckt.
- [ ] Längster Text und größte Zahl passen in jedes Feld.
- [ ] Schrift mindestens 13 px, Fließtext 15 px, HUD-Zahlen 17 px.
- [ ] Kontrast mindestens 4,5:1.
- [ ] Farbenblind spielbar: Gegner, Waren und Routen auch an der Form erkennbar.
- [ ] Höchstens 6 Dinge in der Kopfleiste, eine Meldung zur Zeit.
- [ ] Jeder Bildschirm hat eine erkennbare Hauptaktion.
- [ ] Sichere Ränder (`safe-area-inset`). Hochformat zeigt den Dreh-Hinweis.

### 4. Bedienung
- [ ] Tap-Ziele mindestens 44 px, Abstand 8 px, Antwort in 100 ms.
- [ ] Zwei Finger, Doppeltippen, Ziehen über den Rand und Loslassen auf einem Panel erzeugen keinen falschen Zustand.
- [ ] Jeder Kauf zeigt vorher Preis und Wirkung. Gesperrte Knöpfe und Fehlversuche nennen den Grund. Löschen und Neustart fragen nach.
- [ ] Menü mit Weiter, Neustart, Einführung, Anleitung, Version. Bei Ricochet Grid auch Ton an/aus.
- [ ] Kein Zoom, keine Textauswahl, kein Scrollen der Seite.

### 5. Stabilität und Spielstand
- [ ] Keine Fehler und Warnungen in der Konsole über eine ganze Partie.
- [ ] Fuzz-Test: 2.000 zufällige Aktionen ohne Absturz und ungültige Werte.
- [ ] Schließen an jeder Stelle, Neustart: Partie geht richtig weiter.
- [ ] Defekter Spielstand: Backup lädt. Sind beide defekt, startet das Spiel neu, statt in der Fehlermeldung hängen zu bleiben.
- [ ] Spielstand der letzten Version liegt als Testdatei bei und lädt.
- [ ] Hintergrund, Anruf, Sperre: Pause, Ton aus, danach kein Zeitsprung.

### 6. Partie und Balance
- [ ] Ganze Partie bis Sieg und bis Niederlage durchgespielt.
- [ ] Nichtstun verliert, gutes Spiel kann gewinnen. Keine Wahl ist immer die beste oder nutzlos. Beleg über die Bots.
- [ ] Niederlage nennt Grund und Rat. Neustart mit einem Tipp.

### 7. Leistung
- [ ] Schwerste Szene gemessen. Ziel am iPad: 60 Bilder je Sekunde.
- [ ] 30 Minuten Laufzeit ohne wachsenden Speicher.
- [ ] Start bis bedienbar unter 3 Sekunden, ohne Flackern oder leere Bilder.

### 8. Gestaltung und Sprache
- [ ] Ein Look laut `ART.md`. Keine Reste alter Entwürfe, keine Platzhalter.
- [ ] Gleiche Dinge heißen und aussehen überall gleich.
- [ ] Texte kurz, in Du-Form, ohne Fachwörter und Tippfehler.
- [ ] Alle Spieltexte liegen je Spiel an einer Stelle, damit Englisch später ohne Umbau dazukommt.
- [ ] Wichtige Aktionen haben eine kleine, saubere Rückmeldung.
- [ ] „Bewegung reduzieren“ wird beachtet. Kein schnelles Blitzen.

### 9. Bereit für die App
- [ ] Läuft im Flugmodus, keine fremden Adressen, kein Link nach außen.
- [ ] Icon 1024×1024 ohne Transparenz, im Stil des Spiels.
- [ ] Keine Hinweise auf Browser, Safari oder Homescreen.
- [ ] Entwickler-Funktionen für Spieler unsichtbar.

## Gegenprobe
Je Spiel zwei frische Tester nacheinander. Sie bekommen nur Bilder und Touch-Eingaben (`scripts/play.mjs`), keinen Code und keine Doku.
1. Nach 60 Sekunden schreibt der erste Tester auf, was das Ziel ist, was er tun kann und wofür Geld da ist. Danach spielt er eine ganze Partie, notiert jede Stelle, an der er raten musste, und nennt die drei schwächsten Stellen.
2. Der Game-Agent behebt die Befunde. Danach macht der zweite Tester dasselbe.

Bestanden, wenn der zweite alle drei Fragen richtig beantwortet und nirgends raten musste. Sonst nächste Runde mit einem neuen Tester.

## Sparsam arbeiten (seit 27.12., gilt für jede Runde)

Gemessen am 27.12.: Ein Tester kostet etwa 240.000 Token, eine Korrektur-Runde je Spiel 1–2 Stunden. Der größte Posten ist ein Agent, der über viele Runden denselben, immer längeren Verlauf mitschleppt.

- **Frischer Agent je Runde.** Er liest `RELEASE.md` und den Befund-Zettel, nicht den alten Verlauf. Ein Agent wird nur fortgesetzt, wenn er höchstens eine Runde alt ist.
- **Ein Tester je Spiel und Tag**, höchstens 150 Befehle, Bild nur nach jedem Schritt, der etwas ändert. Schon gesehene Teile (Einführung) kurz, der Rest der Zeit gehört dem späten Spiel (Start über eine Szene ist erlaubt).
- **Nur [schwer] ist Pflicht.** [leicht] wird behoben, wenn es unter 10 Zeilen kostet, sonst kommt es mit Grund in `RELEASE.md`. Kein neuer Tester nur wegen [leicht].
- **Schluss nach zwei Runden ohne [schwer].** Danach entscheidet das iPad in der Hand von Mauritz und echten Testern, nicht ein weiterer Agent.
- **Der Agent wartet nicht auf die CI.** Er pusht nach grünem Guard, eigenen Tests und Smoke und löst die Sperre; die CI prüft der CEO einmal am Ende für alle Spiele.
- **Eine Version, ein Push** je Runde (keine „Teil 1, Teil 2, Teil 3“: jeder Push kostet einen CI-Lauf von 12 Minuten).
- **Kleine Sachen macht der CEO selbst** (ein Wort, ein Abstand), ohne einen Agenten zu starten.

## Fertig, wenn
- in `RELEASE.md` kein A-Punkt offen ist, jeder offene B-Punkt einen Grund hat und jeder Backlog-Punkt einen Status,
- das Spiel die Gegenprobe bestanden hat,
- die CI auf `main` grün ist und die Sperre gelöst.
