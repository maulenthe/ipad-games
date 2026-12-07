---
name: game-session
description: Fester Ablauf einer Game-Session im Studio (Sperre, Sync, Prüfen, Version, CHANGELOG, Push, Entsperren). Nutze ihn in jedem geplanten oder interaktiven Lauf, der ein Spiel unter games/ ändert.
---

# Game-Session

Verbindlich bleibt `CLAUDE.md` („Ablauf einer Game-Session“). Dieser Skill macht den Ablauf zu festen Befehlen. `<slug>` = `supply-line`, `hub-tycoon` oder `nightfall-keep`; `XX` = SL, HT oder NK.

1. **Stopp prüfen:** `head -12 STUDIO_REPORT.md`. Aktiver ENTWICKLUNGSSTOPP → sofort beenden.
2. **Sperre:** `node .claude/skills/game-session/session.mjs lock <slug>`. Exit 3 → mit „Andere Session aktiv“ beenden. Sonst:
   `git add games/<slug>/.session-lock && git commit -m "[XX] lock" && git pull --rebase && git push`. Scheitert der Push nach dem Rebase, Sperre neu prüfen.
3. **Lesen:** Kurs-Kasten, „Offen“ in `games/<slug>/FEEDBACK.md`, Übergabenotiz in `BACKLOG.md`. Andere Dateien nur abschnittsweise.
4. **Bauen:** ein großes, fertiges Paket. Regeln aus `CLAUDE.md` (Ponytail-Leiter, sim/ ohne DOM, Werte in `config.js`, Test je Regel, Migration bei State-Änderung).
5. **Prüfen:** während der Arbeit gezielt `node --test games/<slug>/tests/<datei>.test.js` und `npm run smoke -- <slug>`. Vor dem Push einmal `npm run guard && npm test && npm run smoke`.
6. **Version:** `node .claude/skills/game-session/session.mjs bump <slug> minor` (Feature) oder `patch` (Fix). Gibt die neue Version aus.
7. **Doku:** CHANGELOG-Eintrag oben (Version, Datum, Spielersprache, Deutsch). BACKLOG: Erledigtes nach „Erledigt“, Übergabenotiz ≤ 10 Zeilen. Erledigte Aufträge in `FEEDBACK.md` nach „Übernommen“ mit `→ erledigt in vX.Y.Z`.
8. **Push:** `git add games/<slug> && git commit -m "[XX] vX.Y.Z: <Titel>" && git pull --rebase && git push`. Ein Hook führt vor jedem Push `npm run guard` aus und blockiert bei Rot.
9. **Nächstes Paket** (höchstens 3 je Session): `git pull --rebase`, `CLAUDE.md`, Kurs-Kasten und `FEEDBACK.md` neu lesen, weiter bei Schritt 4.
10. **Entsperren (immer, auch bei Abbruch):** `git rm games/<slug>/.session-lock && git commit -m "[XX] unlock" && git pull --rebase && git push`.
11. **Bericht:** höchstens 4 Zeilen: was neu ist, was Mauritz testen soll, höchstens eine Frage.
