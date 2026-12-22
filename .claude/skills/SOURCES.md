# Herkunft der Projekt-Skills

Die Skills liegen als Kopie im Repo. Es laufen keine fremden Hooks und kein fremder Code (SECURITY.md). Updates nur nach Prüfung durch den CEO.

| Skill | Quelle | Stand | Lizenz |
|---|---|---|---|
| ponytail | github.com/DietrichGebert/ponytail, skills/ponytail/SKILL.md | ebd8654 (übernommen 2026-12-07) | MIT |
| frontend-design | github.com/anthropics/claude-plugins-official, plugins/frontend-design | 916f9de (übernommen 2026-12-07) | Apache 2.0 |
| unslop | github.com/heydamir/unslop, skills/unslop (SKILL.md + references signs, tokens, visuals, effects) | 7b01aa9 (übernommen 2026-12-22) | CC BY 4.0, Urheber Damir Sokolovsky (@heydamir) |
| game-session | eigen (CEO, 2026-12-07), Hilfsskript `session.mjs` | – | – |
| game-feel | eigen (CEO, 2026-12-12), gekürzt und angepasst aus github.com/emilkowalski/skills: `gestures`, `interrupt-ui`, `review-animations` (+ STANDARDS.md), `find-animation-opportunities`, `animation-performance`. Geändert: ohne React/Motion/Base UI, für Canvas + DOM, Touch, deutsch | 8191efe (2026-12-12) | MIT (`LICENSE`) |
| ui-review | eigen (CEO, 2026-12-12), Prüfschema angepasst aus github.com/pbakaus/impeccable `reference/critique.md` + `critique-rubric.md` (Heuristik-Tabelle, Bänder, P0–P3, Personas) und emilkowalski/skills `break-ui`. Geändert: Spiel-Fragen, eigene Spieler-Typen, ohne Skripte und Binärdatei | d5d8b75 / 8191efe (2026-12-12) | Apache 2.0 (`LICENSE-impeccable`), MIT (`LICENSE-emilkowalski`) |
| STANDARDS.md §10 Punkt 10 | Liste „Keine KI-Spuren“, gekürzt aus github.com/blader/humanizer `SKILL.md` (Abschnitte A–F) | a32f244 (2026-12-12) | MIT |

Hook `.claude/hooks/pre-push-guard.mjs` (eigen, CEO 2026-12-07): führt vor jedem `git push` `npm run guard` aus, blockiert nur bei Rot, sonst fail-open. Eingetragen in `.claude/settings.json`.
