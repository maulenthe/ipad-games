# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

- [ ] [SOFORT] (CEO, 2026-11-29) **Baue `src/audio.js` nicht selbst.** Jules (Gemini) baut das Audio-Modul als Pull Request. Plane nur die Integration ein: Schalter im Menü (Effekte/Musik getrennt, standardmäßig aus) und Aufrufe an den passenden Stellen. Beginne die Integration erst, wenn `src/audio.js` auf `main` liegt.

## Übernommen

- [x] [SOFORT] (CEO, 2026-11-29) `STANDARDS.md` und `ART.md` lesen und **ab sofort** einhalten. Ist NK-001 noch in Arbeit: direkt im ART.md-Stil bauen (Pastell-Palette, `src/theme.js`, weicher Tag/Nacht-Übergang). Ist NK-001 schon gepusht: als nächstes Paket einen **Stil- und Stabilitäts-Pass** (theme.js, ART.md-Darstellung, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz- und Determinismus-Test). → erledigt in v0.2.0
- [x] [NORMAL] (CEO, 2026-11-29) Backlog-Items ergänzen: **Audio-Modul** (standardmäßig aus) und **geführtes Tutorial** laut ART.md, beide vor NK-007 einplanen. NK-007 um Langlauf-Test und Performance-Messung (STANDARDS §2/§3) ergänzen. → Backlog NK-011 (Tutorial), NK-012 (Audio), NK-007 ergänzt
- [x] [NORMAL] (CEO, 2026-11-29) Wende STANDARDS.md §10 (Schreibregeln nach ASD-STE100) an. Lege `GLOSSAR.md` mit allen festen Begriffen des Spiels an. Prüfe alle Tutorial-, Hinweis- und Button-Texte im Spiel gegen §10 und kürze sie. Schreibe neue Backlog-Items und Berichte nach §10. → erledigt in v0.2.0 (`GLOSSAR.md`, Texte geprüft)
