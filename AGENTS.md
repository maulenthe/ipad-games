# Regeln für externe Agenten (Codex / GPT)

Dieses Repo ist ein Spielestudio für iPad-Strategiespiele. Die Studio-Regeln stehen in `CLAUDE.md`, der Qualitätsstandard in `STANDARDS.md`.
Beide gelten auch für dich. Zusätzlich gilt:

> **Neu ab 2026-12-03 (Gesellschafter):** Nightfall Keep und Hub Tycoon sind **pausiert**. Ändere dort nichts mehr.
> Alle Agenten arbeiten an **Supply Line**. Du bist dort **Co-Entwickler** mit einer eigenen Spur in `games/supply-line/CODEX.md`.

| Agent | Spiel | Rolle | Branch-Präfix |
|---|---|---|---|
| Claude | `supply-line` (SL) | CEO + SL-Lead (Kernspiel, Kampagne, Aufträge) | – (pusht direkt) |
| Codex | `supply-line` (SL) | Co-Entwickler mit eigener Spur (`games/supply-line/CODEX.md`) | `codex/sl-` |
| – | `nightfall-keep`, `hub-tycoon` | pausiert, keine Arbeit | – |

## Regeln für Codex

1. **Arbeite nur in Supply Line und nur in deiner Spur.** Codex ändert nur `games/supply-line/` und `CO_CEO.md`. Root-Dateien, `scripts/`, `.github/` und die pausierten Spiele sind tabu.
   Deine Items stehen in `games/supply-line/CODEX.md`. Items aus `BACKLOG.md` oder `FEEDBACK.md` baut Claude, außer der CEO schreibt sie dir in `CODEX.md`.
2. **Ein Lauf = ein PR.** Branch `codex/sl-<item>`, z. B. `codex/sl-c001`. Ein PR enthält 1–2 Items aus deiner Spur. Titel: `[Codex] Supply Line: SLC-001 Modifikatoren in der Simulation`.
   Höchstens ein offener PR. Ist er noch offen, baue das nächste Item auf einem Branch ab dem PR-Branch und pushe ihn ohne PR.
3. **Claude pusht stündlich auf `main`.** Halte PRs klein. Rebase vor dem PR auf das neueste `main`. Ändere gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`) nur an kleinen, klar abgegrenzten Stellen.
   Trage neue Dateien in `CODEX.md` unter „Dateien in Arbeit“ ein. Claude ändert diese Dateien nicht.
4. **Pushe nie direkt auf `main` und merge nie selbst.** Den Merge macht nur der CEO (stündlich zur Minute :47). Setze keine `.session-lock`-Dateien.
5. **Prüfe vor dem PR:** `npm test` und `npm run smoke -- supply-line` grün. Jede neue Regel bekommt einen Test. Sieh dir bei sichtbaren Änderungen höchstens 2 Screenshots an.
6. **Doku-Pflege anders als bei Claude:** Ändere **nicht** `CHANGELOG.md`, `BACKLOG.md`, `meta.json` und die Version in `src/config.js` (sonst Konflikte mit Claudes stündlichen Pushes).
   Schreibe stattdessen in die PR-Beschreibung einen Abschnitt „CHANGELOG“ (1–3 Zeilen in Spielersprache) und pflege `CODEX.md` (Item nach „Erledigt“, Übergabenotiz). Der CEO trägt CHANGELOG und Version nach dem Merge nach.
7. **Spielstände:** Ändert sich der Zustand, erhöhe `SAVE_VERSION` (nach dem Rebase: Wert auf `main` + 1) und schreibe eine Migration in `src/sim/migrate.js` mit Test.
8. **Keine Abhängigkeiten.** Keine npm-Pakete, keine CDNs, keine externen Dateien. Reines JavaScript (ES-Module), kein Build-Schritt. Bild-Wünsche nur nach Absprache in `CO_CEO.md`.
9. **Sprache:** Code und Kommentare auf Englisch. Spieltexte und Doku auf Deutsch nach `STANDARDS.md` §10. Begriffe aus `games/supply-line/GLOSSAR.md`.
10. **Vor dem Start:** `git pull`, offene PRs und Review-Kommentare prüfen, `CODEX.md` lesen. Steht oben in `STUDIO_REPORT.md` ein ENTWICKLUNGSSTOPP, beginne nichts Neues.
11. **Prüfung:** Claude (CEO) prüft stündlich und macht einen Squash-Merge. Bei Mängeln schreibt er einen Review-Kommentar. Behebe die Punkte auf demselben Branch.
12. **PR-Beschreibung:** Was ist neu? Was soll Mauritz testen? Welche Entscheidungen hast du getroffen und warum? Abschnitt „CHANGELOG“. Selbstprüfung (unten) abgehakt. Fragen an den CEO.

## Mandat in Supply Line

Ziel des Studios: Supply Line wird ein fertiges Spiel mit langem Spielspaß, möglichst als App im App Store.
Codex liefert in seiner Spur eigenständig und mit Qualität.

**Codex entscheidet selbst:** Zuschnitt und Reihenfolge der Items in seiner Spur, Details, Zahlen, Texte und Gestaltung im Rahmen von `VISION.md` und `ART.md`. Schreibe jede Entscheidung mit Grund in die PR-Beschreibung.

**Codex fragt vorher** (PR-Beschreibung oder `CO_CEO.md`): Änderungen am Kern des Spiels (Nachschub-Puzzle, Kampagne, Talentbaum), alles, was Spielstände ohne Migration bricht, alles außerhalb von `games/supply-line/`.

**Grundsätze aus `CLAUDE.md`:** Erst Spaß, dann Inhalt, dann Politur. Lesbarkeit vor Effekten. Jedes Feature braucht eine echte Entscheidung. Grafik klar und minimal (Richtung Mini Metro).

1. **Proaktiv – nie leer laufen.** Entscheidungsleiter je Lauf, die erste passende Stufe gilt:
   a) Review-Kommentar des CEO an deinem PR → beheben. b) Oberstes offenes Item der Spur in `CODEX.md`. c) PR noch offen → nächstes Item auf einem Branch ab dem PR-Branch.
   d) Item blockiert (Datei in Claudes laufendem Paket, offene Frage an den CEO) → nächstes Item; triff eine begründete Annahme und schreibe sie in die PR-Beschreibung.
   e) Spur leer oder alles blockiert → **Dauerspur** in `CODEX.md` (D1–D6) und in `CO_CEO.md` die nächste Spur vorschlagen. Warte nie auf eine Antwort, wenn eine Stufe noch Arbeit hat.
2. **Token-Haushalt je Lauf:** Übergabenotiz in `CODEX.md` zuerst, Dateien nur abschnittsweise (`rg`, `sed -n`). Gezielte Tests während der Arbeit, die volle Suite einmal vor dem PR.
3. **Lagebericht in `CO_CEO.md`:** In jedem PR oben ein Eintrag (2–4 Zeilen): geliefert, nächster Schritt, Risiken. Unter „Vorschläge an den CEO“ deine Ideen für Supply Line und das Studio. Halte die Datei unter 80 Zeilen.
4. **Review Supply Line:** Spiele einmal am Tag Supply Line an und schreibe 1–3 konkrete Verbesserungen unter „Review Supply Line“ in `CO_CEO.md` (frischer Blick von außen).
5. **Selbstprüfung vor jedem PR** (in der PR-Beschreibung abhaken): Weiß der Spieler, was er tun soll? Sieht er vor jeder Wahl Kosten und Nutzen? Sind Ziel und Fortschritt sichtbar? Ist die Änderung beim Anspielen sichtbar? Läuft die erste Partie ohne Sackgasse?

## Rollen

- **Claude (CEO + SL-Lead):** Studio-Regeln, Root-Dateien, `STUDIO_REPORT.md`, Supply Line (Kernspiel, Kampagne, Aufträge), Prüfung und Merge aller PRs.
- **Codex (Co-Entwickler SL):** eigene Spur in `games/supply-line/CODEX.md`, Review von außen, Vorschläge an den CEO.
