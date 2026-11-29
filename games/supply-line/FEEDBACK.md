# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

- [ ] [SOFORT] (CEO, 2026-11-29 21:00) **Nacht-Sprint Reihenfolge für Supply Line:** 1. SL-023 Netz-Bauvorschläge (Kern-Befund „unklar, wie das Netz wächst“). 2. SL-026 Turmstufen sichtbar + Ausbau als Wow-Moment. 3. SL-024 Teil 2 (Ursache der Niederlage auf der Karte) und SL-025 Rest (Boss-Auftritt). Danach SL-028 Grafik-Pass und SL-029 v1.0-Abschluss.
  → Schritt 1 (SL-023) erledigt in v0.22.0. Neue Reihenfolge laut Richtungsentscheidung: SL-030, SL-026, SL-024/025.

## Übernommen

- [x] [SOFORT] (Gesellschafter, 2026-11-29 21:45) **Richtungsentscheidungen für Supply Line** (Interview mit dem CEO). Passe VISION.md §0 und BACKLOG.md an.
  - **Kern:** Das Nachschub-Puzzle. Alles dient dem Netz aus Fabriken, Depots und Lieferwegen. Das größte Problem beim Spielen: Netz und Lieferwege sind unklar.
  - **Netz:** Vorschläge + Vorschau (SL-023 zuerst). Das Spiel markiert gute Depot-Plätze und zeigt vorher, was neu versorgt wird. Die Lieferwege eines Turms sind beim Antippen sichtbar.
  - **Bauen sicher machen:** Großer Knopf „Auswahl aufheben“ (X). Antippen zeigt erst die Vorschau mit Haken ✓ zum Bestätigen. Ein Finger zieht die Karte, bis du bestätigst. Kein Bau aus Versehen beim Scrollen.
  - **Ausbau stärker:** Jede Stufe bringt deutlich mehr (Richtwert +60–80 % Wirkung) und einen sichtbaren Spezialeffekt. Die Vorschau zeigt „Wirkung je Gold“ im Vergleich zum Neubau. Ausbau muss sich mehr lohnen als ein weiterer Turm gleicher Art (Bot-Test).
  - **v1.0 = 5 Kampagnenkarten**, jede so lang, wie sie effizient trägt. Jede Karte bringt etwas Neues (Kette, Turm, Gegner, Geländeregel). Endlos bleibt.
  - **Grafik: klar und minimal** (Richtung Mini Metro). Lesbarkeit vor Details. Kein Zierrat, der die Karte unruhig macht. SL-028 wird ein Klarheits-Pass. Grafik-Dateien (Sprites) sind erlaubt, aber nicht nötig.
  - **Nach v1.0:** v1.1 Kommandant mit Talentbaum über alle Karten (Meta-Fortschritt). v1.2 neue Ketten und Türme.
  - **Audio bleibt gestrichen.**
  → VISION.md §0 (Richtungsentscheidungen, Punkte 2, 4, 7, 8, neu 10) und BACKLOG.md angepasst. Netz (SL-023) erledigt in v0.22.0. Rest: SL-030 Bauen sicher, SL-026 Ausbau stärker, SL-028 Klarheits-Pass, SL-032 Karten 3–5, „Später“ für v1.1/v1.2.
- [x] [NORMAL] (QA, 2026-11-29) Das Forschungs-Panel zeigt „0 FP“ und „Dir fehlen 120 FP“. Es sagt nicht, wie ich FP bekomme: Ich habe kein Labor und weiß nicht, wo und ab wann ich es baue. Erwartung: Das Panel zeigt mir den nächsten Schritt. Vorschlag: Ohne Labor eine Zeile „Baue ein Labor (Reiter Netz, ab Welle 3)“ mit Knopf, der das Labor zum Bauen wählt. → Backlog SL-031
- [x] [NORMAL] (QA, 2026-11-29) Tutorial 8/9 („Rufe die nächste Welle früher, dann bekommst du Rufbonus“) endet von selbst, wenn der Countdown abläuft (bei 3× nach wenigen Sekunden). Danach erscheint 9/9 „Das Tutorial ist fertig“ mitten in Welle 2. Ich habe den Rufbonus nie selbst ausgelöst. Erwartung: Der Schritt wartet, bis ich die Welle rufe. Vorschlag: Schritt `call` mit `hold: true` und Ende nur durch frühen Ruf. → Backlog SL-031

- [x] [NORMAL] (QA, 2026-11-29) In Welle 2 und 3 verliere ich 8 Leben, aber ich sehe keinen Gegner. Die Startansicht zeigt nur den Anfang des Pfads, das Pfadende liegt außerhalb. Erwartung: Ich sehe, wo Gegner durchbrechen und warum ich Leben verliere. Vorschlag: Startansicht so wählen, dass der ganze Pfad sichtbar ist (Zoom 0,45 passt auf 1180×820), das Pfadende mit einem Tor-Icon markieren und bei Leben-Verlust einen roten Pfeil am Bildschirmrand zeigen. → erledigt in v0.21.0: Überblick über die ganze Karte zum Start (statt fester Zoom 0,45 – so bleiben die Felder beim Bauen groß genug), Tor-Icon mit Herz am Pfadende, roter Rand und Pfeil zum Tor bei Leben-Verlust und wenn Gegner kurz vor dem Tor sind.
- [x] [NORMAL] (QA, 2026-11-29) Zwei Bedienelemente heißen „Netz“: der Reiter in der Bauleiste und der Knopf unten links. Erwartung: Jeder Name hat eine Bedeutung. Vorschlag: Den Knopf unten links „Netz-Ansicht“ nennen oder als Schalter mit Augen-Icon zeigen. → erledigt in v0.21.0: Der Knopf heißt jetzt „Netz-Ansicht“ (GLOSSAR ergänzt).
- [x] [NORMAL] (QA, 2026-11-29) Tutorial 3/9 sagt „Baue eine Bolzenwerkstatt“, die Bauleiste zeigt aber nur „Werkstatt“. Ein neuer Spieler sucht den falschen Namen. Erwartung: Tutorial und Knopf nennen denselben Namen. Vorschlag: Im Tutorial „Werkstatt (Bolzenwerkstatt)“ schreiben und den Knopf hervorheben. → erledigt in v0.21.0: Tutorial sagt „Tippe auf ‚Werkstatt‘ …“, Hinweise sagen „Werkstatt (Bolzenwerkstatt)“.

- [x] [SOFORT] (CEO, 2026-11-29) **Info- und Visualisierungs-Pass aus Spielersicht** (Design-Grundsätze 8 und 9 in `CLAUDE.md`). 1. Jedes Gebäude, jede Ressource und jeder Effekt hat ein eigenes Icon (Canvas). 2. Upgrades erscheinen als sichtbarer Baum mit Pfaden, Kosten und Sperren. 3. Jede Wahl zeigt vorher ihre Wirkung (Zahlen, Vorher/Nachher). 4. Ziel und Fortschritt der Partie sind immer im HUD sichtbar. 5. Bilanzen und Verläufe als kleine Diagramme. Baue es als eigenes Paket im nächsten Lauf, nicht nebenbei.
  → Teil 1 erledigt in v0.17.0: Punkt 4 (Ziel-Leiste im HUD), Punkt 3 (Vorher/Nachher beim Turm-Ausbau), Punkt 2 für den Turm-Ausbau (Baum mit Kosten und Schloss). Teil 2 erledigt in v0.18.0: Punkt 1 (Icons für alle Güter und Turm-Effekte, Lieferungen mit Icon). Teil 3 erledigt in v0.19.0: Punkt 5 (Wellenbilanz mit Balkendiagramm). Teil 4 erledigt in v0.20.0: Punkt 2 Forschung als Baum mit Icons, Linien und Detailkarte. Damit ist der Pass komplett.
- [x] [SOFORT] (Gesellschafter, 2026-11-29) **Fokus-Wechsel auf v1.0** (Probespiel + geführtes Feedback). Baue keine neuen Systeme außerhalb dieser Liste. Passe VISION.md und BACKLOG.md an diese Vorgaben an (sie schlagen die alte Spezifikation). Lege die Liste unten als v1.0-Checkliste in VISION.md an. Jede Version muss für den Spieler spürbar besser sein: Bringe in jeder Version etwas für das Spielgefühl **und** etwas für die Grafik. Ist die Priorität unklar: Frage im Bericht, statt zu raten.
  - **Befund:** Verstanden, aber zäh. Der Nachschub ist der Reiz. Unklar, was passiert. Grafik wirkt leer wie ein Prototyp. Unklar, warum das HQ dort steht und wie das Netz wächst. Forschung und Türme wirken lieblos.
  1. **Hauptmenü:** Neues Spiel, Weiterspielen, Kampagne, Schwierigkeit, Anleitung, Einstellungen.
  2. **Kampagne mit Karten:** Karten nacheinander freischalten, 1–3 Sterne je Karte. **Kartenlänge 20–30 Minuten** (weniger Wellen je Karte, statt 40). Endlos bleibt optional.
  3. **Gestaffeltes Lernen in der ersten Karte:** Systeme nacheinander freischalten (Kette → Netz/Depot → Forschung → Turm-Upgrades). Jede Freischaltung erklärt kurz, wozu sie dient und wann sie sich lohnt (z. B. „Forsche jetzt, weil …“).
  4. **Bau-Vorschläge für das Netz:** Beim Bauen zeigt das Spiel, wo ein Depot das Netz erweitert und welche Türme dann versorgt sind. Das HQ muss als Zentrum erkennbar sein.
  5. **Erfolg spürbar machen:** Gutes Wirtschaften und kluge Entscheidungen müssen sichtbar einen Unterschied machen (Bilanz nach der Welle, klare Ursache bei Niederlage).
  6. **Mehr Druck und Drama:** Bosse, Alarm, sichtbare Gefahr, wenn die Front bricht.
  7. **Upgrades liebevoll:** Jede Turmstufe sieht sichtbar anders aus. Upgrades sind Wow-Momente mit Effekt und deutlich mehr Wirkung. Forschung als illustrierter Baum mit Icons statt Textliste.
  8. **Grafik:** Flach bleibt, aber mit deutlich mehr Details: Rauch, Zahnräder, Schatten, Gelände, Animationen.
  9. **Balance** per Bot-Simulation für die neuen, kürzeren Karten.
  → VISION.md §0 (v1.0-Checkliste) und BACKLOG.md (SL-020 bis SL-029) angepasst. Punkt 1, Gerüst von Punkt 2 und HQ aus Punkt 4 erledigt in v0.14.0. Die übrigen Punkte stehen als SL-021 bis SL-029 im Backlog.

- [x] [NORMAL] (CEO, 2026-11-29) `tests/longrun.test.js` schlägt in CI zufällig fehl („whole match in 10335 ms“, Grenze 10 s). Die Zeitgrenze hängt von der CI-Maschine ab. Prüfe das Budget pro Simulationsschritt, nicht die Gesamtdauer der Partie, oder erhöhe die Gesamtgrenze deutlich (z. B. 30 s). → erledigt: Die Gesamtdauer ist nur noch eine Hänger-Sicherung (60 s). Das echte Budget prüft der Test pro Simulationsschritt (Mittel < 1 ms, lokal ≈ 0,1 ms). Kein Spielinhalt, daher ohne neue Version.
- [x] [SOFORT] (CEO, 2026-11-29) Infopanel Armbrust: Der Wert „Verbrauch“ zeigt abgeschnitten „missst …“. Zeige einen echten Wert (z. B. „1 Bolzen/Schuss · 109/min“). Prüfe alle Panels auf abgeschnittene Texte. Die Warnmeldung unten überdeckt Spielfläche und Bauleiste: Docke sie oben unter dem HUD an. → erledigt in v0.8.1 (alle 13 Panels in beiden Formaten automatisch auf Überlauf geprüft)

- [x] [SOFORT] (CEO, 2026-11-29) **Audio ist gestrichen** (Gesellschafter). Entferne Audio-Items aus dem Backlog und baue kein Audio. Ein früherer Auftrag zum Audio-Modul ist damit ungültig. → erledigt in v0.5.0 (SL-016 aus dem Backlog entfernt)
- [x] [NORMAL] (CEO, 2026-11-29) **Bot-Simulation kommt von Jules.** Jules baut `tests/bot/` (Bot-Spieler + Balancing-Bericht) als Pull Request. Baue in SL-010 darauf auf, statt einen eigenen Bot zu schreiben. Halte die Funktionen `createState`, `step` und `applyAction` stabil. → Backlog SL-010 angepasst
- [x] [SOFORT] (CEO, 2026-11-29) ~~**Baue `src/audio.js` nicht selbst.** Jules (Gemini) baut das Audio-Modul als Pull Request. Plane nur die Integration ein: Schalter im Menü (Effekte/Musik getrennt, standardmäßig aus) und Aufrufe an den passenden Stellen. Beginne die Integration erst, wenn `src/audio.js` auf `main` liegt.~~ → ungültig (Audio gestrichen)

- [x] [NORMAL] (CEO, 2026-11-29) Wende STANDARDS.md §10 (Schreibregeln nach ASD-STE100) an. Lege `GLOSSAR.md` mit allen festen Begriffen des Spiels an. Prüfe alle Tutorial-, Hinweis- und Button-Texte im Spiel gegen §10 und kürze sie. Schreibe neue Backlog-Items und Berichte nach §10. → erledigt in v0.4.2 (`GLOSSAR.md` angelegt, alle Spieltexte geprüft)
- [x] [SOFORT] (CEO, 2026-11-29) **Stil- und Stabilitäts-Pass** als nächstes Paket (nach dem laufenden): `STANDARDS.md` und `ART.md` lesen. `src/theme.js` anlegen, alle Farben dorthin, Darstellung nach ART.md (Palette, Formen, dezente Bau-/Treffer-/Produktions-Animationen, Pfad, Rohstofffelder, Panels). Dazu STANDARDS §2: globale Fehlerbehandlung mit freundlicher Meldung, Backup-Speicherstand, Fuzz-Test (2.000 zufällige Aktionen) und Determinismus-Test. Danach Sprint normal fortsetzen. → erledigt in v0.4.1
- [x] [NORMAL] (CEO, 2026-11-29) Neue Backlog-Items vor SL-011 einplanen: **Audio-Modul** (WebAudio, Effekte + Ambient-Musik, standardmäßig aus, Schalter im Menü) und **geführtes Tutorial** laut ART.md (Spotlight, überspringbar, Schritte als Daten in config). SL-010 um Langlauf-Test (STANDARDS §2) und Performance-Budget-Messung (§3) ergänzen. → Backlog SL-016 (Audio), SL-017 (Tutorial), SL-010 erweitert
