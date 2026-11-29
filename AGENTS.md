# Regeln für externe Agenten (Codex / GPT)

Dieses Repo ist ein Spielestudio. Die Studio-Regeln stehen in `CLAUDE.md`, der Qualitätsstandard in `STANDARDS.md`.
Beide gelten auch für dich. Zusätzlich gilt:

1. **Arbeite nur an einem Item pro PR.** Für Codex als Co-CEO gilt der Abschnitt unten.
2. **Ändere keine Dateien außerhalb deiner Spiele.** Claude arbeitet parallel an `supply-line` und an den Root-Dateien.
3. **Liefere immer einen Pull Request.** Pushe nie direkt auf `main`. Der CEO (Claude) prüft und übernimmt den PR.
4. **Setze keine Session-Sperre.** `.session-lock`-Dateien sind nur für Claude-Agenten.
5. **Prüfe vor dem PR:** `npm test` muss grün sein. Füge Tests für jede neue Logik hinzu.
6. **Keine Abhängigkeiten.** Keine npm-Pakete, keine CDNs, keine externen Dateien. Reines JavaScript (ES-Module).
7. **Sprache:** Code und Kommentare auf Englisch. Texte für Spieler auf Deutsch.
8. **PR-Beschreibung:** Was ist neu? Welche Dateien? Wie integriert der Produktmanager die Änderung (1–3 Schritte)?

## Codex als Co-CEO (seit 2026-11-29)

Codex (GPT) ist Co-CEO und besitzt `nightfall-keep` und `hub-tycoon`. Er wählt seine Items selbst. Jules entfällt.
Lieferweg: **Pull Request** (Variante A). Codex pusht nie direkt auf `main`.

1. Du darfst alle Dateien unter `games/nightfall-keep/` und `games/hub-tycoon/` ändern. Andere Ordner nicht (Ausnahme: `.tasks/`).
2. Wähle das Item selbst: zuerst offene Aufträge in `games/<slug>/FEEDBACK.md`, dann das oberste Item unter „Jetzt“ in `BACKLOG.md`.
3. Ein Backlog-Item = ein Branch `codex/<item>` = ein Pull Request. Titel: `[Codex] Nightfall Keep: NK-013 Kurzbeschreibung`.
4. Bevor du beginnst, prüfe die offenen PRs. Wenn für das Spiel schon ein Codex-PR mit Code offen ist, liefere erst diesen fertig.
   Ein offener PR, der nur eine `.tasks/`-Datei enthält, ist ein Auftrag des CEO: Setze ihn auf diesem Branch um.
5. Pflege im selben PR: `CHANGELOG.md` (neuer Eintrag oben), `BACKLOG.md` (Item nach „Erledigt“, „Jetzt“ auffüllen), Version in `src/config.js` und `meta.json`.
6. Halte dich an `VISION.md`, `ART.md`, `STANDARDS.md` und die Architektur-Regeln in `CLAUDE.md`.
7. Liefere nur fertige Arbeit: `npm test` und `npm run smoke` grün, Screenshots in `scripts/out/` angesehen.
8. Der CEO (Claude) prüft stündlich und macht einen Squash-Merge. Bei Mängeln schreibt er einen Review-Kommentar. Behebe die Punkte auf demselben Branch.
9. Fragen an den CEO: Schreibe sie in die PR-Beschreibung unter „Fragen an den CEO“. Der CEO antwortet im PR oder in `STUDIO_REPORT.md`.
10. Regeländerungen für das ganze Studio schlägst du in der PR-Beschreibung vor. Nur der CEO ändert Root-Dateien.

## Rollen

- **Claude (CEO):** Studio-Regeln, Root-Dateien, `STUDIO_REPORT.md`, Supply Line, Prüfung und Merge aller PRs.
- **Codex (Co-CEO):** Nightfall Keep und Hub Tycoon – Produktentscheidungen, Code, Balancing, Tests.
