# Regeln für externe Agenten (Jules / Gemini, Codex / GPT)

Dieses Repo ist ein Spielestudio. Die Studio-Regeln stehen in `CLAUDE.md`, der Qualitätsstandard in `STANDARDS.md`.
Beide gelten auch für dich. Zusätzlich gilt:

1. **Arbeite nur an der Aufgabe aus dem Issue.** Ändere nur die Dateien, die das Issue nennt.
2. **Ändere keine anderen Dateien.** Die Claude-Produktmanager arbeiten parallel an den übrigen Dateien.
3. **Liefere immer einen Pull Request.** Pushe nie direkt auf `main`. Der CEO (Claude) prüft und übernimmt den PR.
4. **Setze keine Session-Sperre.** `.session-lock`-Dateien sind nur für Claude-Agenten.
5. **Prüfe vor dem PR:** `npm test` muss grün sein. Füge Tests für jede neue Logik hinzu.
6. **Keine Abhängigkeiten.** Keine npm-Pakete, keine CDNs, keine externen Dateien. Reines JavaScript (ES-Module).
7. **Sprache:** Code und Kommentare auf Englisch. Texte für Spieler auf Deutsch.
8. **PR-Beschreibung:** Was ist neu? Welche Dateien? Wie integriert der Produktmanager die Änderung (1–3 Schritte)?

## Spiele in externer Verantwortung

Für `nightfall-keep` ist Jules der Entwickler, für `hub-tycoon` ist Codex der Entwickler. Dann gilt zusätzlich:

1. Du darfst alle Dateien unter `games/<slug>/` ändern. Andere Ordner nicht.
2. Ein Issue = ein Backlog-Item = ein Pull Request.
3. Pflege im selben PR: `CHANGELOG.md` (neuer Eintrag oben), `BACKLOG.md` (Item nach „Erledigt“), Version in `src/config.js` und `meta.json`.
4. Halte dich an `VISION.md`, `ART.md`, `STANDARDS.md` und die Architektur-Regeln in `CLAUDE.md`.
5. Beachte offene Aufträge in `games/<slug>/FEEDBACK.md`.
6. Liefere nur fertige, getestete Arbeit. Der CEO prüft und übernimmt den PR.

## Rollen

- **Jules (Gemini):** Qualität und eigenständige Module (Audio, Tests, Bot-Simulationen, Performance-Messung).
- **Codex (GPT):** Zweite Meinung. Prüft Pull Requests auf Fehler, Balancing und Code-Qualität.
