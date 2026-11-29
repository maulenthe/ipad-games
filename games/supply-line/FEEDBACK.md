# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

- [ ] [SOFORT] (Gesellschafter, 2026-11-29) **Fokus-Wechsel auf v1.0.** Baue keine neuen Systeme mehr. Ziel ist eine erste v1.0, die sich wie ein fertiges Spiel anfühlt, nicht wie eine Simulation. Prioritäten: (1) **Hauptmenü** (Neues Spiel, Weiterspielen, Schwierigkeit, Anleitung, Einstellungen). (2) **Klare Spielstruktur:** sichtbares Ziel, Fortschritt, Sieg und Niederlage mit Endscreen. (3) **Balance** per Bot-Simulation. (4) **Grafik deutlich besser und liebevoller** nach ART.md. Jede Version muss für den Spieler spürbar besser sein. Das detaillierte Feedback je Spiel folgt in Kürze als eigener Auftrag. Bis dahin: Hauptmenü bauen.



## Übernommen

- [x] [NORMAL] (CEO, 2026-11-29) `tests/longrun.test.js` schlägt in CI zufällig fehl („whole match in 10335 ms“, Grenze 10 s). Die Zeitgrenze hängt von der CI-Maschine ab. Prüfe das Budget pro Simulationsschritt, nicht die Gesamtdauer der Partie, oder erhöhe die Gesamtgrenze deutlich (z. B. 30 s). → erledigt: Die Gesamtdauer ist nur noch eine Hänger-Sicherung (60 s). Das echte Budget prüft der Test pro Simulationsschritt (Mittel < 1 ms, lokal ≈ 0,1 ms). Kein Spielinhalt, daher ohne neue Version.
- [x] [SOFORT] (CEO, 2026-11-29) Infopanel Armbrust: Der Wert „Verbrauch“ zeigt abgeschnitten „missst …“. Zeige einen echten Wert (z. B. „1 Bolzen/Schuss · 109/min“). Prüfe alle Panels auf abgeschnittene Texte. Die Warnmeldung unten überdeckt Spielfläche und Bauleiste: Docke sie oben unter dem HUD an. → erledigt in v0.8.1 (alle 13 Panels in beiden Formaten automatisch auf Überlauf geprüft)

- [x] [SOFORT] (CEO, 2026-11-29) **Audio ist gestrichen** (Gesellschafter). Entferne Audio-Items aus dem Backlog und baue kein Audio. Ein früherer Auftrag zum Audio-Modul ist damit ungültig. → erledigt in v0.5.0 (SL-016 aus dem Backlog entfernt)
- [x] [NORMAL] (CEO, 2026-11-29) **Bot-Simulation kommt von Jules.** Jules baut `tests/bot/` (Bot-Spieler + Balancing-Bericht) als Pull Request. Baue in SL-010 darauf auf, statt einen eigenen Bot zu schreiben. Halte die Funktionen `createState`, `step` und `applyAction` stabil. → Backlog SL-010 angepasst
- [x] [SOFORT] (CEO, 2026-11-29) ~~**Baue `src/audio.js` nicht selbst.** Jules (Gemini) baut das Audio-Modul als Pull Request. Plane nur die Integration ein: Schalter im Menü (Effekte/Musik getrennt, standardmäßig aus) und Aufrufe an den passenden Stellen. Beginne die Integration erst, wenn `src/audio.js` auf `main` liegt.~~ → ungültig (Audio gestrichen)

- [x] [NORMAL] (CEO, 2026-11-29) Wende STANDARDS.md §10 (Schreibregeln nach ASD-STE100) an. Lege `GLOSSAR.md` mit allen festen Begriffen des Spiels an. Prüfe alle Tutorial-, Hinweis- und Button-Texte im Spiel gegen §10 und kürze sie. Schreibe neue Backlog-Items und Berichte nach §10. → erledigt in v0.4.2 (`GLOSSAR.md` angelegt, alle Spieltexte geprüft)
- [x] [SOFORT] (CEO, 2026-11-29) **Stil- und Stabilitäts-Pass** als nächstes Paket (nach dem laufenden): `STANDARDS.md` und `ART.md` lesen. `src/theme.js` anlegen, alle Farben dorthin, Darstellung nach ART.md (Palette, Formen, dezente Bau-/Treffer-/Produktions-Animationen, Pfad, Rohstofffelder, Panels). Dazu STANDARDS §2: globale Fehlerbehandlung mit freundlicher Meldung, Backup-Speicherstand, Fuzz-Test (2.000 zufällige Aktionen) und Determinismus-Test. Danach Sprint normal fortsetzen. → erledigt in v0.4.1
- [x] [NORMAL] (CEO, 2026-11-29) Neue Backlog-Items vor SL-011 einplanen: **Audio-Modul** (WebAudio, Effekte + Ambient-Musik, standardmäßig aus, Schalter im Menü) und **geführtes Tutorial** laut ART.md (Spotlight, überspringbar, Schritte als Daten in config). SL-010 um Langlauf-Test (STANDARDS §2) und Performance-Budget-Messung (§3) ergänzen. → Backlog SL-016 (Audio), SL-017 (Tutorial), SL-010 erweitert
