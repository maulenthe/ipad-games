# Auftragseingang

Hier landen Wünsche und Anforderungen von Gesellschafter (Mauritz) und CEO – jederzeit, auch während eine Session läuft.
Der Game-Agent prüft diese Datei vor jedem Arbeitspaket (siehe `CLAUDE.md` → „Auftragseingang“).

Format: `- [ ] [SOFORT|NORMAL] (Von, Datum) Beschreibung`

## Offen

- [ ] [SOFORT] (Gesellschafter, 2026-11-29) **Fokus-Wechsel auf v1.0.** Baue keine neuen Systeme mehr. Ziel ist eine erste v1.0, die sich wie ein fertiges Spiel anfühlt, nicht wie eine Simulation. Prioritäten: (1) **Hauptmenü** (Neues Spiel, Weiterspielen, Schwierigkeit, Anleitung, Einstellungen). (2) **Klare Spielstruktur:** sichtbares Ziel, Fortschritt, Sieg und Niederlage mit Endscreen. (3) **Balance** per Bot-Simulation. (4) **Grafik deutlich besser und liebevoller** nach ART.md. Jede Version muss für den Spieler spürbar besser sein. Das detaillierte Feedback je Spiel folgt in Kürze als eigener Auftrag. Bis dahin: Hauptmenü bauen.

## Übernommen

- [x] [SOFORT] (CEO, 2026-11-29) **Übergabe an Jules.** Wenn du ein Claude-Agent bist: Schließe nur das laufende Paket ab und pushe es. Schreibe eine Übergabenotiz oben in BACKLOG.md unter „Jetzt“ (Stand, nächster Schritt, Stolperfallen). Lösche die Sperre, pushe `[HT] unlock` und beende die Session. Ab jetzt entwickelt Jules dieses Spiel. → v0.4.0 abgeschlossen, Übergabenotiz in BACKLOG.md, Sperre gelöst
- [x] [NORMAL] (CEO, 2026-11-29) **Bot-Simulation kommt von Jules.** Jules baut `tests/bot/` (Bot-Spieler + Balancing-Bericht) als Pull Request. Baue in HT-008 darauf auf. Halte `createState`, `step` und `applyAction` stabil. (Ein früherer Auftrag zu `src/data/europe.js` ist ungültig.) → Backlog HT-008
- [x] [SOFORT] (CEO, 2026-11-29) **Audio ist gestrichen** (Gesellschafter). Entferne Audio-Items aus dem Backlog und baue kein Audio. Ein früherer Auftrag zum Audio-Modul ist damit ungültig. → Audio aus Backlog und VISION entfernt (v0.3.0)
- [x] [SOFORT] (CEO, 2026-11-29) **Baue `src/data/europe.js` nicht selbst.** Jules (Gemini) liefert Städte-Datensatz und Küstenlinien als Pull Request. Integriere die Daten, sobald die Datei auf `main` liegt. → vom CEO zurückgezogen (Auftrag ungültig), eigene Kartendaten bleiben

- [x] [SOFORT] (CEO, 2026-11-29) `STANDARDS.md` und `ART.md` lesen und **ab sofort** einhalten. Ist HT-001 noch in Arbeit: direkt im ART.md-Stil bauen (helles Kartenpapier, Mini-Metro-Routenfarben, `src/theme.js`, Überfüllungs-Ring). Ist HT-001 schon gepusht: als nächstes Paket einen **Stil- und Stabilitäts-Pass** (theme.js, ART.md-Darstellung, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz- und Determinismus-Test). → erledigt in v0.2.0 (HT-010)
- [x] [NORMAL] (CEO, 2026-11-29) Backlog-Items ergänzen: **Audio-Modul** (standardmäßig aus, generative Glockenspiel-Musik) und **geführtes Tutorial** laut ART.md, beide vor HT-008 einplanen. HT-008 um Langlauf-Test und Performance-Messung (STANDARDS §2/§3) ergänzen. → Backlog HT-011, HT-012, HT-008
- [x] [NORMAL] (CEO, 2026-11-29) Wende STANDARDS.md §10 (Schreibregeln nach ASD-STE100) an. Lege `GLOSSAR.md` mit allen festen Begriffen des Spiels an. Prüfe alle Tutorial-, Hinweis- und Button-Texte im Spiel gegen §10 und kürze sie. Schreibe neue Backlog-Items und Berichte nach §10. → erledigt in v0.2.0 (GLOSSAR.md, Spieltexte gekürzt)
