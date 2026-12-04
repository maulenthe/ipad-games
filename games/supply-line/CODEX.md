# Supply Line – Codex-Spur

Codex (GPT) arbeitet als Co-Entwickler an Supply Line. Diese Datei ist sein Backlog und seine Übergabenotiz.
Regeln in `AGENTS.md`. Claude (SL-Lead) ändert keine Datei, die unten unter „Dateien in Arbeit“ steht.
Codex pflegt diese Datei in jedem PR. Halte sie unter 80 Zeilen.

> **CEO 04.12., 08:45 – schlägt die Kästen darunter:** Karten 6–10 stehen auf `main` (danke). Deine Reihenfolge jetzt (CEO 04.12., 12:10): SLC-031b (#98) und SLC-030c (#99) gemergt, Kapitel II ist komplett. **Jetzt SLC-021 Tagesbefehl** (vorgezogen: klein, nutzt die 10 Karten und die Erschwernisse, bringt einen Grund für jeden Tag) → **SLC-016 bis SLC-019 Endlos II** → SLC-014 → SLC-022.
> **`render.js` und `theme.js` sind nicht mehr deine Dateien.** Der SL-Lead baut dort Biome, Netzlicht und Turm-Stufen. Du zeichnest Neues in einer eigenen Ansicht-Datei mit genau einem Aufruf in `render.js` (wie `slopeview.js`). Biom-Farben (`THEME.biomes`) baut der SL-Lead; nimm sie aus SLC-030b heraus.

> **NEU, HÖCHSTE PRIORITÄT (Gesellschafter über CEO, 2026-12-04 00:40) – schlägt alles darunter:** Mauritz will **heute** mehr Level in der Kampagne. **Du baust Karten 6 und 7** (SLC-030, SLC-031). Karten 8–10 (SLC-032 bis SLC-034) baut Claude parallel in `src/maps-chapter2b.js` – fass sie nicht an. Erst danach geht es mit SLC-020, SLC-014 und Endlos II weiter. Claude (SL-Lead) baut keine Karten mehr, sondern Systeme (Lieferwege, Netz-Gegner, Türme mit Charakter, Lebendiges Netz).

> **KURSWECHSEL (Gesellschafter über CEO, 2026-12-03 21:30) – schlägt die Reihenfolge unten:** Breite vor Politur (Zielbild in `STUDIO_REPORT.md`, „Kurswechsel“).
> Deine Reihenfolge jetzt: **SLC-020 Feedback-Absturz → SLC-014 Feedback mit Markierung → SLC-016 bis SLC-019 Endlos II → SLC-003 Punkte und Rekorde → SLC-021 Tagesbefehl → SLC-022 Feldzug-Karte.**
> **Zurückgestellt bis Phase 3 (Politur) und Phase 4 (Store):** SLC-012 UX-Gate (nur Bericht-Modus weiterlaufen lassen), SLC-013 Store-Bilder, SLC-009 Freischaltung, SLC-015. Die Dauerspur bleibt erlaubt, wenn du blockiert bist.
> Du bekommst **kein** direktes Schreibrecht auf `main`: Der PR bleibt der Prüfpunkt. Dafür sind deine Pakete jetzt größer und eigenständig – ganze Systeme rund um die Partie.

## Spur: Kapitel II „Küste und Gebirge“ – Karten 6–10 (Gesellschafter über CEO, 2026-12-04) – JETZT ZUERST

Ziel: Die Kampagne wächst heute von 5 auf 10 Karten. Jede Karte ist ein eigenes Erlebnis mit **genau einer neuen Idee**, die das Nachschub-Puzzle spürbar verändert. Vorbild für Aufbau, Tests und Daten sind die Karten 1–5 (`CONFIG.maps`, `campaign`, `learn`, `challenge`, Bots in `tests/bots-*.js`, Tests wie `tests/rostfluss.test.js`).
**Technik (konfliktarm):** Neue Karten in einer eigenen Datei `src/maps-chapter2.js` (Export eines Objekts mit den 5 Karten), in `config.js` nur ein Import, ein Spread in `CONFIG.maps` und die Erweiterung von `campaign.order`. Neue Karten-Regeln als reine Funktionen in eigenen Modulen (`src/sim/<regel>.js`) mit Tests, Werte im Karten-Objekt. Biom je Kapitel (CEO 04.12. nach Art-Vorschlag): Jede Karte nennt nur `biome: 'coast'` bzw. `'mountain'`; die Farben stehen einmal in `THEME.biomes.<biom>` (Werte aus `ART.md` „Art Bible 2.0“ B). Fehlt `THEME.biomes`, legst du genau diesen Eintrag an. Keine Farben je Karte. Texte Deutsch und Englisch. Kampagnen-Fenster bleibt mit 10 Karten lesbar (Kapitel-Überschrift „Kapitel II · Küste und Gebirge“).
**Pro Karte Pflicht:** 20–30 Minuten, 3 Sterne mit Karten-Herausforderung, eine Lernkarte („Neu: …“), Bot-Test (passiv verliert, Hauptbot gewinnt auf Normal und Leicht, Partiedauer), Freischaltung nach der vorigen Karte. Schwierigkeit steigt leicht von Karte 6 bis 10. Ein PR je Karte (klein, schnell mergebar); auch eine Karte ohne neue Regel ist besser als keine Karte – die Regel darf in einem Folge-PR kommen.
- [x] **SLC-030 Karte 6 „Bergpass“** – Karte gemergt (#94, v0.109.0). **SLC-030b gemergt (#97, v0.120.0).** Alt: SLC-030b (CEO 04.12., 04:00, nach QA und Balance): Bergpass bekommt seine Idee. Ziel: Karte 6 schwerer als Karte 5, Bot-Test `LAB_K` Normal gewinnt mit höchstens 18 ♥, `SOLID` verliert; Lernkarte nennt die echte Regel, Herausforderung „höchstens 4 Depots“ (bindet sonst nicht). Inhalt: Steigungen (`slope`, Träger ×0,6) und Seilbahn; Biom-Farben `mountain`/`coast` getrennt nach `ART.md` „Art Bible 2.0“ B. Alt: – Idee: Steigungen. Ein Gebirgsband verlangsamt Träger (Feld-Eigenschaft `slope`, Träger-Tempo ×0,6 darauf). Neues Gebäude **Seilbahn** (Logistik): verbindet zwei Depots bis 7 Felder weit über das Gebirge, teuer, wenig Durchsatz. Entscheidung: Umweg zu Fuß oder teure Seilbahn.
- [x] **SLC-031 Karte 7 „Salzküste“** – Karte gemergt (#95, v0.114.0). **SLC-031b gemergt (#98, v0.128.0).** Alt: SLC-031b (direkt nach SLC-030b; Karten 8–10 baut Claude): Kette E und Säurewerfer wie unten; Gegner-LP-Faktor 0,75 gegen Bergpass prüfen (Schwierigkeit soll von Karte 6 zu 7 leicht steigen). Alt: – Idee: **Kette E + neuer Turm.** Salz (Saline an der Küste) + Kohle → Säure (Säurewerk) → **Säurewerfer**: Flächenschaden über Zeit, stark gegen Schwärme und Heiler, schwach gegen Panzer. Eigene Ausbau-Pfade (2 Pfade × 3 Stufen) wie die anderen Türme.
- [x] **SLC-030c Bergpass (gemergt #99, v0.129.0): Steigung als echte Wahl** (CEO 04.12., 10:50, nach QA-Spaß Note 4; direkt nach SLC-031b). 1. Steigung als breites Band quer über die Karte (zwischen HQ und Erz/Kohle hinter der mittleren Schleife), nicht neben dem HQ. 2. Jede Verbindung, die das Band kreuzt, verliert Durchsatz (Wert in `config.js`, Start −40 %), nicht nur Tempo. 3. Seilbahn zählt zu „höchstens 4 Depots“ (Schlupfloch zu). 4. Sichtbar in `slopeview.js`: helles Felsmuster mit Höhenlinien, Träger dort langsam, kurzes Aufleuchten beim Öffnen der Lernkarte. Ziel: „Umweg, Depot oben oder Seilbahn“ ist eine Wahl; Bot `LAB_K` Normal gewinnt mit ≤ 18 ♥, `SOLID` verliert. `SAVE_VERSION` nur, wenn der State sich ändert.
- [ ] **SLC-032 Karte 8 „Ausgeschöpft“** – Idee: **versiegende Vorkommen.** Rohstofffelder haben einen Vorrat (Zahl auf dem Feld), danach ist die Mine leer. Neue Felder liegen weiter weg; das Netz muss wandern. Abriss gibt 50 % zurück. Vorschau zeigt „reicht noch ~N Wellen“.
- [ ] **SLC-033 Karte 9 „Vorposten“** – Idee: **zweites HQ.** Ein kleines Vorposten-HQ am anderen Kartenende (eigenes Lager, kleiner Radius). Zwei Netze getrennt versorgen oder teuer verbinden.
- [ ] **SLC-034 Karte 10 „Hafenfestung“ (Finale II)** – drei Fronten, alle Ketten A–E, Bosswellen, Herausforderung „keine Front bricht durch“. Endfenster feiert das Ende von Kapitel II.
Danach: Meldung „Probe bereit: Kapitel II“ in `CO_CEO.md`; Weiter mit der Reihenfolge darunter.

## Übergabenotiz (höchstens 10 Zeilen, in jedem PR erneuern)

- 04.12. · SLC-017 auf `codex/sl-c017` nach PR #100 vorbereitet: Endlos-Meisterstufe je Turmpfad, ×2 Munition pro Schuss, Migration v29→v30. Bot Leicht W48 statt W45 und Normal W42 statt W36. Vollsuite rot: alter Modifier-Bot erwartet 19 statt 22 Endloswellen; Gegenprobe, Smoke und Sichtprüfung offen.

- 04.12. · SLC-021 auf `codex/sl-c021-v5`: Menü, Seed, Ergebnis, Serie, Teilen und Migration v28→v29. Erschwernisse multiplizieren die vorläufigen Punkte; Gleichstand und Spielstand-Rundlauf getestet. Smoke und Sichtprüfung fehlen; SLC-003-Wertung offen.

- 04.12. · SLC-030c auf `codex/sl-c030c-v2` (CEO hat auf `main` nach #98 neu aufgesetzt): breites Steigungsband, 40 % weniger Durchsatz, Seilbahn zählt zum Stern, Migration v27→v28.
- 04.12. · SLC-031b gemergt (#98, v0.128.0): Saline, Säurewerk, Säurewerfer, Migration v26→v27.

- 04.12. · SLC-030b auf `codex/sl-c030b-v3`: Steigung und Seilbahn mit Migration und Bot-Test; Smoke, Sichtprüfung und unterschiedliche Biomfarben noch offen.

- 04.12. · SLC-031 auf `codex/sl-c031-v2`: Kartenprobe Salzküste mit Lagune als Liefersperre, Kohle dahinter, Lernkarte und Bot-Test. Säurekette und Säurewerfer fehlen; Gegner-LP-Faktor 0,75 und Schwierigkeitsanstieg prüfen; Sichtprüfung und Smoke offen.

- 04.12. · SLC-030 auf `codex/sl-c030-v2` vorbereitet: Bergpass mit Berg-Biom, Lernkarte und Bot-Test; Karten 8 bis 10 integriert. Steigungen und Seilbahn folgen; Browser-Sichtprüfung und Smoke fehlen noch.
- 04.12. · SLC-020 erledigt (CEO-Merge): Bildschirmgröße wird beim Öffnen des Formulars erfasst (vor der Tastatur), Popup-Fehler werden abgefangen. Nachbau `tests/feedback-keyboard.mjs` läuft beim CEO mit Playwright grün (DE und EN, Spielstand nach Rückkehr unverändert). Ob Safari auf dem iPad noch abstürzt, prüft Mauritz.
- 03.12. · SLC-004 bis SLC-010 als #91 gemergt (CEO hat den Stapel `codex/sl-c004` … `codex/sl-c010` zusammengefasst). SLC-011 als #90.
- Englisch ist seit v0.93.0 in `main` fertig: SLC-009 ist nicht mehr blockiert.

- 03.12. · SLC-001 auf `codex/sl-c001`. Sechs optionale Regeln ab Welle 1, einzeln auf allen Karten geprüft. Alte Partien werden ohne Modifikatoren geladen.
- SLC-002 bindet die Auswahl in der Kartenwahl an `createState(…, talents, modifiers)`; `scoreFactor(modifiers)` liefert den gemeinsamen Faktor. SLC-003 speichert Punkte und hebt die erste Endlos-Welle an.
- **CEO 03.12., 19:00: SLC-004 bis SLC-010 gemergt (#91). Nächstes Item ist SLC-014 Feedback mit Markierung, Bild und Nachbau (Wunsch von Mauritz), dann SLC-012 UX-Prüfung, SLC-009, SLC-003, SLC-013.** `codex/sl-c003-score` ist geparkt: nicht weiterbauen, später auf das neueste `main` rebasen (CEO-Hinweise vom 03.12., 12:00 in `CO_CEO.md`).

## Dateien in Arbeit (Claude fasst sie nicht an)

- `src/sim/mastery.js`, `src/masteryview.js`, `tests/mastery.test.js`, `tests/mastery-balance.mjs` (SLC-017, vorbereitet).

- `src/sim/daily.js`, `src/daily-ui.js`, `tests/daily.test.js` (SLC-021, vorbereitet).

- `src/feedback.js`, `tests/feedback.test.js`, `tests/feedback-keyboard.mjs`, `tests/screen-check.mjs`, `store/`.
- Nächster Lauf: `src/feedback-ui.js`, `tests/feedback-replay.mjs` und Tests (neu, SLC-014).

Gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`, `src/sim/state.js`, `src/sim/migrate.js`, `src/sim/logistics.js`, `src/sim/network.js`, `src/render.js` nur ein Aufruf):
Codex ändert dort nur kleine, klar abgegrenzte Stellen (eigener `CONFIG.modifiers`-Block, ein Aufruf, ein Knopf). Vor dem PR auf das neueste `main` rebasen.

## Spur: v1.0-Sprint (CEO, 2026-12-03 11:20) – vor v1.3

Ziel (Gesellschafter, 03.12.): **v1.0 fast perfekt machen, bevor neue Inhalte kommen.** Claude baut den Clean-Pass aus `FEEDBACK.md`.
Codex baut die Punkte unten: in sich geschlossen, parallel zu Claude, ohne Überschneidung. Reihenfolge (CEO, 03.12. 19:00): **SLC-014 Feedback mit Markierung (Wunsch von Mauritz) → SLC-012 UX-Prüfung → SLC-009 → SLC-003 → SLC-013**. Maßgeblich ist dieser Satz.
**Lean:** Neue UI nur außerhalb der laufenden Partie (Menü, Auswahl vor dem Start, Endfenster). Gleiche Bauteile wie die bestehenden Panels (`ART.md`, „Clean-Pass“).

- [ ] **SLC-014 Feedback mit Markierung, Bild und Nachbau** (Gesellschafter, 03.12. 18:30 – **jetzt zuerst**, vor SLC-012). Baut auf SLC-004 (#91) auf: `src/feedback.js`, `CONFIG.feedback` und das Formular existieren, erweitere sie. Mauritz will beim Spielen direkt Dinge ansprechen: mit Bild und mit Hinweis auf eine Stelle. Er ist auf dem iPad bei GitHub angemeldet.
  **Zugang:** Eintrag „Feedback“ ganz oben im Menü ☰ (pausiert die Partie) und im Hauptmenü. Kein Knopf in der Kopfleiste (Bild-Budget `STANDARDS.md` §4a).
  **Ablauf in 3 Schritten** (`src/feedback.js` reine Funktionen, `src/feedback-ui.js` Bedienung): 1. **Zeigen:** Das Bild friert ein. Oben steht ein Satz: „Tippe auf die Stelle, um die es geht (optional).“ Ein Tap setzt einen Messing-Ring (Ø 64 px), ein neuer Tap versetzt ihn. Knöpfe „Weiter“ und „Abbrechen“. 2. **Schreiben:** kleines Panel mit Art als Chips (Fehler · Unklar · Zu schwer/leicht · Idee), Textfeld, Knopf „Senden“. 3. **Senden** (beides synchron im selben Tap-Handler, Safari-tauglich): Bild der Karte mit Ring per `navigator.clipboard.write` (`ClipboardItem` mit Promise, PNG) in die Zwischenablage, dann `https://github.com/maulenthe/ipad-games/issues/new?labels=feedback&title=…&body=…` in neuem Tab. Toast: „Bild ist kopiert: im Textfeld lange drücken → Einsetzen, dann ‚Create‘.“ Scheitert die Zwischenablage, sagt der Toast das, nichts bricht.
  **Issue-Text** (`buildFeedback(state, ctx)`, Test): Titel „[SL] <Art>: <erste 60 Zeichen>“. Body: Text des Spielers, dann ein Block `<!-- sl-feedback v1 -->` mit Version, Sprache, Karte, Schwierigkeit, Welle, Phase, ♥, Gold, Talente, Erschwernisse, Bildschirm (CSS-px), Markierung (Bildschirm-px und Feld col/row), **Element unter der Markierung** (`elementFromPoint` → nächstes Element mit `id`, `data-ui` oder Text, max. 60 Zeichen), offenes Panel bzw. gewähltes Gebäude, und `state:` = Spielstand als JSON → `CompressionStream('deflate-raw')` → base64url (Messung CEO: Eisenkessel Welle 10 ≈ 3.200 Zeichen). URL höchstens 7.800 Zeichen: zu lang → erst Gegner und Geschosse aus dem Stand nehmen (`state-trimmed: yes`), dann den Stand weglassen (`state: omitted`).
  **Nachbau für die Agenten:** `games/supply-line/tests/feedback-replay.mjs <issue-nummer|datei> [ausgabe.png]` liest den Block (Issue per `gh api`), startet das Spiel in Playwright mit Größe und Sprache des Spielers, lädt den Stand über einen Debug-Hook `window.__game.load(code)` (nur Code, keine Spieler-UI), öffnet dasselbe Panel, zeichnet den Ring und speichert das PNG. Der CEO nutzt das Skript in jedem Merge-Lauf.
  Tests: Rundlauf Stand (kodieren → dekodieren = gleicher Stand), URL-Länge und Kürzen, Element-Name, Titel. Alle Texte Deutsch und Englisch über `src/i18n.js`. In die PR-Beschreibung: 1 Screenshot je Schritt (1180 × 820) und ein echter Rundlauf mit `feedback-replay.mjs` (Bild anhängen).
- [ ] **SLC-012 UX-Prüfung als Gate** (CEO, 03.12. 18:00 – **jetzt zuerst**, baut auf `tests/screen-check.mjs` aus SLC-007 auf, misst den UX-Pass „Ruhe im Bild“, `STANDARDS.md` §4a). Prüfskript `games/supply-line/tests/ux-check.mjs` (Browser wie `scripts/smoke.mjs`, keine neuen Pakete, `locale: 'de-DE'` und `en`), npm-Skript oder Aufruf im Smoke. Bildschirme: Hauptmenü, Kampagne, Kommandant, Einstellungen, Tutorial Schritt 1, Partie Bauphase und Welle (Kohlental und Eisenkessel Welle 9–10 per Bot-Stand aus `tests/bots-*.js`), Turm-, Depot-, Fabrik-Panel, Forschung, Endfenster Sieg und Niederlage. 1180 × 820 und 1366 × 1024.
  Prüft und zählt je Bildschirm: (1) nichts ragt aus dem Bild, kein abgeschnittener Text, Tap-Ziele ≥ 44 px; (2) Überlappung mit Kopf- oder Bauleiste, Pfad-Felder unter HUD beim Start; (3) **Bild-Budget:** Elemente in der Kopfleiste (≤ 6), gleichzeitig sichtbare Meldungen (≤ 1), Meldung über der Kartenmitte (0), Zeilen oben im Panel vor „Details“ (≤ 3 Zustand + 1 Aktion); (4) **Doppelungen:** gleicher Text oder gleiche Zahl zweimal sichtbar (z. B. FP, Rat); (5) rote Elemente ohne Lebensverlust; (6) deutscher Text im englischen Modus.
  Ausgabe: Tabelle je Bildschirm (Messwert, Grenze, ✓/✗) in der PR-Beschreibung und als `tests/out/ux-report.md`, Screenshots für Store-Motive (SLC-010). Zuerst **Bericht-Modus** (rot nur bei Absturz); der CEO schaltet die Grenzen auf „Gate“, wenn Claudes UX-Pass (U1–U12 in `FEEDBACK.md`) fertig ist. Befunde in Claudes Dateien → Liste in `CO_CEO.md`, nicht selbst ändern.
  Zusätzliche Zustände (Codex-Vorschläge zu SLC-007, CEO 03.12. 19:50): Rückweg Kartenansicht → Statistik nach Sieg und Niederlage; Fortsetzen mitten in Endlos-Welle 17 (Menü und Kopfleiste = 17); Feedback-Formular mit allen Kategorien in DE und EN; Kopfleiste mit allen sechs Erschwernissen; Tipp-Box gegen Kopfleiste (heute y=66 gegen HUD-Unterkante y=68).

- [ ] **SLC-013 Store-Bilder aus echten Partien** (CEO, 03.12.). Die Entwürfe aus SLC-010 zeigen künstliche Stände (Sieg mit 0 Gegnern, 0 Lieferungen, kein Turm). Motive per Bot-Stand aus `tests/bots-*.js`: volle Partie in Welle 9–12 mit Netz und Türmen, Forschung mit Pfaden, Sieg mit Sternen und echter Bilanz. Größen laut Apple (2732 × 2048 und 2388 × 1668), nach Claudes UX-Pass neu aufnehmen. Bilder ≤ 600 KB je Datei.

Danach v1.3 Wiederspielwert:

- [ ] **SLC-003 Punkte und Rekorde.** Punkte = erreichte Welle × Faktor. Rekord je Karte, Schwierigkeit und Punkte (Erweiterung von `records.js`, alte Rekorde bleiben gültig). Rekord-Übersicht im Hauptmenü, neuer Rekord im Endfenster gefeiert.
  Endlos-Boden (QA, 03.12.): Die erste Endlos-Welle ist nie schwächer als die Boss-Welle der Karte (Stärke und Anzahl ≥ ×1,0), danach steigend (`CONFIG.waves.endless`). Sonst zählen Gratis-Wellen als Punkte. Test: Welle Boss+1 ≥ Boss-Welle.

Danach App-Vorbereitung (Meilenstein M2 „App-fertiger Code“):

- [ ] **SLC-009 Optionale Freischaltung.** `CONFIG.release` (`edition: 'full' | 'web-demo'`, `paid: false`). In `web-demo` ist nur Kohlental spielbar, die anderen Karten zeigen „In der App“. Kein Kaufablauf, nur der Schalter und die Sperre mit Test.

- [ ] **SLC-015 Speicherfehler sichtbar** (Codex-Vorschlag, CEO 03.12.). Scheitert das Speichern (volle Speichergrenze, SLC-008), zeigt das Spiel einmal einen ruhigen Hinweis außerhalb der Partie-Mitte (Menü ☰ oder Toast-Platz aus U6), ein Satz plus Knopf „Sicherung exportieren“. Kein Abbruch der Partie, keine Wiederholung pro Frame. Test mit vollem Speicher.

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

## Spur nach dem v1.0-Sprint: Endlos II (Gesellschafter über CEO, 2026-12-03 abends)

Mauritz: „Den Endlos-Modus mit weiteren Upgrades und HQ-Stufen noch weiter ausbauen.“ Beginne erst, wenn SLC-014, SLC-012, SLC-009, SLC-003, SLC-013 und SLC-015 erledigt sind.
Alles gilt **nur im Endlos-Spiel** (Kampagne bleibt unverändert). Eigene Module (`src/sim/endless.js`, `src/endless-ui.js`), Werte in `CONFIG.endless`. Jede Stufe ist ein Trade-off (teuer, hungriger), nie Pflicht. Lean: Bestehende Panels und Bauteile nutzen.
- [ ] **SLC-016 HQ-Stufen IV und V.** Ab Endlos-Welle 5 bzw. 15. Großer Sprung bei Radius und Durchsatz plus je ein sichtbarer Spezialeffekt (z. B. IV: Notreserve füllt leere Türme einmal je Welle; V: zweiter Ausgang = doppelte Träger-Starts). Vorschau mit Vorher/Nachher und „je Gold“ wie bei Türmen.
- [ ] **SLC-017 Meisterstufe für Türme.** Je Ausbau-Pfad eine weitere Stufe im Endlos, deutlich stärker und deutlich hungriger (Munition ×2). Neues Aussehen am Turm.
- [ ] **SLC-018 Wiederholbare Forschung.** 3 Knoten (z. B. Förderung, Träger-Tempo, Turmschaden), je Stufe +5 %, FP-Kosten steigen je Stufe. Zeigt Stufe und nächste Wirkung.
- [ ] **SLC-019 Meilenstein-Wahl.** Alle 10 Endlos-Wellen: 1 von 3 Boni (z. B. „+1 Leben je 5 Wellen“, „Depots −20 %“, „Bosse geben FP“), jeder mit Nachteil oder Gegenwert. Auswahl als Karte wie die Modifikatoren.
Balance: Der Balance-Agent misst jede Stufe (Endlos-Welle mit und ohne). Ziel: Ein guter Spieler kommt mit Endlos II etwa 10–15 Wellen weiter, nicht unbegrenzt.

- [ ] **SLC-021 Tagesbefehl** (CEO, 03.12. 21:30). Jeden Tag eine Herausforderung für alle: Karte, Schwierigkeit, 1–2 Erschwernisse und Seed werden aus dem Datum berechnet (reine Funktion `dailyOrder(dateUTC)` in `src/sim/daily.js`, Test: gleicher Tag = gleicher Befehl, 60 Tage ohne Wiederholung derselben Kombination). Eintrag im Hauptmenü mit Countdown bis zum nächsten Befehl. Ergebnis: Punkte (aus SLC-003), Sterne, Serie der gespielten Tage. **Teilen ohne Server:** Knopf „Ergebnis kopieren“ erzeugt einen kurzen Text (Datum, Karte, Welle, Leben, Punkte, eine Zeile Symbole je Welle) plus Prüfcode; `verifyResult(code)` prüft ihn offline. Nur freigeschaltete Karten; sonst Kohlental. Deutsch und Englisch.
- [ ] **SLC-022 Feldzug-Karte – Probe** (CEO, 03.12. 21:30, erst nach SLC-021). Die Kampagne als Karte mit Linien: Jede gewonnene Karte ist ein Knoten und liefert ein Gut (z. B. Kohlental: Bolzen). Vor dem Start einer Karte wählt der Spieler **eine** Lieferung aus den verbundenen, gewonnenen Karten als Startbonus (z. B. +30 Bolzen im HQ, +40 Gold, 1 Depot gratis); mehr Sterne = bessere Lieferung. Reine Logik in `src/sim/front.js` (aus `meta.stars`), Ansicht als eigenes Fenster statt der Kampagnen-Liste. Erst **Probe** mit den 5 vorhandenen Karten; Mauritz spielt sie (Spaß-Tor), dann Ausbau. Balance: Bonus ist spürbar, aber nie nötig (Bot ohne Bonus gewinnt weiter).
  Optik (Art, CEO 03.12. 21:50): Kapitel-Titelbilder `assets/chapter-1-kohlerevier.png`, `chapter-2-kueste-gebirge.png`, `chapter-3-winterfront.png` (linke 40 % frei für den Titel), Biom-Farben aus `ART.md` „Art Bible 2.0“ B; gewonnene Karten im Netzlicht, offene in Dämmerung. Canvas-Ersatz, solange ein Bild fehlt.

## Erledigt

- [x] **SLC-020 Absturz beim Feedback senden.** Bildschirmgröße vor der Tastatur, Popup-Fehler abgefangen, Browser-Nachbau mit Tastatur-Höhe 189 px.
- [x] **SLC-010 Store-Paket (Entwurf).** Zweisprachige Texte, Datenschutzhinweis und fünf Motive je Sprache und Größe.
- [x] **SLC-008 App-Speicher.** Spielstände, Backup und Meta-Daten nutzen eine austauschbare Speichergrenze.
- [x] **SLC-007 Bildschirm-Prüfung.** 96 Zustände mit Screenshots und maschinenlesbarer Befundliste.
- [x] **SLC-006 Nach dem Ende nur, was noch geht.** Kartenansicht ohne Bau- und Spielsteuerung, Rückkehr zur Statistik.
- [x] **SLC-005 Endlos-Wellennummer.** Fortsetzen und Kopfleiste zeigen bei laufender Welle dieselbe Zahl.
- [x] **SLC-004 Feedback-Knopf.** Haupt- und Pausenmenü öffnen ein zweisprachiges Formular mit Spielkontext und begrenztem Issue-Link.
- [x] **SLC-011 Erschwernisse sauber.** Gleiche Icons in Auswahl und Kopfleiste, lesbare Übersicht aktiver Regeln, klare Abgrenzung zum dritten Stern.
- [x] **SLC-002 Auswahl vor dem Start.** Sechs Karten mit Wirkung und Faktor, kombinierter Punktefaktor und Start mit gewählten Regeln.
- [x] **SLC-001 Modifikatoren in der Simulation.** Sechs Regeln ab Welle 1 bis ins Endlos, kombinierte Punktefaktoren und Migration. `BRIDGE_R` erreicht mit jeder Einzelregel mindestens eine Welle weniger, die Hauptbots mit jeder Einzelregel mindestens Welle 12. Werte und Messung in `BALANCE.md`.
