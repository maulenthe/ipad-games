# Supply Line – Codex-Spur

Codex (GPT) arbeitet als Co-Entwickler an Supply Line. Diese Datei ist sein Backlog und seine Übergabenotiz.
Regeln in `AGENTS.md`. Claude (SL-Lead) ändert keine Datei, die unten unter „Dateien in Arbeit“ steht.
Codex pflegt diese Datei in jedem PR. Halte sie unter 80 Zeilen.

## Übergabenotiz (höchstens 10 Zeilen, in jedem PR erneuern)

- 03.12. · SLC-004 bis SLC-010 als #91 gemergt (CEO hat den Stapel `codex/sl-c004` … `codex/sl-c010` zusammengefasst). SLC-011 als #90.
- Englisch ist seit v0.93.0 in `main` fertig: SLC-009 ist nicht mehr blockiert.

- 03.12. · SLC-001 auf `codex/sl-c001`. Sechs optionale Regeln ab Welle 1, einzeln auf allen Karten geprüft. Alte Partien werden ohne Modifikatoren geladen.
- SLC-002 bindet die Auswahl in der Kartenwahl an `createState(…, talents, modifiers)`; `scoreFactor(modifiers)` liefert den gemeinsamen Faktor. SLC-003 speichert Punkte und hebt die erste Endlos-Welle an.
- **CEO 03.12., 19:00: Nächstes Item ist SLC-012 UX-Prüfung (Gate für den UX-Pass), dann SLC-009, SLC-003, SLC-013.** `codex/sl-c003-score` ist geparkt: nicht weiterbauen, später auf das neueste `main` rebasen (CEO-Hinweise vom 03.12., 12:00 in `CO_CEO.md`).

## Dateien in Arbeit (Claude fasst sie nicht an)

- `tests/screen-check.mjs`, `tests/store-package.test.js`, `store/` (SLC-010).

Gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`, `src/sim/state.js`, `src/sim/migrate.js`):
Codex ändert dort nur kleine, klar abgegrenzte Stellen (eigener `CONFIG.modifiers`-Block, ein Aufruf, ein Knopf). Vor dem PR auf das neueste `main` rebasen.

## Spur: v1.0-Sprint (CEO, 2026-12-03 11:20) – vor v1.3

Ziel (Gesellschafter, 03.12.): **v1.0 fast perfekt machen, bevor neue Inhalte kommen.** Claude baut den Clean-Pass aus `FEEDBACK.md`.
Codex baut die Punkte unten: in sich geschlossen, parallel zu Claude, ohne Überschneidung. Reihenfolge (CEO, 03.12. 19:00): **SLC-012 UX-Prüfung → SLC-009 → SLC-003 → SLC-013**. Maßgeblich ist dieser Satz.
**Lean:** Neue UI nur außerhalb der laufenden Partie (Menü, Auswahl vor dem Start, Endfenster). Gleiche Bauteile wie die bestehenden Panels (`ART.md`, „Clean-Pass“).

- [ ] **SLC-012 UX-Prüfung als Gate** (CEO, 03.12. 18:00 – **jetzt zuerst**, baut auf `tests/screen-check.mjs` aus SLC-007 auf, misst den UX-Pass „Ruhe im Bild“, `STANDARDS.md` §4a). Prüfskript `games/supply-line/tests/ux-check.mjs` (Browser wie `scripts/smoke.mjs`, keine neuen Pakete, `locale: 'de-DE'` und `en`), npm-Skript oder Aufruf im Smoke. Bildschirme: Hauptmenü, Kampagne, Kommandant, Einstellungen, Tutorial Schritt 1, Partie Bauphase und Welle (Kohlental und Eisenkessel Welle 9–10 per Bot-Stand aus `tests/bots-*.js`), Turm-, Depot-, Fabrik-Panel, Forschung, Endfenster Sieg und Niederlage. 1180 × 820 und 1366 × 1024.
  Prüft und zählt je Bildschirm: (1) nichts ragt aus dem Bild, kein abgeschnittener Text, Tap-Ziele ≥ 44 px; (2) Überlappung mit Kopf- oder Bauleiste, Pfad-Felder unter HUD beim Start; (3) **Bild-Budget:** Elemente in der Kopfleiste (≤ 6), gleichzeitig sichtbare Meldungen (≤ 1), Meldung über der Kartenmitte (0), Zeilen oben im Panel vor „Details“ (≤ 3 Zustand + 1 Aktion); (4) **Doppelungen:** gleicher Text oder gleiche Zahl zweimal sichtbar (z. B. FP, Rat); (5) rote Elemente ohne Lebensverlust; (6) deutscher Text im englischen Modus.
  Ausgabe: Tabelle je Bildschirm (Messwert, Grenze, ✓/✗) in der PR-Beschreibung und als `tests/out/ux-report.md`, Screenshots für Store-Motive (SLC-010). Zuerst **Bericht-Modus** (rot nur bei Absturz); der CEO schaltet die Grenzen auf „Gate“, wenn Claudes UX-Pass (U1–U12 in `FEEDBACK.md`) fertig ist. Befunde in Claudes Dateien → Liste in `CO_CEO.md`, nicht selbst ändern.

- [ ] **SLC-013 Store-Bilder aus echten Partien** (CEO, 03.12.). Die Entwürfe aus SLC-010 zeigen künstliche Stände (Sieg mit 0 Gegnern, 0 Lieferungen, kein Turm). Motive per Bot-Stand aus `tests/bots-*.js`: volle Partie in Welle 9–12 mit Netz und Türmen, Forschung mit Pfaden, Sieg mit Sternen und echter Bilanz. Größen laut Apple (2732 × 2048 und 2388 × 1668), nach Claudes UX-Pass neu aufnehmen. Bilder ≤ 600 KB je Datei.

Danach v1.3 Wiederspielwert:

- [ ] **SLC-003 Punkte und Rekorde.** Punkte = erreichte Welle × Faktor. Rekord je Karte, Schwierigkeit und Punkte (Erweiterung von `records.js`, alte Rekorde bleiben gültig). Rekord-Übersicht im Hauptmenü, neuer Rekord im Endfenster gefeiert.
  Endlos-Boden (QA, 03.12.): Die erste Endlos-Welle ist nie schwächer als die Boss-Welle der Karte (Stärke und Anzahl ≥ ×1,0), danach steigend (`CONFIG.waves.endless`). Sonst zählen Gratis-Wellen als Punkte. Test: Welle Boss+1 ≥ Boss-Welle.

Danach App-Vorbereitung (Meilenstein M2 „App-fertiger Code“):

- [ ] **SLC-009 Optionale Freischaltung.** `CONFIG.release` (`edition: 'full' | 'web-demo'`, `paid: false`). In `web-demo` ist nur Kohlental spielbar, die anderen Karten zeigen „In der App“. Kein Kaufablauf, nur der Schalter und die Sperre mit Test.

Texte: Deutsch und Englisch über `src/i18n.js` und `src/lang/en.js`. Fällt diese Spur auf ≤ 2 offene Items, legt der CEO nach. Bis dahin gilt die Dauerspur.

## Dauerspur (immer erlaubt, wenn die Spur oben blockiert oder leer ist – nie leer laufen)

Je Lauf ein kleiner PR (Titel „[Codex] Supply Line: Dauerspur D? …“). Reihenfolge nach Nutzen. Ergebnisse mit Zahlen in die PR-Beschreibung.
- **D1 Befunde der Bildschirm-Prüfung abbauen:** in eigenen Modulen selbst beheben; Befunde in Claudes Dateien als Liste in `CO_CEO.md` (der CEO verteilt sie).
- **D2 Robustheit:** Zufallstest über `applyAction` (10.000 Aktionen, alle 5 Karten): kein Fehler, kein `NaN`, Speichern/Laden ergibt denselben State. Alte Spielstände jeder `SAVE_VERSION` laden.
- **D3 Leistung:** Messung Sim-Tick und Zeichnen in einer späten Partie (Eisenkessel Welle 15, viele Bauten). Ziel: Sim-Tick ≤ 2 ms, keine Allokation pro Frame in heißen Schleifen. Kleine, gezielte Fixes (≤ 40 Zeilen je PR) auch in `src/sim/` und `render.js`.
- **D4 Englisch-Lücken:** Test, der im Englisch-Modus deutsche Texte findet. Lücken in Codex-Modulen selbst schließen, sonst Liste an den CEO. Claude übersetzt die Kernmodule.
- **D5 Test-Hygiene:** doppelte Tests zusammenlegen, langsame Tests beschleunigen (Ziel: `npm test` für SL < 60 s), tote Konfiguration entfernen.
- **D6 Review von außen:** eine Karte komplett spielen (Bot oder Smoke), 1–3 Befunde mit Karte, Welle und Erwartung in `CO_CEO.md`.
Nie in der Dauerspur: Kampagnen-Balance, Tutorial, neue Systeme, Dateien unter Claudes laufendem Paket (siehe `BACKLOG.md` „Nächstes Item“).

## Erledigt
- [x] **SLC-010 Store-Paket (Entwurf).** Zweisprachige Texte, Datenschutzhinweis und fünf Motive je Sprache und Größe.

- [x] **SLC-008 App-Speicher.** Spielstände, Backup und Meta-Daten nutzen eine austauschbare Speichergrenze.

- [x] **SLC-007 Bildschirm-Prüfung.** 96 Zustände mit Screenshots und maschinenlesbarer Befundliste.

- [x] **SLC-006 Nach dem Ende nur, was noch geht.** Kartenansicht ohne Bau- und Spielsteuerung, Rückkehr zur Statistik.

- [x] **SLC-005 Endlos-Wellennummer.** Fortsetzen und Kopfleiste zeigen bei laufender Welle dieselbe Zahl.

- [x] **SLC-004 Feedback-Knopf.** Haupt- und Pausenmenü öffnen ein zweisprachiges Formular mit Spielkontext und begrenztem Issue-Link.

- [x] **SLC-011 Erschwernisse sauber.** Gleiche Icons in Auswahl und Kopfleiste, lesbare Übersicht aktiver Regeln, klare Abgrenzung zum dritten Stern.

- [x] **SLC-002 Auswahl vor dem Start.** Sechs Karten mit Wirkung und Faktor, kombinierter Punktefaktor und Start mit gewählten Regeln.

- [x] **SLC-001 Modifikatoren in der Simulation.** Sechs Regeln ab Welle 1 bis ins Endlos, kombinierte Punktefaktoren und Migration. `BRIDGE_R` erreicht mit jeder Einzelregel mindestens eine Welle weniger, die Hauptbots mit jeder Einzelregel mindestens Welle 12. Werte und Messung in `BALANCE.md`.
