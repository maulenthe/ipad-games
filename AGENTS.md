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

## Rollen

- **Jules (Gemini):** Qualität und eigenständige Module (Audio, Tests, Bot-Simulationen, Performance-Messung).
- **Codex (GPT):** Zweite Meinung. Prüft Pull Requests auf Fehler, Balancing und Code-Qualität.
