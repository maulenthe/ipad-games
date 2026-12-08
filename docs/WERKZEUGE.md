# Werkzeug-Prüfung

Stand 2026-12-08 (CEO, Auftrag des Gesellschafters). Prüfung gegen unser Setup: alle Claude-Agenten laufen als geplante Aufgaben **in der Cloud** (kein Rechner, jede Session frisch), Codex läuft in der Codex-App auf Mauritz' Rechner, die Spiele sind reines HTML/JS **ohne Abhängigkeiten**, das Repo ist öffentlich.
Neu prüfen erst, wenn sich eine dieser Annahmen ändert (z. B. ein Rechner läuft dauerhaft, die App-Hülle bringt Abhängigkeiten).

| Werkzeug | Was es ist | Urteil | Grund |
|---|---|---|---|
| **frontend-design** | Skill für eigenständige UI-Gestaltung | **Schon eingebaut** | Liegt in `.claude/skills/frontend-design/`, `CLAUDE.md` verlangt ihn vor UI-Arbeit. Nichts zu tun. |
| **Gemini** (`run-gemini-cli`) | Gemini CLI als GitHub Action | **Eingebaut** (`gemini.yml`) | Zweit-Review auf jedem PR und nächtliche Reserve für die Codex-Spur. Läuft ohne Rechner. Braucht das Secret `GEMINI_API_KEY` aus Google AI Studio; das Gemini-Abo (Google AI Pro) gilt dort nicht. |
| **Omnigent** („omni“) | Lokale Meta-Steuerung über Claude Code, Codex u. a. mit Web-Oberfläche | **Nein, jetzt nicht** | Läuft auf einem Rechner (localhost), Status „alpha“, Telemetrie standardmäßig an, kein automatischer Wechsel bei leerem Kontingent, Gemini nur über Antigravity. Unsere Agenten laufen in der Cloud; der CEO-Chat + Studio-Log lösen den Bedarf „ein Kanal für alles“ ohne neue Software. Wieder prüfen, wenn ein Rechner dauerhaft läuft. |
| **Claude Code Channels** (Telegram/Discord) | Chat-Kanal in eine laufende Claude-Code-Session | **Nein, jetzt nicht** | Braucht eine dauerhaft laufende lokale Session, Research Preview. Der CEO-Chat in der Claude-App erfüllt den Zweck. |
| **graphify** | Codebasis als abfragbarer Wissensgraph (Skill + MCP) | **Getestet, Probe möglich** | Test 08.12. auf SL `src/` (129 Dateien, 35 000 Zeilen): `graphify update src` ohne Schlüssel in 4 s, 1947 Knoten, 69 Gruppen; `graphify query` liefert Fundstellen mit Datei:Zeile (~2000 Tokens). Gewinn gegenüber `rg` + Übergabenotiz ist unbelegt. Nur ohne `graphify install` nutzen (setzt Hooks auf Read/Grep/Bash). Entscheidung: Probe beim SL-Lead nur mit Messung der Tokens je Lauf, sonst nicht. Für das Ziel „Struktur sehen“ gibt es stattdessen den **Code-Atlas** (`scripts/atlas.mjs` → `docs/atlas/code-atlas.html`, als Artefakt veröffentlicht). |
| **Context7** | Aktuelle Bibliotheks-Dokumentation per MCP | **Nein** | Wir haben keine Bibliotheken (Regel: keine Abhängigkeiten). Nützlich erst mit App-Hülle (Capacitor/Xcode) – dann neu prüfen. |
| **Agent Reach** | Lässt Agenten Twitter, Reddit, YouTube u. a. lesen | **Nein** | Läuft nur lokal, kopiert Logins aus dem Chrome des Nutzers (Hauptkonto), kein Bezug zur Spielentwicklung. Für Marktblick reicht die Websuche des CSO. |

## Was stattdessen gebaut wurde (08.12.)

0. **Studio-Cockpit** (Artefakt mit Datenbank): Tagesbericht, Feedback von Mauritz mit Antworten, Links zu Spielen und Werkzeugen. Der CEO-Chat-Lauf füllt es jeden Morgen.
1. **CEO-Chat:** Ein Claude-Chat, den der CEO jeden Morgen um 8:41 mit dem Tagesbericht füllt; Archiv und Feedback-Ort als Issue #108.
2. **Studio-Log (Issue #107):** Jeder Agent postet dort seinen Bericht; Benachrichtigungen nur noch bei Blockern.
3. **Code-Atlas** (`scripts/atlas.mjs`): Karte aller Dateien je Spiel, Brennpunkte, Umbau-Empfehlungen. **Design-System Supply Line** (Artefakt, Werte in `docs/design/`): Farben, 7 Schriftstufen, 8er-Raster, 3 Radien, Bausteine.
4. **Reserven bei Token-Mangel:** Claude-HT-Reserve (alle 3 h) und Gemini-Reserve (nachts, SL-Codex-Spur). Beide ruhen von selbst, sobald Codex wieder liefert.

## Quellen

- [Omnigent](https://github.com/omnigent-ai/omnigent) · [graphify](https://github.com/safishamsi/graphify) · [Agent Reach](https://cdn.jsdelivr.net/gh/Panniantong/Agent-Reach@main/docs/README_en.md) · [Context7](https://github.com/upstash/context7) · [run-gemini-cli](https://github.com/google-github-actions/run-gemini-cli) · [Claude Code Channels](https://code.claude.com/docs/en/channels)
