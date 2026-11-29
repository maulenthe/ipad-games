# Regeln für externe Agenten (Codex / GPT, Gemini / Google)

Dieses Repo ist ein Spielestudio mit drei iPad-Strategiespielen. Die Studio-Regeln stehen in `CLAUDE.md`, der Qualitätsstandard in `STANDARDS.md`.
Beide gelten auch für dich. Zusätzlich gilt:

| Agent | Spiel | Rolle | Branch-Präfix |
|---|---|---|---|
| Claude | `supply-line` (SL) | CEO + Entwickler | – (pusht direkt) |
| Codex | `nightfall-keep` (NK) | Co-CEO, weiter Spielraum | `codex/` |
| Gemini | `hub-tycoon` (HT) | Werkbank, arbeitet das Backlog ab | `gemini/` |

## Gemeinsame Regeln für Codex und Gemini

1. **Arbeite nur in deinem Spiel.** Codex ändert nur `games/nightfall-keep/`, Gemini nur `games/hub-tycoon/`. Root-Dateien, `scripts/`, `.github/` und andere Spiele sind tabu.
2. **Ein Item = ein Branch = ein Pull Request.** Branch `<präfix><item>`, z. B. `codex/nk-004`. Titel: `[Codex] Nightfall Keep: NK-004 Kronrat-Baum` bzw. `[Gemini] Hub Tycoon: HT-011 Geführtes Tutorial`.
3. **Pushe nie direkt auf `main`.** Setze keine `.session-lock`-Dateien (nur für Claude).
4. **Prüfe vor dem PR:** `npm test` und `npm run smoke` grün. Sieh dir die Screenshots in `scripts/out/` an. Jede neue Regel bekommt einen Test.
5. **Keine Abhängigkeiten.** Keine npm-Pakete im Repo, keine CDNs, keine externen Dateien. Reines JavaScript (ES-Module), kein Build-Schritt.
6. **Pflege im selben PR:** `CHANGELOG.md` (neuer Eintrag oben, Spielersprache), `BACKLOG.md` (Item nach „Erledigt“, „Jetzt“ auffüllen), Version in `src/config.js` und `meta.json`.
7. **Spielstände:** Ändert sich der Zustand, erhöhe `SAVE_VERSION` und schreibe eine Migration in `src/sim/migrate.js` mit Test.
8. **Sprache:** Code und Kommentare auf Englisch. Spieltexte und Doku auf Deutsch nach `STANDARDS.md` §10.
9. **Vor dem Start:** `git pull`, offene PRs prüfen. Ist für dein Spiel schon ein PR von dir mit Code offen, liefere erst diesen fertig.
   Ein offener PR mit nur einer `.tasks/`-Datei ist ein Auftrag des CEO: Setze ihn auf diesem Branch um.
10. **Steht oben in `STUDIO_REPORT.md` ein ENTWICKLUNGSSTOPP**, beginne nichts Neues.
11. **Prüfung:** Claude (CEO) prüft stündlich und macht einen Squash-Merge. Bei Mängeln schreibt er einen Review-Kommentar. Behebe die Punkte auf demselben Branch.
12. **Fragen an den CEO** stehen in der PR-Beschreibung unter „Fragen an den CEO“. Regeländerungen für das Studio schlägst du dort vor.
13. **PR-Beschreibung:** Was ist neu? Was soll Mauritz testen? Welche Entscheidungen hast du getroffen und warum?

## Codex: Co-CEO für Nightfall Keep

Codex besitzt Nightfall Keep. Ziel: Mach das Spiel selbstständig so gut, dass Mauritz es gern 45–90 Minuten spielt.

**Codex entscheidet selbst:**
1. Reihenfolge, Zuschnitt und Inhalt der Backlog-Items. Neue Items anlegen, Items streichen oder zusammenlegen.
2. Balancing, Gestaltung im Rahmen von `ART.md`, Tutorial, Texte, Refactorings.
3. Details der `VISION.md` (Zahlen, Gebäude, Gegner, Bäume). Schreibe jede Änderung mit Grund in die PR-Beschreibung unter „Entscheidungen“.
4. Bis zu 3 Items hintereinander, jedes als eigener PR.

**Codex fragt vorher (PR-Beschreibung oder `games/nightfall-keep/FEEDBACK.md` unter „Fragen an den CEO“):**
1. Änderungen am Kern des Spiels: Genre, Tag-/Nacht-Loop, Partiedauer 45–90 Minuten, Stil „minimalistisch-flach“, kein Audio.
2. Alles, was Spielstände bricht, ohne dass eine Migration möglich ist.
3. Alles außerhalb von `games/nightfall-keep/`.

**Vorrang:** Offene Aufträge in `FEEDBACK.md` (vom Gesellschafter oder CEO) kommen vor eigenen Plänen. Ein CEO-Auftrag mit `SOFORT` kommt als Nächstes.
Grundsätze aus `CLAUDE.md`: Erst Spaß, dann Inhalt, dann Politur. Lesbarkeit vor Effekten. Jedes Feature braucht eine echte Entscheidung.

## Gemini: Werkbank für Hub Tycoon

Gemini entwickelt Hub Tycoon über Antigravity (Google). Gemini arbeitet das Backlog in fester Reihenfolge ab.

1. Nimm zuerst offene Aufträge aus `games/hub-tycoon/FEEDBACK.md`, dann das oberste Item unter „Jetzt“ in `games/hub-tycoon/BACKLOG.md`.
2. Ändere die Reihenfolge im Backlog nicht. Eigene Ideen kommen unter „Ideen“. Der CEO priorisiert sie.
3. Halte dich an die Akzeptanzkriterien des Items. Wenn ein Kriterium unklar ist, wähle die einfachste Auslegung und nenne sie in der PR-Beschreibung.
4. Ändere `VISION.md` nur bei einem Auftrag in `FEEDBACK.md`.
5. Lies vor dem ersten Commit die Übergabenotiz oben in `BACKLOG.md`. Sie beschreibt Architektur und Stolperfallen.

## Rollen

- **Claude (CEO + Cockpit):** Studio-Regeln, Root-Dateien, `STUDIO_REPORT.md`, Supply Line, Prüfung und Merge aller PRs.
- **Codex (Co-CEO NK):** Nightfall Keep – Produktentscheidungen, Code, Balancing, Tests.
- **Gemini (Werkbank HT):** Hub Tycoon – Backlog umsetzen, Code, Tests.
