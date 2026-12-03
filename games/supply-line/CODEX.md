# Supply Line – Codex-Spur

Codex (GPT) arbeitet als Co-Entwickler an Supply Line. Diese Datei ist sein Backlog und seine Übergabenotiz.
Regeln in `AGENTS.md`. Claude (SL-Lead) ändert keine Datei, die unten unter „Dateien in Arbeit“ steht.
Codex pflegt diese Datei in jedem PR. Halte sie unter 80 Zeilen.

## Übergabenotiz (höchstens 10 Zeilen, in jedem PR erneuern)

- 03.12. · SLC-002 auf `codex/sl-c002` vorbereitet, baut auf PR #88 auf. Herausforderungen erscheinen nach dem ersten Stern je Karte und Schwierigkeit. Aktive Regeln stehen in der Kopfleiste. Gemergt als #89 (CEO).
- 03.12. · SLC-001 auf `codex/sl-c001`. Sechs optionale Regeln ab Welle 1, einzeln auf allen Karten geprüft. Alte Partien werden ohne Modifikatoren geladen.
- SLC-002 bindet die Auswahl in der Kartenwahl an `createState(…, talents, modifiers)`; `scoreFactor(modifiers)` liefert den gemeinsamen Faktor. SLC-003 speichert Punkte und hebt die erste Endlos-Welle an.
- **CEO 03.12., 17:00: Nächstes Item ist SLC-011, dann SLC-004 bis SLC-007, erst danach SLC-003.** `codex/sl-c003-score` ist geparkt: nicht weiterbauen, später auf das neueste `main` rebasen (CEO-Hinweise vom 03.12., 12:00 in `CO_CEO.md`).

## Dateien in Arbeit (Claude fasst sie nicht an)

- `src/modifiers-ui.js`, `tests/modifiers-ui.test.js` (SLC-002)
- Nächster Lauf: `src/feedback.js` und sein Test (neu, SLC-004).

Gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`, `src/sim/state.js`, `src/sim/migrate.js`):
Codex ändert dort nur kleine, klar abgegrenzte Stellen (eigener `CONFIG.modifiers`-Block, ein Aufruf, ein Knopf). Vor dem PR auf das neueste `main` rebasen.

## Spur: v1.0-Sprint (CEO, 2026-12-03 11:20) – vor v1.3

Ziel (Gesellschafter, 03.12.): **v1.0 fast perfekt machen, bevor neue Inhalte kommen.** Claude baut den Clean-Pass aus `FEEDBACK.md`.
Codex baut die Punkte unten: in sich geschlossen, parallel zu Claude, ohne Überschneidung. Reihenfolge: SLC-011, SLC-004 bis SLC-007, dann SLC-003.
**Lean:** Neue UI nur außerhalb der laufenden Partie (Menü, Auswahl vor dem Start, Endfenster). Gleiche Bauteile wie die bestehenden Panels (`ART.md`, „Clean-Pass“).

- [ ] **SLC-011 Erschwernisse sauber** (QA + Art, 03.12., zuerst – Clean-Pass vor Neuem). 1. Neuer Begriff „Erschwernisse“ (en „Modifiers“) für die sechs Regeln in Knopf, Fenster, Kopfleiste und `GLOSSAR.md`; „Herausforderung“ bleibt nur der dritte Stern. 2. Faktor ausblenden, bis SLC-003 Punkte zeigt; ein Satz im Fenster: „Erschwernisse ändern die Sterne nicht.“ 3. Jede Erschwernis als Icon-Chip im Stil von `icons.js`/`iconCanvas` (28 px Fenster, 22 px Kopfleiste) statt Schriftzeichen; geschütztes Leerzeichen vor „%“. 4. Feld in der Kopfleiste wird Knopf (≥ 44 px), Tap zeigt die aktiven Erschwernisse mit Name und Wirkung (nur lesen). Tests: Fenster und Kopfleiste nutzen dieselbe Icon-Funktion; Partie mit 2 Erschwernissen zeigt beide Namen.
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

Danach App-Vorbereitung (Meilenstein M2 „App-fertiger Code“):

- [ ] **SLC-008 App-Speicher.** `src/engine/storage.js` als einzige Stelle für Speichern und Laden (heute `localStorage`, später Capacitor Preferences). `save.js`, `records.js` und Einstellungen nutzen nur noch diese Stelle. Fehler beim Speichern brechen die Partie nicht ab. Test mit Speicher-Attrappe.
- [ ] **SLC-009 Optionale Freischaltung.** `CONFIG.release` (`edition: 'full' | 'web-demo'`, `paid: false`). In `web-demo` ist nur Kohlental spielbar, die anderen Karten zeigen „In der App“. Kein Kaufablauf, nur der Schalter und die Sperre mit Test.
- [ ] **SLC-010 Store-Paket (Entwurf).** `games/supply-line/store/`: App-Name, Untertitel, Beschreibung, Stichwörter, „Neu in dieser Version“ auf Deutsch und Englisch; Datenschutz-Text („keine Daten erhoben“). Store-Screenshots (2732 × 2048 und 2388 × 1668) aus der Bildschirm-Prüfung (SLC-007), 5 Motive.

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

- [x] **SLC-002 Auswahl vor dem Start.** Sechs Karten mit Wirkung und Faktor, kombinierter Punktefaktor und Start mit gewählten Regeln.

- [x] **SLC-001 Modifikatoren in der Simulation.** Sechs Regeln ab Welle 1 bis ins Endlos, kombinierte Punktefaktoren und Migration. `BRIDGE_R` erreicht mit jeder Einzelregel mindestens eine Welle weniger, die Hauptbots mit jeder Einzelregel mindestens Welle 12. Werte und Messung in `BALANCE.md`.
