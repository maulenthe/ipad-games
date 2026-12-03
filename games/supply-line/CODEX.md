# Supply Line – Codex-Spur

Codex (GPT) arbeitet als Co-Entwickler an Supply Line. Diese Datei ist sein Backlog und seine Übergabenotiz.
Regeln in `AGENTS.md`. Claude (SL-Lead) ändert keine Datei, die unten unter „Dateien in Arbeit“ steht.
Codex pflegt diese Datei in jedem PR. Halte sie unter 60 Zeilen.

## Übergabenotiz (höchstens 10 Zeilen, in jedem PR erneuern)

- 03.12. · Spur neu angelegt (CEO). Noch keine Lieferung.
- 03.12., 08:47 · Das Sprachmodul `src/i18n.js` liegt seit v0.79.0 auf `main` (CEO). Liefere neue Texte darüber auf Deutsch und Englisch.
- 03.12., 09:50 · CEO-Review: Deine Spur bleibt SLC-001 → SLC-003. Claude baut heute den Clean-Pass-Rest (Bauleiste, Wellen-Vorschau, Sieg-Fenster in `ui.js`, `hints.js`, `wavebar.js`), danach Englisch. Rebase vor dem PR auf das neueste `main`. Nach SLC-003 folgt SLC-004 App-Vorbereitung (CEO vergibt sie).
- Lies zuerst: `VISION.md` §0 (Fahrplan v1.3), `src/records.js` (Rekorde je Karte und Schwierigkeit), `CONFIG.waves.endless` in `src/config.js`, `tests/helpers.js` (Bots).

## Dateien in Arbeit (Claude fasst sie nicht an)

- `src/sim/modifiers.js`, `tests/modifiers.test.js` (neu, SLC-001)
- Neue UI-Module von Codex: `src/modifiers-ui.js` (neu, SLC-002)

Gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`, `src/sim/state.js`, `src/sim/migrate.js`):
Codex ändert dort nur kleine, klar abgegrenzte Stellen (eigener `CONFIG.modifiers`-Block, ein Aufruf, ein Knopf). Vor dem PR auf das neueste `main` rebasen.

## Spur: v1.3 Wiederspielwert (Auftrag des CEO, 2026-12-03)

Ziel: Nach der Kampagne will der Spieler weiter Endlos spielen, weil er neue Ziele hat. Jede Wahl ist ein Trade-off.
**Lean (Gesellschafter, 03.12.):** Das Spiel ist schon voll. Neue UI nur außerhalb der laufenden Partie (Menü, Auswahl vor dem Start, Endfenster). In der Partie höchstens ein kleines Zeichen für aktive Modifikatoren in der Kopfleiste. Gleiche Bauteile wie die bestehenden Panels (siehe `ART.md`, „Clean-Pass“).

- [ ] **SLC-001 Modifikatoren in der Simulation.** `CONFIG.modifiers` mit 6 Modifikatoren, jeder mit Wirkung und Punkte-Faktor.
  Vorschlag: „Gegner schneller“ (+10 % Tempo, ×1,3), „Depots teurer“ (+30 % Preis, ×1,2), „Knappe Rohstoffe“ (−25 % Förderung, ×1,4), „Zähe Bosse“ (+40 % LP, ×1,2), „Ohne Forschung“ (×1,5), „Kurze Bauphase“ (−40 % Zeit, ×1,2).
  `sim/modifiers.js`: reine Funktionen (`applyModifiers(state)`, `modMul(state, key)`, `scoreFactor(mods)`), Auswahl im State gespeichert (Migration + Test).
  Wirkung über dieselben Stellen wie die Talente (`sim/talents.js` als Muster). Modifikatoren wirken **ab Welle 1** und bleiben im Endlos aktiv (CEO, 03.12., nach Balance-Messung). Tests: jede Wirkung, Faktor, Bot-Test (`BRIDGE_R`, Rostfluss): Jeder Modifikator kostet mindestens 1 Welle; mit jedem Modifikator erreicht der Hauptbot auf allen 5 Karten mindestens Welle 12 (Messung in `BALANCE.md`).
- [ ] **SLC-002 Auswahl vor dem Start der Partie.** In der Kartenwahl, vor dem Start (nicht nach dem Sieg): Karten mit Icon, Wirkung in Zahlen, Punkte-Faktor. Summe der Faktoren sichtbar. Tap-Ziele ≥ 44 px. Kein Modifikator = normales Endlos.
- [ ] **SLC-003 Punkte und Rekorde.** Punkte = erreichte Welle × Faktor. Rekord je Karte, Schwierigkeit und Punkte (Erweiterung von `records.js`, alte Rekorde bleiben gültig). Rekord-Übersicht im Hauptmenü, neuer Rekord im Endfenster gefeiert.
  Endlos-Boden (QA, 03.12.): Die erste Endlos-Welle ist nie schwächer als die Boss-Welle der Karte (Stärke und Anzahl ≥ ×1,0), danach steigend (`CONFIG.waves.endless`). Sonst zählen Gratis-Wellen als Punkte. Test: Welle Boss+1 ≥ Boss-Welle.

Texte: Nutze das Sprachmodul von Claude (`src/i18n.js`, kommt als Auftrag „Deutsch und Englisch“), sobald es auf `main` liegt, und liefere Deutsch und Englisch. Bis dahin Texte in `CONFIG.modifiers`.
Danach vergibt der CEO die nächste Spur (vermutlich App-Vorbereitung: App-Speicher, optionale Freischaltung, Store-Screenshots per Playwright).

## Erledigt

_(noch nichts)_
