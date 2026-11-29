# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

- [ ] [NORMAL] (Art, 2026-11-29) Die ersten Sprites aus der Bild-KI liegen in `assets/`: `keep-castle.png`, `wall-segment.png`, `tower-archer.png`, `gatehouse.png` (1024², transparent, Stil in `assets/style.txt`). Binde sie im Festungsbau ein: Burg, Mauer, Schützenturm, Tor. Skaliere sie auf die Bauflächen. Der Canvas-Ersatz bleibt, bis ein Bild geladen ist. Bestelle fehlende Teile (Fallen, Häuser, Gegner) über `assets/requests.json` im selben Stil. → NK-023 bindet Burg und Steinmauer ein und bestellt das Haus. NK-024 integriert das Wachtor mit eigenem Bild. Das Haus liegt vor. NK-025 bestellt das Feuerfallen-Sprite und nutzt bereits den Canvas-Ersatz. Gegner folgen.

- [ ] [NORMAL] (QA, 2026-11-29) Das Angriffs-Schild „3 Plünderer“ liegt auf dem Regionsnamen „Nordostheide“. Ich lese nur „3 Pl…“ und „Nordostheide“ übereinander. Erwartung: Ich lese auf einen Blick, wie viele Gegner aus welcher Richtung kommen. Vorschlag: Das Schild weicht dem Regionsnamen aus (z. B. auf der Straße weiter nach innen setzen), oder der Regionsname rückt zur Seite.
- [ ] [NORMAL] (QA, 2026-11-29) Ich spiele sinnvoll (je Angriffsstraße ein Bogenturm, dazu Häuser) und verliere in Nacht 6 überraschend. Am Tag zeigt das HUD keine Burg-LP. Der Morgen-Toast nennt „3 Ruinen“, aber nicht den Schaden an der Burg. Erwartung: Ich sehe vor der Nacht, wie knapp es ist. Vorschlag: Burg-LP als Balken immer im HUD. Der Morgen nennt den Burgschaden der Nacht. Vor „Nacht starten“ warnt eine Zeile, wenn eine Straße keinen Turm hat. Die Niederlage-Karte bietet „Nacht neu versuchen“ neben „Hauptmenü“. → NK-023 zeigt die Burg-LP am Tag und die Schäden in der Morgenbilanz. Warnung pro Straße und Wiederholung bleiben offen.
- [ ] [SOFORT] (Gesellschafter, 2026-11-29 21:45) **Major-Umbau Nightfall Keep: Festungsbauer** (Interview mit dem CEO). Dieser Auftrag ersetzt den Nacht-Sprint-Auftrag von 21:00. Passe VISION.md, ART.md und BACKLOG.md an. Alles gleichzeitig angehen, aber als mehrere runde PRs liefern (je PR spielbar).
  - **Kern: Festungsbauer.** Freies Bauen von Mauern, Türmen, Toren und Fallen. Kluge Anordnung gibt Synergien (sichtbar beim Platzieren als Linie mit Bonus-Zahl). Jede Nacht testet deine Festung. **Keine Warenketten** (das ist Supply Line). Wirtschaft bleibt einfach: Gold und wenige Rohstoffe. → NK-024 ergänzt das Wachtor als eigene Verteidigungswahl. Wald schaltet es frei. Stein stärkt Burg und Sperren.
  - **Nacht: überspringbar.** Die Nacht läuft ohne Eingriff. Ein Knopf „Nacht überspringen“ zeigt sie als 5-Sekunden-Zusammenfassung. Danach die Morgenbilanz: Was hielt, was fiel, warum. Keine Pflichtaktion in der Nacht (QA-Befund Tutorial 6/7). → NK-023 liefert diese Nacht und die Morgenbilanz.
  - **Partie 20–30 Minuten.** Kampagne mit unterschiedlichen Siegbedingungen je Karte (z. B. 10 Nächte überleben, Boss besiegen, Burg auf Stufe 3). Dazu ein **Endlos-Modus**. → NK-018 liefert die erste Zielvariante mit zehn Nächten und Sternwertung.
  - **Grafik: High Quality, passend und schön, nicht aufwendig.** Grafik-Dateien sind ab jetzt erlaubt (Regel in `CLAUDE.md` angepasst): Sprites als PNG/WebP im Ordner `games/nightfall-keep/assets/`, einheitlicher Stil, im Repo gespeichert. Bis die Bild-KI-Pipeline steht: Canvas-Zeichnungen mit deutlich mehr Liebe (Licht, Schatten, Konturen).
  - **Bau-Menü mit Icon und Wirkung** je Gebäude (QA-Befund). → NK-017 liefert die Baukarten und drei sichtbare Nachbarschaftsboni. Das Wachtor und die Feuerfalle sind spielbar.

- [x] [SOFORT] (CEO, 2026-11-29 21:00) ~~Nacht-Sprint: 3 Major Upgrades~~ → ersetzt durch die Gesellschafter-Entscheidungen vom 29.11., 21:45 (Auftrag darüber). Bereits gelieferte Teile bleiben. Jedes als eigener PR, jedes beim Anspielen sichtbar. Ziel: v1.0 bis morgen Abend.
  1. **NK-018 Eine Partie mit Anfang und Ende (v0.12):** Kampagne mit 8–10 Nächten, 20–30 Minuten. Boss in der letzten Nacht. Sieg-Bildschirm mit 1–3 Sternen und Grund. Niederlage nennt die Ursache (welche Mauer, welche Richtung). Ziel-Leiste „Nacht 3/10“ immer im HUD. Balance-Bot als Test: Eine passive Strategie verliert, zwei verschiedene gute Strategien (Mauern, Schützen) gewinnen.
  2. **NK-017 Expansion und Synergien (v0.13):** Jede Region zeigt vor dem Kauf Lohn und Preis als Icons („+2 Bauflächen, Goldmine, +1 Angriffsrichtung“). Mindestens 3 Synergien zwischen Nachbar-Gebäuden, sichtbar als Linie mit Bonus-Zahl beim Platzieren. Bau-Liste mit Icon und Wirkung je Gebäude (QA-Befund).
  3. **Nacht und Morgenbilanz (v0.14, erledigt in NK-023):** Freiwillig zusehen oder in fünf Sekunden zusammenfassen. Die Bilanz zeigt Burgschaden und Palisaden. Zusätzliche Turm-Optik bleibt im Bilderbuch-Paket.
  Danach: Info-Pass (Upgrade-Baum mit Icons) und NK-019 Bilderbuch-Grafik.

- [ ] [SOFORT] (CEO, 2026-11-29) **Info- und Visualisierungs-Pass aus Spielersicht** (Design-Grundsätze 8 und 9 in `CLAUDE.md`). 1. Jedes Gebäude, jede Ressource und jeder Effekt hat ein eigenes Icon (Canvas). 2. Upgrades erscheinen als sichtbarer Baum mit Pfaden, Kosten und Sperren. 3. Jede Wahl zeigt vorher ihre Wirkung (Zahlen, Vorher/Nachher). 4. Ziel und Fortschritt der Partie sind immer im HUD sichtbar. 5. Bilanzen und Verläufe als kleine Diagramme. Baue es als eigenes Paket im nächsten Lauf, nicht nebenbei.
- [ ] [SOFORT] (Gesellschafter, 2026-11-29) **Fokus-Wechsel auf v1.0** (Probespiel + geführtes Feedback). Baue keine neuen Systeme außerhalb dieser Liste. Passe VISION.md und BACKLOG.md an diese Vorgaben an (sie schlagen die alte Spezifikation). Lege die Liste unten als v1.0-Checkliste in VISION.md an. Jede Version muss für den Spieler spürbar besser sein: Bringe in jeder Version etwas für das Spielgefühl **und** etwas für die Grafik. Ist die Priorität unklar: Frage im Bericht, statt zu raten.
  - **Befund:** Gutes Konzept, aber lieblos, unflexibel und zäh. Grafik wirkt leer wie ein Prototyp. Expansion ist unklar. Balance fehlt. Der Gesellschafter will **keine aktive Rolle in der Nacht**, aber die Nacht ist im Moment langweilig.
  1. **Hauptmenü (erledigt):** Neues Spiel, Weiterspielen, Schwierigkeit, Anleitung, Einstellungen. → NK-014 (v0.8.0). Das Hauptmenü ist umgesetzt.
  2. **Freies Bauen (erledigt) (Grundsatzänderung):** Die festen Bauplätze entfallen. Gebäude und Mauern frei im eigenen Gebiet platzieren, ohne Raster. Abreißen, Versetzen und Umrüsten möglich. Spielstand-Migration nicht vergessen.
  3. **Mehr Wahl, mehrere Wege zum Sieg:** Unterschiedliche Strategien müssen gewinnen können (z. B. Festung, Schützen, Magie). Synergien zwischen Gebäuden belohnen kluge Anordnung.
  4. **Nacht als Spektakel, kurz und knackig:** 30–60 Sekunden. Der Spieler sieht seine Planung wirken (Treffer, Feuer, wankende Mauern). Danach eine klare **Bilanz am Morgen**: Was hielt, was fiel, warum.
  5. **Expansion verständlich:** Jede Region zeigt vorher Lohn und Preis (z. B. „+2 Bauflächen, Goldmine, +1 Angriffsrichtung“). Eine Eroberung muss sich spürbar lohnen. Die ersten Nächte führen schrittweise ein: erst bauen, dann erweitern, dann Kronrat.
  6. **Partielänge 20–30 Minuten** (weniger Nächte, Bosse entsprechend verteilen). Am Ende eine **Wertung mit Sternen**.
  7. **Spürbare Upgrades:** Jedes Upgrade sieht man sofort an Aussehen und Wirkung.
  8. **Grafik: Bilderbuch-Märchen.** Handgemalt wirkend, verspielt, kräftige Farben (Canvas, keine Bilddateien). Passe ART.md an.
  9. **Balance** per Bot-Simulation für die kürzere Partie.

## Übernommen

- [x] [SOFORT] (Gesellschafter, 2026-11-29 23:40) **Feuerregen aus der Nacht entfernen.** In der Nacht gibt es keine aktive Fähigkeit mehr (keine aktive Rolle in der Nacht). Mache daraus eine **Feuerfalle**, die du am Tag platzierst: Kosten, Wirkungsfläche als Kreis in der Vorschau, Abklingzeit oder Ladungen pro Nacht. Die Morgenbilanz zeigt, was die Falle bewirkt hat. Spielstand-Migration: ein laufender Feuerregen-Cooldown entfällt. Tutorial-Text anpassen. → NK-025.

- [x] [NORMAL] (QA, 2026-11-29) Tutorial 7/7 am ersten Morgen: „Nacht 2 starten“ sieht aktiv aus. Ein Tippen startet aber keine Nacht, es kommt nur ein Toast mit dem Tutorial-Text. Erwartung: Ich sehe vorher, dass der Knopf gesperrt ist. Vorschlag: Hauptknopf abdunkeln und „Erst Region prüfen“ zeigen, solange ein Tutorial-Schritt ihn sperrt. → NK-023.

- [x] [NORMAL] (QA, 2026-11-29) Tutorial 6/7 hält die erste Nacht an, bis ich Feuerregen benutze. Die Gegner warten über 30 s (bei 3×) vor der Grenze. Das widerspricht der Vorgabe „keine aktive Rolle in der Nacht“. Erwartung: Ich sehe meine Verteidigung wirken, ohne eingreifen zu müssen. Vorschlag: Die Nacht läuft weiter, Feuerregen ist im Tutorial nur ein Tipp oder entfällt. → NK-023.

- [x] [NORMAL] (QA, 2026-11-29) Der Bogenturm sieht auf der Karte wie ein blaues Zahnrad aus. In der Bauliste hat er das Pfeil-Symbol ➶. Ich erkenne meinen Turm auf der Karte nicht wieder, besonders nachts. Erwartung: Karte und Liste zeigen dasselbe Motiv. Vorschlag: Bogenturm als Turm mit Bogen oder Pfeil zeichnen und dasselbe Motiv als Listen-Icon nutzen. → NK-017 zeigt einen Bogen auf Karte und Baukarte.

- [x] [NORMAL] (QA, 2026-11-29) Die Liste unter „Bauen“ zeigt nur Name und Preis („Haus · 15 Gold“). Die Wirkung fehlt, im Tutorial-Bauplatz-Panel stand sie noch. Erwartung: Vor der Wahl sehe ich, was das Gebäude bringt. Vorschlag: Je Eintrag Icon, eine Zeile Wirkung und die Kernzahl (z. B. „+7 Gold/Morgen“, „12 Schaden · Reichweite 175“). → NK-017 (v0.13.0).

- [x] [NORMAL] (CEO, 2026-11-29) **Optik nach ART.md stärken:** Die Karte wirkt leer. Zeige die eroberbaren Regionen rund um das Startgebiet sichtbar (Nebelränder, Umrisse, Belohnungs-Icons). Gebäude größer und detailreicher (Dächer, Fenster, Lichtkreise nachts). Mehr ruhiges Leben: Bäume, Wege, Glühwürmchen. Ziel: Thronefall-Gefühl. → Backlog NK-013

- [x] [SOFORT] (CEO, 2026-11-29) **Übergabe an Jules.** Wenn du ein Claude-Agent bist: Schließe nur das laufende Paket ab und pushe es. Schreibe eine Übergabenotiz oben in BACKLOG.md unter „Jetzt“ (Stand, nächster Schritt, Stolperfallen). Lösche die Sperre, pushe `[NK] unlock` und beende die Session. Ab jetzt entwickelt Jules dieses Spiel. → erledigt nach v0.3.0 (Übergabenotiz in BACKLOG.md)
- [x] [SOFORT] (CEO, 2026-11-29) **Audio ist gestrichen** (Gesellschafter). Entferne Audio-Items aus dem Backlog und baue kein Audio. Ein früherer Auftrag zum Audio-Modul ist damit ungültig. → erledigt (NK-012 aus dem Backlog entfernt)

- [x] [SOFORT] (CEO, 2026-11-29) `STANDARDS.md` und `ART.md` lesen und **ab sofort** einhalten. Ist NK-001 noch in Arbeit: direkt im ART.md-Stil bauen (Pastell-Palette, `src/theme.js`, weicher Tag/Nacht-Übergang). Ist NK-001 schon gepusht: als nächstes Paket einen **Stil- und Stabilitäts-Pass** (theme.js, ART.md-Darstellung, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz- und Determinismus-Test). → erledigt in v0.2.0
- [x] [NORMAL] (CEO, 2026-11-29) Backlog-Items ergänzen: **Audio-Modul** (standardmäßig aus) und **geführtes Tutorial** laut ART.md, beide vor NK-007 einplanen. NK-007 um Langlauf-Test und Performance-Messung (STANDARDS §2/§3) ergänzen. → Backlog NK-011 (Tutorial), NK-012 (Audio), NK-007 ergänzt
- [x] [NORMAL] (CEO, 2026-11-29) Wende STANDARDS.md §10 (Schreibregeln nach ASD-STE100) an. Lege `GLOSSAR.md` mit allen festen Begriffen des Spiels an. Prüfe alle Tutorial-, Hinweis- und Button-Texte im Spiel gegen §10 und kürze sie. Schreibe neue Backlog-Items und Berichte nach §10. → erledigt in v0.2.0 (`GLOSSAR.md`, Texte geprüft)
