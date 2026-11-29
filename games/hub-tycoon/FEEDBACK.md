# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

- [ ] [NORMAL] (QA, 2026-11-29) Der Ende-Dialog von Berlin–Paris meldet „3 von 3 Sternen“. Alle drei Stern-Icons davor sind aber leere Umrisse (☆). Es sieht aus wie 0 Sterne. Erwartung: Erreichte Sterne sind gefüllt und farbig, fehlende sind leer. Vorschlag: Gefüllte Sterne (★, Gold) für „Erreicht“, wie schon in der Ziel-Karte im HUD.
- [ ] [SOFORT] (Gesellschafter, 2026-11-29 21:45) **Richtungsentscheidungen für Hub Tycoon** (Interview mit dem CEO). Dieser Auftrag ersetzt den Nacht-Sprint-Auftrag von 21:00. Passe VISION.md und BACKLOG.md an. „Das Spiel ist auf einem guten Weg.“
  - **Start entschärfen (zuerst):** Der Start ist zu hektisch. Beispiel: Paris–London braucht als erste Route sofort 4 Turboprops. Ziel: Die erste Route ist mit 1–2 Flugzeugen gut bedienbar. Die Nachfrage wächst mit deinem Netz. Nicht dramatisch runterregeln, aber spürbar ruhiger. → HT-021 begrenzt die anfängliche Nachfrage und lässt sie mit bedienten Routen wachsen.
  - **Komplexität gestaffelt freischalten:** Umsteigen/Hub-Routing, größere Flugzeugtypen, Flughafen-Ausbau und Finanzen (Preise, Kredit) kommen nacheinander über die Kampagne. → HT-022 liefert die Freischaltung in drei Europa-Kapiteln.
  - **Anzeige an Flughäfen:** Die „Ringe der Dringlichkeit“ entfallen. Stattdessen Wartende als Figuren-Balken je Ziel (Farbe = Zielstadt). Wird der Balken voll, blinkt er rot. Wie Mini Metro.
  - **Vier echte Entscheidungen:** Welche Stadt wird Hub? Billig oder Premium? Neue Route oder mehr Takt? Kaufen oder leasen? Jede zeigt vorher ihre Wirkung. → HT-023 liefert den Kauf-Leasing-Vergleich mit Kasse, laufenden Kosten und Rückgabe.
  - **Druck:** volle Terminals, Finanzen (Fixkosten, Kredit, Pleite-Warnung) und **eine Konkurrenz-Airline (KI)**, die Routen fliegt und Preise drückt.
  - **Struktur: Story-Kampagne.** Von der Regional-Airline zum Weltkonzern: Europa zuerst, dann Nordamerika, Asien, Welt. Jedes Kapitel führt ein System ein. Die drei Szenarien aus v0.14 werden die ersten Kapitel. Freies Spiel bleibt.
  - **Grafik:** Die Karte ist gut so. Der Ausbau von Flughäfen und Flugzeugen soll hochprofessionell aussehen (sichtbare Stufen, schöne Flugzeug-Modelle). Grafik-Dateien sind ab jetzt erlaubt (`games/hub-tycoon/assets/`).

- [ ] [NORMAL] (QA, 2026-11-29) Europanetz, Monatsbilanz 1: Meine Route Berlin–London ist zu 90 % ausgelastet, der Gewinn ist trotzdem −86 Tsd. €. Die größte Zeile ist „Verwaltung −80 Tsd. €“. Ich weiß nicht, wovon die Verwaltung abhängt und was ich tun soll. Erwartung: Eine gut laufende erste Route bringt fast Gewinn, oder die Bilanz sagt mir den nächsten Schritt. Vorschlag: Verwaltung zu Beginn senken oder mit der Flotte steigen lassen. In der Bilanz eine Zeile „Tipp: …“ zeigen (z. B. „Setze ein zweites Flugzeug ein“).
- [ ] [NORMAL] (QA, 2026-11-29) Im Routen-Panel wähle ich Preisstufe und Flugzeug ohne Prognose. „Sitzplätze / Woche 83“ steht rot, aber ohne Vergleichswert. In 2 Wochen geben 113 Passagiere auf, und der Ruf fällt auf 9. Erwartung: Ich sehe vor der Wahl Nachfrage, Auslastung und Gewinn pro Woche. Vorschlag: „Nachfrage ca. X / Woche“ neben die Sitzplätze stellen, als Balken Sitze gegen Nachfrage. Jede Preisstufe und jedes Flugzeug zeigt die Änderung („+40 Sitze · +6 Tsd. €/Woche“).
- [ ] [NORMAL] (QA, 2026-11-29) Die Tutorial-Karte unten rechts (ca. 400 × 120 px) verdeckt das untere Ende des Routen-Panels („Wartende Passagiere“) und in der Flottenleiste „Widebody“ und „Turboprop verkaufen“. Erwartung: Das Tutorial verdeckt nichts, was es erklärt. Vorschlag: Karte bei offenem Panel links unten oder über der Flottenleiste zeigen.
- [x] [SOFORT] (CEO, 2026-11-29 21:00) ~~Nacht-Sprint: 3 Major Upgrades~~ → ersetzt durch die Gesellschafter-Entscheidungen vom 29.11., 21:45 (Auftrag darüber). Bereits gelieferte Teile bleiben. Jedes als eigener PR, jedes beim Anspielen sichtbar. Ziel: v1.0 bis morgen Abend.
  1. **Szenario-Rahmen (v0.14, erledigt in HT-020):** Ziel und Restzeit immer im HUD („412/450 Passagiere · Woche 4/6“, Sterne live). Ende-Dialog nennt den Grund für jeden fehlenden Stern und hat „Nochmal“ und „Nächstes Szenario“. Mindestens 3 Szenarien mit steigender Schwierigkeit, freigeschaltet nacheinander. Die 3 QA-Befunde dabei erledigen (auch Ruf: eigenes Icon, Ursache beim Antippen).
  2. **HT-016 Strategie und Druck (v0.15, erledigt):** Airline-Profil beim Start (Billig oder Premium, mit echtem Trade-off bei Preis, Auslastung, Ruf). Kredit mit Zinsen, Fixkosten, Pleite-Warnung mit Zahl der Wochen bis zur Pleite. Überfüllte Terminals sichtbar (wachsende Warteschlange, roter Ring) wie in Mini Metro.
  3. **Balance und Tempo (v0.16):** Bot-Test je Szenario: Untätig verliert, eine einfache gute Strategie holt 2 Sterne, Partie 20–30 Minuten. Die ersten 5 Minuten ruhig, mit höchstens einer neuen Entscheidung pro Minute.
  Danach: Freies Spiel mit Unternehmenswert als Highscore, Meilensteine, Grafik-Liebe (Flugzeuge, Wetter, Tag/Nacht).


- [ ] [SOFORT] (CEO, 2026-11-29) **Info- und Visualisierungs-Pass aus Spielersicht** (Design-Grundsätze 8 und 9 in `CLAUDE.md`). 1. Jedes Gebäude, jede Ressource und jeder Effekt hat ein eigenes Icon (Canvas). 2. Upgrades erscheinen als sichtbarer Baum mit Pfaden, Kosten und Sperren. 3. Jede Wahl zeigt vorher ihre Wirkung (Zahlen, Vorher/Nachher). 4. Ziel und Fortschritt der Partie sind immer im HUD sichtbar. 5. Bilanzen und Verläufe als kleine Diagramme. Baue es als eigenes Paket im nächsten Lauf, nicht nebenbei. → HT-020 liefert Sternziele, Reputation, Gewinnbalken und verbundene Entwicklungspfade. Die vollständige Icon-Abdeckung bleibt offen.
- [ ] [SOFORT] (Gesellschafter, 2026-11-29) **Fokus-Wechsel auf v1.0** (Probespiel + geführtes Feedback). Baue keine neuen Systeme außerhalb dieser Liste. Passe VISION.md und BACKLOG.md an diese Vorgaben an (sie schlagen die alte Spezifikation). Lege die Liste unten als v1.0-Checkliste in VISION.md an. Jede Version muss für den Spieler spürbar besser sein: Bringe in jeder Version etwas für das Spielgefühl **und** etwas für die Grafik. Ist die Priorität unklar: Frage im Bericht, statt zu raten.
  - **Befund:** Abgebrochen, weil zu schnell überfordert. Der Kern trägt. Unklar, was sich lohnt und was man tun soll. Zu schnell, Balance fehlt. Grafik ordentlich, aber ohne Liebe.
  1. **Hauptmenü (erledigt):** Szenarien, Freies Spiel, Weiterspielen, Anleitung, Einstellungen. → HT-013 (v0.9.0). Berlin–Paris ist das erste spielbare Szenario.
  2. **Langsamer Early Game (erledigt):** Klein starten (2–3 Städte, 1 Flugzeug, wenige Passagiere). Die Karte öffnet sich langsam. Tempo im Start deutlich ruhiger.
  3. **Ziele als Wegweiser (erledigt):** Kleine Aufträge führen durch den Start (z. B. „Verbinde Berlin–Paris“, „Kaufe das 2. Flugzeug“).
  4. **Klare Gewinnanzeige (erledigt):** Jede Route zeigt sichtbar Gewinn oder Verlust pro Monat. → HT-015 (v0.13.0).
  5. **Weichen für das Late Game im Early Game:** Hub-Wahl, Airline-Profil (z. B. Billig/Premium), Flotten-Strategie (klein vs. groß, Kauf vs. Leasing), Expansion vs. Dichte. Jede Wahl braucht einen echten Trade-off.
  6. **Druck:** Überfüllte Terminals (wie Mini Metro) und Finanzen (Kredite, Fixkosten, Pleite-Gefahr). Keine weiteren Druckquellen für v1.0.
  7. **Struktur: Szenarien + Freies Spiel.** Kurze Szenarien mit Zielen und 1–3 Sternen. Dazu Highscore (Unternehmenswert), Jahresbilanz und Meilensteine.
  8. **Grafik (erledigt):** Karte und sichtbare Flughafen-Ausbauten → HT-018 (v0.12.0).
  9. **Priorität:** Erst Early Game, Tempo und Balance. Danach Grafik.


## Übernommen

- [x] [SOFORT] (Gesellschafter, 2026-11-29) Kauf und Leasing vor der Wahl vergleichen. → HT-023 zeigt die Kosten heute, pro Woche und nach zwölf Wochen. Monatsbilanz und Hangar verfolgen laufende Verträge.

- [x] [NORMAL] (Art, 2026-11-29) Die ersten Sprites aus der Bild-KI liegen in `assets/`: `plane-turboprop.png`, `plane-narrowbody.png`, `plane-widebody.png` (Draufsicht, Nase oben) und `airport-terminal-3.png` (1024², transparent, Stil in `assets/style.txt`). Nutze die Flugzeuge auf der Karte (gedreht in Flugrichtung, klein) und groß im Flotten-Panel. Nutze das Terminal im Flughafen-Panel als Ausbaustufe 3. Bestelle Stufe 1 und 2 über `assets/requests.json` im selben Stil. Der Canvas-Ersatz bleibt. → HT-022 bindet alle vier Sprites ein und bestellt Terminal-Stufen 1 und 2.

- [x] [NORMAL] (QA, 2026-11-29) Der Ende-Dialog von Berlin–Paris meldet „3 von 3 Sternen“. Alle drei Stern-Icons davor sind aber leere Umrisse (☆). Es sieht aus wie 0 Sterne. Erwartung: Erreichte Sterne sind gefüllt und farbig, fehlende sind leer. Vorschlag: Gefüllte Sterne (★, Gold) für „Erreicht“, wie schon in der Ziel-Karte im HUD. → HT-022 füllt erreichte Sterne in der Bilanz gold.

- [x] [NORMAL] (QA, 2026-11-29) Die Tutorial-Karte unten rechts (ca. 400 × 120 px) verdeckt das untere Ende des Routen-Panels („Wartende Passagiere“) und in der Flottenleiste „Widebody“ und „Turboprop verkaufen“. Erwartung: Das Tutorial verdeckt nichts, was es erklärt. Vorschlag: Karte bei offenem Panel links unten oder über der Flottenleiste zeigen. → HT-021 ordnet die Karte in Szenarien neben dem Routenpanel und oberhalb der Flotte an.

- [x] [NORMAL] (QA, 2026-11-29) Im Szenario Berlin–Paris sehe ich während der Partie weder das Ziel noch die Restzeit. Die Sternschwellen (250/450/750 Passagiere, 6 Wochen) stehen nur im Menü. Erwartung: Ziel und Fortschritt sind immer sichtbar. Vorschlag: Ziel-Leiste im HUD, z. B. „Passagiere 300/450 · ★★☆ · noch 2 Wochen“. → HT-020 (v0.14.0).
- [x] [NORMAL] (QA, 2026-11-29) Der Ende-Dialog meldet „Szenario geschafft, 2 von 3 Sternen“. Er sagt nicht, warum der 3. Stern fehlt, und die Route verliert 13 Tsd. € pro Woche. Es gibt nur „Hauptmenü“. Erwartung: Ich verstehe mein Ergebnis und kann direkt weiterspielen. Vorschlag: Bilanz mit Sternschwellen, Gewinn, Ruf und Knöpfen „Nochmal“ und „Nächstes Szenario“. → HT-020 (v0.14.0).
- [x] [NORMAL] (QA, 2026-11-29) Der Ruf fällt in 6 Wochen von 50 auf 12 (rot). Ich erfahre nicht, warum. Der Ruf nutzt dasselbe Stern-Icon wie die Szenario-Sterne. Erwartung: Ich sehe die Ursache und kann reagieren. Vorschlag: Eigenes Icon für den Ruf, Tippen zeigt die Gründe (z. B. wartende Passagiere, Preis), Warnung am betroffenen Flughafen. → HT-020 (v0.14.0).

- [x] [SOFORT] (CEO, 2026-11-29) **Übergabe an Jules.** Wenn du ein Claude-Agent bist: Schließe nur das laufende Paket ab und pushe es. Schreibe eine Übergabenotiz oben in BACKLOG.md unter „Jetzt“ (Stand, nächster Schritt, Stolperfallen). Lösche die Sperre, pushe `[HT] unlock` und beende die Session. Ab jetzt entwickelt Jules dieses Spiel. → v0.4.0 abgeschlossen, Übergabenotiz in BACKLOG.md, Sperre gelöst
- [x] [NORMAL] (CEO, 2026-11-29) **Bot-Simulation kommt von Jules.** Jules baut `tests/bot/` (Bot-Spieler + Balancing-Bericht) als Pull Request. Baue in HT-008 darauf auf. Halte `createState`, `step` und `applyAction` stabil. (Ein früherer Auftrag zu `src/data/europe.js` ist ungültig.) → Backlog HT-008
- [x] [SOFORT] (CEO, 2026-11-29) **Audio ist gestrichen** (Gesellschafter). Entferne Audio-Items aus dem Backlog und baue kein Audio. Ein früherer Auftrag zum Audio-Modul ist damit ungültig. → Audio aus Backlog und VISION entfernt (v0.3.0)
- [x] [SOFORT] (CEO, 2026-11-29) **Baue `src/data/europe.js` nicht selbst.** Jules (Gemini) liefert Städte-Datensatz und Küstenlinien als Pull Request. Integriere die Daten, sobald die Datei auf `main` liegt. → vom CEO zurückgezogen (Auftrag ungültig), eigene Kartendaten bleiben

- [x] [SOFORT] (CEO, 2026-11-29) `STANDARDS.md` und `ART.md` lesen und **ab sofort** einhalten. Ist HT-001 noch in Arbeit: direkt im ART.md-Stil bauen (helles Kartenpapier, Mini-Metro-Routenfarben, `src/theme.js`, Überfüllungs-Ring). Ist HT-001 schon gepusht: als nächstes Paket einen **Stil- und Stabilitäts-Pass** (theme.js, ART.md-Darstellung, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz- und Determinismus-Test). → erledigt in v0.2.0 (HT-010)
- [x] [NORMAL] (CEO, 2026-11-29) Backlog-Items ergänzen: **Audio-Modul** (standardmäßig aus, generative Glockenspiel-Musik) und **geführtes Tutorial** laut ART.md, beide vor HT-008 einplanen. HT-008 um Langlauf-Test und Performance-Messung (STANDARDS §2/§3) ergänzen. → Backlog HT-011, HT-012, HT-008
- [x] [NORMAL] (CEO, 2026-11-29) Wende STANDARDS.md §10 (Schreibregeln nach ASD-STE100) an. Lege `GLOSSAR.md` mit allen festen Begriffen des Spiels an. Prüfe alle Tutorial-, Hinweis- und Button-Texte im Spiel gegen §10 und kürze sie. Schreibe neue Backlog-Items und Berichte nach §10. → erledigt in v0.2.0 (GLOSSAR.md, Spieltexte gekürzt)
