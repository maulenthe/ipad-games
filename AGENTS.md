# Regeln für externe Agenten (Codex / GPT)

Dieses Repo ist ein Spielestudio mit drei iPad-Strategiespielen. Die Studio-Regeln stehen in `CLAUDE.md`, der Qualitätsstandard in `STANDARDS.md`.
Beide gelten auch für dich. Zusätzlich gilt:

| Agent | Spiel | Rolle | Branch-Präfix |
|---|---|---|---|
| Claude | `supply-line` (SL) | CEO + Entwickler | – (pusht direkt) |
| Codex | `nightfall-keep` (NK) und `hub-tycoon` (HT) | Co-CEO, weiter Spielraum | `codex/` |

## Regeln für Codex

1. **Arbeite nur in deinen Spielen.** Codex ändert nur `games/nightfall-keep/` und `games/hub-tycoon/`. Ein PR betrifft genau ein Spiel. Root-Dateien, `scripts/`, `.github/` und andere Spiele sind tabu.
2. **Ein Lauf = ein Sprint-PR je Spiel.** Branch `codex/<slug>-<item>`, z. B. `codex/nk-015`. Ein PR darf 1–3 Items enthalten.
   Jedes Item ist ein eigener, fertiger Commit (Tests grün, CHANGELOG-Eintrag, Version erhöht). Titel nennt alle Items:
   `[Codex] Nightfall Keep: NK-015 Freies Bauen + NK-016 Kurze Nacht`.
3. **Pushe nie direkt auf `main` und merge nie selbst.** Den Merge macht nur der CEO (stündlich zur Minute :47). Setze keine `.session-lock`-Dateien (nur für Claude).
   Beide Spiele laufen parallel: je Spiel höchstens ein offener PR mit Code. Ist dein PR noch offen und ohne Review-Kommentar, warte nicht:
   Baue das nächste Item auf einem neuen Branch ab dem PR-Branch und pushe den Branch ohne PR. Öffne den PR im nächsten Lauf,
   sobald der alte gemergt ist (vorher auf `main` rebasen).
4. **Prüfe vor dem PR:** `npm test` und `npm run smoke` grün. Jede neue Regel bekommt einen Test.
   **Token-sparsam:** Während der Arbeit `npm run smoke -- <slug>` (nur dein Spiel). Sieh dir Screenshots nur bei sichtbaren Änderungen an UI oder Grafik an, höchstens 2 Bilder pro PR (ein Format genügt, das zweite nur bei Layout-Änderungen). Lies Dateien abschnittsweise (`rg`, `sed -n`), kürze Logs mit `tail`.
5. **Keine Abhängigkeiten.** Keine npm-Pakete im Repo, keine CDNs, keine externen Dateien. Reines JavaScript (ES-Module), kein Build-Schritt.
6. **Pflege im selben PR:** `CHANGELOG.md` (neuer Eintrag oben, Spielersprache), `BACKLOG.md` (Item nach „Erledigt“, „Jetzt“ auffüllen), Version in `src/config.js` und `meta.json`.
7. **Spielstände:** Ändert sich der Zustand, erhöhe `SAVE_VERSION` und schreibe eine Migration in `src/sim/migrate.js` mit Test.
8. **Sprache:** Code und Kommentare auf Englisch. Spieltexte und Doku auf Deutsch nach `STANDARDS.md` §10.
9. **Vor dem Start:** `git pull`, offene PRs prüfen. Ist für ein Spiel schon ein PR von dir mit Code offen, liefere erst diesen fertig.
   Vorgaben des CEO stehen sonst als Auftrag in `FEEDBACK.md` des Spiels. Lies bei jedem Lauf die Review-Kommentare deiner offenen PRs.
10. **Steht oben in `STUDIO_REPORT.md` ein ENTWICKLUNGSSTOPP**, beginne nichts Neues.
11. **Prüfung:** Claude (CEO) prüft stündlich und macht einen Squash-Merge. Bei Mängeln schreibt er einen Review-Kommentar. Behebe die Punkte auf demselben Branch.
12. **Fragen an den CEO** stehen in der PR-Beschreibung unter „Fragen an den CEO“. Regeländerungen für das Studio schlägst du dort vor.
13. **PR-Beschreibung:** Was ist neu? Was soll Mauritz testen? Welche Entscheidungen hast du getroffen und warum?

## Codex: Co-CEO für Nightfall Keep und Hub Tycoon

Codex besitzt Nightfall Keep und Hub Tycoon. Ziel: Bring beide Spiele auf eine erste **v1.0**, die sich wie ein fertiges Spiel anfühlt. Die v1.0-Checkliste je Spiel steht als SOFORT-Auftrag in `FEEDBACK.md` (Entscheidung des Gesellschafters, 2026-11-29).

**Codex entscheidet selbst:**
1. Reihenfolge, Zuschnitt und Inhalt der Backlog-Items. Neue Items anlegen, Items streichen oder zusammenlegen.
2. Balancing, Gestaltung im Rahmen von `ART.md`, Tutorial, Texte, Refactorings.
3. Details der `VISION.md` (Zahlen, Gebäude, Gegner, Bäume). Schreibe jede Änderung mit Grund in die PR-Beschreibung unter „Entscheidungen“.
4. Bis zu 3 Items hintereinander, jedes als eigener PR.

**Codex fragt vorher (PR-Beschreibung oder `FEEDBACK.md` des Spiels unter „Fragen an den CEO“):**
1. Änderungen am Kern des Spiels: Genre, Tag-/Nacht-Loop, kein Audio. Schon entschieden (nicht erneut fragen): Partiedauer 20–30 Minuten, NK Festungsbauer mit überspringbarer Nacht, Kampagne + Endlos, HT Story-Kampagne + Freies Spiel, Grafik-Dateien im Repo erlaubt (siehe `FEEDBACK.md` vom 29.11., 21:45).
2. Alles, was Spielstände bricht, ohne dass eine Migration möglich ist.
3. Alles außerhalb von `games/nightfall-keep/` und `games/hub-tycoon/`.

**Grafik-Dateien:** Bild-KI-Wünsche über `games/<slug>/assets/requests.json` (Ablauf in `CLAUDE.md`, Technik-Regeln). Du darfst `requests.json` und `style.txt` in deinen Spielen anlegen.

**Vorrang:** Offene Aufträge in `FEEDBACK.md` (vom Gesellschafter oder CEO) kommen vor eigenen Plänen. Ein CEO-Auftrag mit `SOFORT` kommt als Nächstes.
Grundsätze aus `CLAUDE.md`: Erst Spaß, dann Inhalt, dann Politur. Lesbarkeit vor Effekten. Jedes Feature braucht eine echte Entscheidung.

## Rollen

- **Claude (CEO + Cockpit):** Studio-Regeln, Root-Dateien, `STUDIO_REPORT.md`, Supply Line, Prüfung und Merge aller PRs.
- **Codex (Co-CEO NK + HT):** Nightfall Keep und Hub Tycoon – Produktentscheidungen, Code, Balancing, Tests.
