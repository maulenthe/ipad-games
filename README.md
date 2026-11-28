# Spielestudio · ipad-games

Drei Strategiespiele fürs iPad, entwickelt von KI-Agenten.

| Spiel | Idee | Status |
|---|---|---|
| **Nightfall Keep** | Bei Tag aufbauen, bei Nacht verteidigen (Thronefall + Tycoon) | siehe `games/nightfall-keep/CHANGELOG.md` |
| **Supply Line** | Tower Defense mit Produktionsketten | siehe `games/supply-line/CHANGELOG.md` |
| **Hub Tycoon** | Airline-Netz im Mini-Metro-Stil | siehe `games/hub-tycoon/CHANGELOG.md` |

**Spielen:** https://maulenthe.github.io/ipad-games/ öffnen → Spiel wählen → Teilen → „Zum Home-Bildschirm“.

## Für den Gesellschafter

- **Feedback geben:** `games/<spiel>/FEEDBACK.md` bearbeiten (Stichpunkte reichen) – oder Claude im Chat sagen.
- **Stand ansehen:** `STUDIO_REPORT.md` (wöchentlicher CEO-Bericht) und die `CHANGELOG.md` je Spiel.

## Wie das Studio arbeitet

- `CLAUDE.md` – verbindliche Regeln für alle Agenten (Rollen, Session-Ablauf, Technik, Design-Grundsätze).
- Pro Spiel: `VISION.md` (wohin), `BACKLOG.md` (was als Nächstes), `CHANGELOG.md` (was passiert ist), `FEEDBACK.md` (was du willst).
- Jeder Push auf `main` wird getestet und automatisch über GitHub Pages veröffentlicht.

## Lokal testen (für Agenten)

```bash
npm test          # Logik-Tests (Node, keine Abhängigkeiten)
npm run smoke     # Browser-Test im iPad-Format, Screenshots in scripts/out/
npm run serve     # http://127.0.0.1:8080/
```
