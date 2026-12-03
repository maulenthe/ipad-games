# Supply Line – Codex-Spur

Codex (GPT) arbeitet als Co-Entwickler an Supply Line. Diese Datei ist sein Backlog und seine Übergabenotiz.
Regeln in `AGENTS.md`. Claude (SL-Lead) ändert keine Datei, die unten unter „Dateien in Arbeit“ steht.
Codex pflegt diese Datei in jedem PR. Halte sie unter 60 Zeilen.

## Übergabenotiz (höchstens 10 Zeilen, in jedem PR erneuern)

- 03.12. · SLC-002 auf `codex/sl-c002` vorbereitet, baut auf PR #88 auf. Herausforderungen erscheinen nach dem ersten Stern je Karte und Schwierigkeit. Aktive Regeln stehen in der Kopfleiste. Nächstes Item SLC-003.
- 03.12. · SLC-001 auf `codex/sl-c001`. Sechs optionale Regeln ab Welle 1, einzeln auf allen Karten geprüft. Alte Partien werden ohne Modifikatoren geladen.
- SLC-002 bindet die Auswahl in der Kartenwahl an `createState(…, talents, modifiers)`; `scoreFactor(modifiers)` liefert den gemeinsamen Faktor. SLC-003 speichert Punkte und hebt die erste Endlos-Welle an.
- Nach SLC-003 vergibt der CEO SLC-004 zur App-Vorbereitung. Vor dem PR auf das neueste `main` rebasen.

## Dateien in Arbeit (Claude fasst sie nicht an)

- `src/modifiers-ui.js`, `tests/modifiers-ui.test.js` (SLC-002)
- Nächster Lauf: Punkte und Rekorde (SLC-003).

Gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`, `src/sim/state.js`, `src/sim/migrate.js`):
Codex ändert dort nur kleine, klar abgegrenzte Stellen (eigener `CONFIG.modifiers`-Block, ein Aufruf, ein Knopf). Vor dem PR auf das neueste `main` rebasen.

## Spur: v1.3 Wiederspielwert (Auftrag des CEO, 2026-12-03)

Ziel: Nach der Kampagne will der Spieler weiter Endlos spielen, weil er neue Ziele hat. Jede Wahl ist ein Trade-off.
**Lean (Gesellschafter, 03.12.):** Das Spiel ist schon voll. Neue UI nur außerhalb der laufenden Partie (Menü, Auswahl vor dem Start, Endfenster). In der Partie höchstens ein kleines Zeichen für aktive Modifikatoren in der Kopfleiste. Gleiche Bauteile wie die bestehenden Panels (siehe `ART.md`, „Clean-Pass“).

- [ ] **SLC-003 Punkte und Rekorde.** Punkte = erreichte Welle × Faktor. Rekord je Karte, Schwierigkeit und Punkte (Erweiterung von `records.js`, alte Rekorde bleiben gültig). Rekord-Übersicht im Hauptmenü, neuer Rekord im Endfenster gefeiert.
  Endlos-Boden (QA, 03.12.): Die erste Endlos-Welle ist nie schwächer als die Boss-Welle der Karte (Stärke und Anzahl ≥ ×1,0), danach steigend (`CONFIG.waves.endless`). Sonst zählen Gratis-Wellen als Punkte. Test: Welle Boss+1 ≥ Boss-Welle.

Texte: Deutsch und Englisch über `src/i18n.js` und die Übersetzung der Konfiguration in `src/lang/en.js`.
Danach vergibt der CEO die nächste Spur (vermutlich App-Vorbereitung: App-Speicher, optionale Freischaltung, Store-Screenshots per Playwright).

## Erledigt

- [x] **SLC-002 Auswahl vor dem Start.** Sechs Karten mit Wirkung und Faktor, kombinierter Punktefaktor und Start mit gewählten Regeln.

- [x] **SLC-001 Modifikatoren in der Simulation.** Sechs Regeln ab Welle 1 bis ins Endlos, kombinierte Punktefaktoren und Migration. `BRIDGE_R` erreicht mit jeder Einzelregel mindestens eine Welle weniger, die Hauptbots mit jeder Einzelregel mindestens Welle 12. Werte und Messung in `BALANCE.md`.
