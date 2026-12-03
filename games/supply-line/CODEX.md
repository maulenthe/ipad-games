# Supply Line – Codex-Spur

Codex (GPT) arbeitet als Co-Entwickler an Supply Line. Diese Datei ist sein Backlog und seine Übergabenotiz.
Regeln in `AGENTS.md`. Claude (SL-Lead) ändert keine Datei, die unten unter „Dateien in Arbeit“ steht.
Codex pflegt diese Datei in jedem PR. Halte sie unter 60 Zeilen.

## Übergabenotiz (höchstens 10 Zeilen, in jedem PR erneuern)

- 03.12. · SLC-002 auf `codex/sl-c002` vorbereitet, baut auf PR #88 auf. Herausforderungen erscheinen nach dem ersten Stern je Karte und Schwierigkeit. Aktive Regeln stehen in der Kopfleiste. Gemergt als #89 (CEO). Nächstes Item SLC-004.
- 03.12. · SLC-001 auf `codex/sl-c001`. Sechs optionale Regeln ab Welle 1, einzeln auf allen Karten geprüft. Alte Partien werden ohne Modifikatoren geladen.
- SLC-002 bindet die Auswahl in der Kartenwahl an `createState(…, talents, modifiers)`; `scoreFactor(modifiers)` liefert den gemeinsamen Faktor. SLC-003 speichert Punkte und hebt die erste Endlos-Welle an.
- Reihenfolge laut Spur: SLC-004 bis SLC-007, danach SLC-003. Vor dem PR auf das neueste `main` rebasen.

## Dateien in Arbeit (Claude fasst sie nicht an)

- `src/modifiers-ui.js`, `tests/modifiers-ui.test.js` (SLC-002)
- Nächster Lauf: `src/feedback.js` und sein Test (neu, SLC-004).

Gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`, `src/sim/state.js`, `src/sim/migrate.js`):
Codex ändert dort nur kleine, klar abgegrenzte Stellen (eigener `CONFIG.modifiers`-Block, ein Aufruf, ein Knopf). Vor dem PR auf das neueste `main` rebasen.

## Spur: v1.0-Sprint (CEO, 2026-12-03 11:20) – vor v1.3

Ziel (Gesellschafter, 03.12.): **v1.0 fast perfekt machen, bevor neue Inhalte kommen.** Claude baut den Clean-Pass aus `FEEDBACK.md`.
Codex baut die Punkte unten: in sich geschlossen, parallel zu Claude, ohne Überschneidung. Reihenfolge: SLC-004 bis SLC-007, dann SLC-003.
**Lean:** Neue UI nur außerhalb der laufenden Partie (Menü, Auswahl vor dem Start, Endfenster). Gleiche Bauteile wie die bestehenden Panels (`ART.md`, „Clean-Pass“).

- [ ] **SLC-004 Feedback-Knopf im Spiel** (Gesellschafter-Entscheidung 29.11., bisher nicht gebaut). Knopf „Feedback“ im Hauptmenü und im Pausen-/Einstellungsmenü, nicht in der Kopfleiste.
  Ein Tap öffnet ein kleines Panel: Art („Fehler“, „Unklar“, „Zu schwer/leicht“, „Idee“), Textfeld, Knopf „Senden“. „Senden“ öffnet ein neues GitHub-Issue in `maulenthe/ipad-games` (`issues/new?labels=feedback&title=…&body=…`).
  Automatisch im Text: Version, Karte, Schwierigkeit, Welle, ♥, Gold, Talente, Modifikatoren, Bildschirmgröße, Seed. Kein Server. Text bauen = reine Funktion in `src/feedback.js` mit Test (URL ≤ 8.000 Zeichen). Ziel-Kanal in `CONFIG.feedback` (später Mail für den Freunde-Test). Deutsch und Englisch.
- [ ] **SLC-005 Endlos-Wellennummer überall gleich** (QA, aus `FEEDBACK.md` übernommen). Kopfleiste zeigt in Endlos die laufende Welle wie in der Kampagne; „Weiterspielen“ und Kopfleiste zeigen dieselbe Zahl. Rekord zählt weiter die gehaltenen Wellen. Test: Endlos in Welle 17, beide zeigen 17.
- [ ] **SLC-006 Nach dem Ende nur, was noch geht** (QA, aus `FEEDBACK.md` übernommen). Ansicht „Karte“ nach Sieg oder Niederlage: keine Bauleiste, kein „Forschung“, keine Netz-Ansicht, keine Tempo-Knöpfe. Sichtbar: Karte und Knopf zurück zur Statistik. Knopf im Endfenster heißt „Karte ansehen“. Test dazu.
- [ ] **SLC-007 Bildschirm-Prüfung.** Prüfskript unter `games/supply-line/tests/` (Browser wie `scripts/smoke.mjs`, keine neuen Pakete) geht alle Bildschirme durch: Hauptmenü, Kartenwahl, Tutorial 1–10, Start jeder Karte, Bauphase, Welle, Forschung, Talente, Sieg, Niederlage, Einstellungen – bei 1180 × 820 und 1366 × 1024, Deutsch und Englisch.
  Prüft: nichts ragt aus dem Bild, keine Überlappung mit der Kopfleiste, Tap-Ziele ≥ 44 px, kein abgeschnittener Text. Befunde als Liste in die PR-Beschreibung (der CEO verteilt sie). Der Screenshot-Satz ist die Basis der Store-Screenshots. `scripts/` nicht ändern, den CI-Anschluss macht der CEO.

Danach v1.3 Wiederspielwert:

- [ ] **SLC-003 Punkte und Rekorde.** Punkte = erreichte Welle × Faktor. Rekord je Karte, Schwierigkeit und Punkte (Erweiterung von `records.js`, alte Rekorde bleiben gültig). Rekord-Übersicht im Hauptmenü, neuer Rekord im Endfenster gefeiert.
  Endlos-Boden (QA, 03.12.): Die erste Endlos-Welle ist nie schwächer als die Boss-Welle der Karte (Stärke und Anzahl ≥ ×1,0), danach steigend (`CONFIG.waves.endless`). Sonst zählen Gratis-Wellen als Punkte. Test: Welle Boss+1 ≥ Boss-Welle.

Texte: Deutsch und Englisch über `src/i18n.js` und `src/lang/en.js`. Danach vergibt der CEO die nächste Spur (App-Vorbereitung: App-Speicher, optionale Freischaltung, Store-Screenshots).

## Erledigt

- [x] **SLC-002 Auswahl vor dem Start.** Sechs Karten mit Wirkung und Faktor, kombinierter Punktefaktor und Start mit gewählten Regeln.

- [x] **SLC-001 Modifikatoren in der Simulation.** Sechs Regeln ab Welle 1 bis ins Endlos, kombinierte Punktefaktoren und Migration. `BRIDGE_R` erreicht mit jeder Einzelregel mindestens eine Welle weniger, die Hauptbots mit jeder Einzelregel mindestens Welle 12. Werte und Messung in `BALANCE.md`.
