# Herkunft der Projekt-Skills

Die Skills liegen als Kopie im Repo. Es laufen keine fremden Hooks und kein fremder Code (SECURITY.md). Updates nur nach Prüfung durch den CEO.

| Skill | Quelle | Stand | Lizenz |
|---|---|---|---|
| ponytail | github.com/DietrichGebert/ponytail, skills/ponytail/SKILL.md | ebd8654 (übernommen 2026-12-07) | MIT |
| frontend-design | github.com/anthropics/claude-plugins-official, plugins/frontend-design | 916f9de (übernommen 2026-12-07) | Apache 2.0 |
| game-session | eigen (CEO, 2026-12-07), Hilfsskript `session.mjs` | – | – |

Hook `.claude/hooks/pre-push-guard.mjs` (eigen, CEO 2026-12-07): führt vor jedem `git push` `npm run guard` aus, blockiert nur bei Rot, sonst fail-open. Eingetragen in `.claude/settings.json`.
