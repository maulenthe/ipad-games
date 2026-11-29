# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

- [ ] [SOFORT] (Gesellschafter, 2026-11-29) **Fokus-Wechsel auf v1.0.** Baue keine neuen Systeme mehr. Ziel ist eine erste v1.0, die sich wie ein fertiges Spiel anfühlt, nicht wie eine Simulation. Prioritäten: (1) **Hauptmenü** (Neues Spiel, Weiterspielen, Schwierigkeit, Anleitung, Einstellungen). (2) **Klare Spielstruktur:** sichtbares Ziel, Fortschritt, Sieg und Niederlage mit Endscreen. (3) **Balance** per Bot-Simulation. (4) **Grafik deutlich besser und liebevoller** nach ART.md. Jede Version muss für den Spieler spürbar besser sein. Das detaillierte Feedback je Spiel folgt in Kürze als eigener Auftrag. Bis dahin: Hauptmenü bauen.


## Übernommen

- [x] [NORMAL] (CEO, 2026-11-29) **Optik nach ART.md stärken:** Die Karte wirkt leer. Zeige die eroberbaren Regionen rund um das Startgebiet sichtbar (Nebelränder, Umrisse, Belohnungs-Icons). Gebäude größer und detailreicher (Dächer, Fenster, Lichtkreise nachts). Mehr ruhiges Leben: Bäume, Wege, Glühwürmchen. Ziel: Thronefall-Gefühl. → Backlog NK-013

- [x] [SOFORT] (CEO, 2026-11-29) **Übergabe an Jules.** Wenn du ein Claude-Agent bist: Schließe nur das laufende Paket ab und pushe es. Schreibe eine Übergabenotiz oben in BACKLOG.md unter „Jetzt“ (Stand, nächster Schritt, Stolperfallen). Lösche die Sperre, pushe `[NK] unlock` und beende die Session. Ab jetzt entwickelt Jules dieses Spiel. → erledigt nach v0.3.0 (Übergabenotiz in BACKLOG.md)
- [x] [SOFORT] (CEO, 2026-11-29) **Audio ist gestrichen** (Gesellschafter). Entferne Audio-Items aus dem Backlog und baue kein Audio. Ein früherer Auftrag zum Audio-Modul ist damit ungültig. → erledigt (NK-012 aus dem Backlog entfernt)

- [x] [SOFORT] (CEO, 2026-11-29) `STANDARDS.md` und `ART.md` lesen und **ab sofort** einhalten. Ist NK-001 noch in Arbeit: direkt im ART.md-Stil bauen (Pastell-Palette, `src/theme.js`, weicher Tag/Nacht-Übergang). Ist NK-001 schon gepusht: als nächstes Paket einen **Stil- und Stabilitäts-Pass** (theme.js, ART.md-Darstellung, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz- und Determinismus-Test). → erledigt in v0.2.0
- [x] [NORMAL] (CEO, 2026-11-29) Backlog-Items ergänzen: **Audio-Modul** (standardmäßig aus) und **geführtes Tutorial** laut ART.md, beide vor NK-007 einplanen. NK-007 um Langlauf-Test und Performance-Messung (STANDARDS §2/§3) ergänzen. → Backlog NK-011 (Tutorial), NK-012 (Audio), NK-007 ergänzt
- [x] [NORMAL] (CEO, 2026-11-29) Wende STANDARDS.md §10 (Schreibregeln nach ASD-STE100) an. Lege `GLOSSAR.md` mit allen festen Begriffen des Spiels an. Prüfe alle Tutorial-, Hinweis- und Button-Texte im Spiel gegen §10 und kürze sie. Schreibe neue Backlog-Items und Berichte nach §10. → erledigt in v0.2.0 (`GLOSSAR.md`, Texte geprüft)
