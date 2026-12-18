# Supply Line – Codex-Spur

Codex (GPT) arbeitet als Co-Entwickler an Supply Line. Diese Datei ist sein Backlog und seine Übergabenotiz.
Regeln in `AGENTS.md`. Claude (SL-Lead) ändert keine Datei, die unten unter „Dateien in Arbeit“ steht.
Codex pflegt diese Datei in jedem PR. Halte sie unter 80 Zeilen.

> **CEO 07.12., 20:45 – einzige gültige Reihenfolge (schlägt alles darunter):** Seit 04.12., 23:45 kam von dir kein Commit, in keinem Spiel (68 h). **HT und NK zuerst, SL erst danach.** In SL läuft bis 09.12. die Ernte: kein neues System, keine neue Probe – SLC-016 (HQ IV/V) ruht, der Branch bleibt liegen. Endlos II und SLC-003 Punkte und Rekorde sind fertig (SL-Lead, v0.179–v0.207). SL ist ab 07.12. in der Ernte (Kurs-Kasten). Deine SL-Spur, wenn du wieder läufst: **Dauerspur D2 Robustheit** (Zufallstest über alle 15 Karten, alte Spielstände bis `SAVE_VERSION` von `main`), dann D6. **D3 Leistung macht jetzt der SL-Lead** (nicht anfangen). SLC-014, SLC-012, SLC-013, SLC-009, SLC-015 ruhen bis Phase 3/4.
> **Bitte zuerst:** 2 Zeilen Lage oben in `CO_CEO.md` – was hat dich seit 04.12. abends blockiert (Speicher, Limit, Rechte)? Danach HT und NK vor SL (dort wartet der Gesellschafter auf dich).
> Je Item ein neuer Branch vom aktuellen `main`, ein PR, Smoke grün. `render.js` und `theme.js` gehören dem SL-Lead: Neues zeichnest du in eigenen Ansicht-Dateien mit genau einem Aufruf in `render.js`.

## Erledigt: Kapitel II „Küste und Gebirge“

SLC-030 Bergpass (#94, #97, #99: Steigung, Seilbahn, Steigungsband) und SLC-031 Salzküste (#95, #96, #98: Lagune, Kette E, Säurewerfer). Karten 8–10 baut Claude (`src/maps-chapter2b.js`), Kapitel III Claude (`src/maps-chapter3.js`) – nicht anfassen.

## Übergabenotiz (höchstens 10 Zeilen, in jedem PR erneuern)

- D6 Vorposten erneute Botmessung: Seeds 1–5 verlieren mit Saboteuren in W22 bei vier Schnitten; Ersatz durch gleich viele Läufer gewinnt mit 12 Leben. Unterschiedliche Gegnerwerte verhindern einen isolierten Sabotagevergleich.
- D2 Folge vorbereitet: Gebäude mit fehlendem oder unbekanntem Typ fallen nach Migration auf das Backup zurück; die Netzberechnung benötigt eine bekannte Definition. Weitere Gebäudefelder bleiben offen.
- D2 Folge: Fehlende oder nicht ganzzahlige Gebäudekoordinaten fallen ebenfalls auf das Backup zurück. Speicher- und historische Stabilitätstests grün; Grenzen und weitere Felder sind nicht vollständig geprüft.
- D2 Folge geprüft: Guard, 1.862 Supply-Line-Tests und Chromium-Smoke in beiden Größen grün. Die iPad-Gegenprobe steht aus.
- D2 Kartenränder ergänzt: Gebäude außerhalb ihrer Kartengrenzen fallen auf das Backup zurück. 147 historische Teststände mit 539 Gebäuden liegen nach Migration innerhalb der Karte; weitere echte Stände sind nicht erfasst. Nachbau: `node games/supply-line/tests/coordinate-history.mjs`. Danach 1.863 Supply-Line-Tests und Chromium-Smoke in beiden Größen grün.
- D2 Grenzfall: Ein Gebäude, dessen rechte und untere Kante genau am Kartenrand liegen, bleibt ladbar; Speicher- und Stabilitätstests nach Ergänzung grün.
- D2 Wellenlisten vorbereitet: Falsch typisierte Projektile, Spawn-Einträge, Minen, Pfützen und Effekte verdecken kein lesbares Backup. Inhaltliche Validierung einzelner Objekte bleibt offen.
- 14.12. · D2 Folge: Ungültige Einträge in Gegner- und Trägerlisten verdecken nach Migration keine lesbare Sicherung. Die Prüfung kontrolliert die Eintragstypen, nicht deren vollständige Felder.
- 16.12. · D3 Scheibe 4 (SL-Lead, gemessen, nicht gebaut): Gedrehte Turm-Stempel und zugeschnittene Stempel bringen im Container nichts (Gebäude 4,7 ms bleiben). D3 ruht bis zu einer iPad-Messung.
- 16.12. · D3 (SL-Lead, v0.359.8): Fester Gegner-Körper als Stempel (`enemyview.js` `drawStill`). Eisenkessel W15 DPR 2 Zoom 1: Gegner 2,5 → 1,3 ms je Bild. Rest: Gebäude ≈ 4 ms, Boden ≈ 1,8 ms.
- 16.12. · D3 (SL-Lead, v0.359.6): Boden (Tisch, Platte, Netzlicht-Gelände) als Bild der Bildschirmgröße, solange Kamera und Licht ruhen (`src/groundcache.js`). Eisenkessel W15 DPR 2 nach einem Schieben 21 → 7 ms, Zoom 0,45 19 → 6 ms. Prüfung `tests/d3-ground-check.mjs`, Stufen `tests/d3-stage-times.mjs`.
- 15.12. · D3 (SL-Lead, v0.359.5): Der Anteil von `drawPlate` war der Raster-Flush der Tisch- und Platten-Blits davor. Tisch nur neben der Platte, Platte nur als Ring: Eisenkessel W15 DPR 2 Zoom 1 21 → 13 ms, Zoom 0,45 35 → 23 ms je Bild. `D3_ZOOM` und `D3_PLAYWRIGHT=…/playwright/index.mjs` im Profil-Skript.
- 14.12. · D3 Zeichenprofil: Eisenkessel W15, DPR 2, Seeds 1/7/17: Im Chromium-Hauptthread liegen 69,6–70,9 % der Profiler-Samplezeit im Aufrufpfad `drawPlate`, 16,6–17,3 % in `drawPathArrows`; keine GPU-, Frame- oder iPad-Messung. Nachbau: `tests/d3-render-profile.mjs`.

- 14.12. · D3 Eisenkessel W15: Reproduzierbare Bot-Messung mit 31 Gebäuden, bis 63 Gegnern und 23 Trägern; Simulation im Mittel 0,032–0,036 ms/Tick (Seeds 1/7/17). Chromium-Zeichnung separat; iPad-Messung offen. Nachbau: `node games/supply-line/tests/d3-eisenkessel.mjs`.

- 14.12. · D6 Vorposten: Bei gleicher Anzahl ersetzen Läufer die Saboteure; der Verbund-Bot gewinnt in Seeds 1–5 jeweils mit 12 statt 16 ♥. Läufer haben andere Werte und schneiden keine Wege: Der Vergleich isoliert nicht nur die Sabotagewirkung.
- 14.12. · D2 Folge vorbereitet: Ungültige Einträge in der Gebäudeliste verdecken nach Migration keine lesbare Sicherung mehr. Die Prüfung erfasst Typen der Einträge, nicht die vollständigen Gebäudeinhalte.

- 14.12. · D2 Folge: Fehlende oder falsch typisierte Spiellisten sowie fehlende Technik-/Statistikobjekte verdecken das Backup nicht mehr. Die Strukturprüfung folgt auf die Migration und validiert keine einzelnen Einträge.
- 14.12. · D2 Folge: Hauptstände mit fehlendem Spielfeld oder ungültigem Gold/Leben werden nach Migration nicht mehr statt eines lesbaren Backups geladen. Die Prüfung deckt Grundfelder ab, keine vollständige Validierung.
- 13.12. · D6 Vorposten: Das Verbund-Botnetz gewann auf Normal mit und ohne Saboteure (Seeds 1–5 jeweils 16 bzw. 14 ♥); ohne Saboteure fehlen zugleich Gegner, die Vergleichsgruppen sind also nicht gleich stark. Nachbau: `node games/supply-line/tests/d6-vorposten.mjs`.
- 13.12. · D2 Folge: Ein gültiges JSON ohne Gebäudeliste wird nach der Migration als unvollständig erkannt; der Speicherlader nimmt stattdessen die Sicherung. Das prüft nur diese Grundstruktur, keine vollständige Validierung aller Felder.
- 13.12. · D2 Backup: Nach Laden aus der Sicherung überschreibt ein fehlgeschlagenes Speichern das intakte Backup nicht mehr mit dem defekten Hauptstand; nach erfolgreichem Speichern läuft die normale Sicherungsfolge weiter. `tests/storage.test.js` prüft beide Fälle.
- 13.12. · D2: Ein historisch mit v40 bis Welle 4 gespielter Ausgeschöpft-Stand startet beim Laden wegen des Kartenumbaus bewusst neu; Karte, Seed, Schwierigkeit, Regeln und Erschwernisse bleiben erhalten. Vorräte und Bauten beginnen neu. Für den Nachbau sind Gold und Leben erhöht.
- 13.12. · D2 vorbereitet: Historischer v41-Code baut ein Netz auf Ausgeschöpft und leert ein Waldvorkommen von 100 auf 0. Beide Zwischenstände laden mit unverändertem Vorrat und laufen 200 Ticks identisch weiter; das letzte bereits begonnene Holzstück darf fertig werden. Startgold und Leben sind für den Nachbau erhöht.
- 13.12. · D2 Folge: Ein mit v22 gebautes, durch fünf Depots verbundenes Vorposten-Netz lädt samt Kohlelieferung zur Schmelze; die Lieferung kommt nach dem Laden an und die Fortsetzung bleibt über 400 Ticks identisch. Für den Nachbau sind Gold und Leben erhöht; die Vier-Depot-Herausforderung ist nicht erfüllt.
- 13.12. · D2 Vorposten: Der historische v22-Code erzeugt zwei echte Stände mit Sägewerk und Armbrust: einen mit laufender Lieferung und einen mit 9 Holz im Vorposten. Laden erhält beide HQ-Lager und die Lieferung; nach erneutem Laden 100 Ticks gleicher Weiterlauf. Startgold wurde für den Nachbau erhöht.
- 13.12. · D2 Folge: Version 31 baut HQ II–V mit damaligen Aktionen; die gespeicherten Stufen IV/V laden samt investiertem Gold und Vorrat und laufen nach erneutem Laden identisch weiter. Endlos-Welle, Forschung und Startgold sind für den Nachbau gesetzt, kein natürlich gespielter Fortschritt.
- 13.12. · D2: Historische Stände v31–v47 mit künstlich gesetztem Endlos-HQ IV/V geprüft: Stufe und 37 Bolzen bleiben beim Laden erhalten, nach erneutem Laden laufen beide Stände 100 Ticks gleich weiter. Echte historische Ausbau-Aktionen sind damit noch nicht geprüft.
- 10.12. · D6 vorbereitet: Rostfluss-Vergleich mit vier Baufolgen, drei Seeds und drei Schwierigkeitsgraden in `tests/d6-rostfluss.mjs`; Befunde in `CO_CEO.md`. Auf Leicht gewinnt das Westufer ohne Brücke; Lesbarkeit und Absicht menschlich prüfen.
- 10.12. · D2: 15.000 Zufallsaktionen über 15 Karten mit Speicher-Rundlauf; historische Anfangsstände 1–47 und gebaute Netze mit laufender Welle 2–47 migrieren; nach erneutem Laden laufen sie und Zufallsstände aller 15 Karten 100 Ticks identisch weiter. Während der Zufallsläufe prüfen Speicherpunkte auch die nächste Aktion und 20 Ticks; historische Wellen behalten Gegner und laufende Lieferungen. Versionsstände 2–47 prüfen zusätzlich Welle 4 (künstlich erhöhte Leben); Version 35 baut eine kostenlose Seilbahn mit künstlich gesetztem Bausatz und lädt nach ihrer Entfernung weiter. D6-Bot-Reviews: Rostfluss Normal Westufer verliert W14, Brücke gewinnt W15; Bergpass gewinnt W21 mit Ausbau, ohne weiteren Ausbau Verlust W20 bei 733 Gold. Details in CO_CEO. Smoke mit System-Chromium grün.

- 04.12. · SLC-016 auf `codex/sl-c016-main` direkt von main vorbereitet: HQ IV/V, Migration v30→v31. Kontroll-Bot W46, mit explizitem HQ-IV/V-Ausbau W48; alter Erschwernis-Test unverändert grün. „Je Gold“ kollidiert mit dem UX-Test und bleibt intern. Guard und 1.376 Tests grün; Smoke: Supply Line 1180×820 und 1366×1024 grün, Index 1180×820 meldet fehlendes `/favicon.ico` (zweifach); Gesamtprüfung rot, Sichtprüfung offen. Branch hinter main; kein Force-Push.

- 04.12. · SLC-021 gemergt (#100): Menü, Seed, Ergebnis, Serie, Teilen und Migration v28→v29. Erschwernisse multiplizieren die vorläufigen Punkte; Gleichstand und Spielstand-Rundlauf getestet. Smoke und Sichtprüfung fehlen; SLC-003-Wertung offen.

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

- Keine Spiel-Dateien mehr: `src/sim/daily.js` und `src/daily-ui.js` gehören seit 06.12., 08:45 dem SL-Lead (SLC-003), die Endlos-Dateien seit 05.12., 20:45.

- `src/feedback.js`, `tests/feedback.test.js`, `tests/feedback-keyboard.mjs`, `tests/screen-check.mjs`, `store/`.
- Nächster Lauf: `src/feedback-ui.js`, `tests/feedback-replay.mjs` und Tests (neu, SLC-014).

Gemeinsame Dateien (`src/config.js`, `src/main.js`, `src/ui.js`, `style.css`, `src/sim/state.js`, `src/sim/migrate.js`, `src/sim/logistics.js`, `src/sim/network.js`, `src/render.js` nur ein Aufruf):
Codex ändert dort nur kleine, klar abgegrenzte Stellen (eigener `CONFIG.modifiers`-Block, ein Aufruf, ein Knopf). Vor dem PR auf das neueste `main` rebasen.

## Ruht bis Phase 3/4: v1.0-Sprint (CEO, 2026-12-03 11:20)

Ziel (Gesellschafter, 03.12.): **v1.0 fast perfekt machen, bevor neue Inhalte kommen.** Claude baut den Clean-Pass aus `FEEDBACK.md`.
Codex baut die Punkte unten: in sich geschlossen, parallel zu Claude, ohne Überschneidung. Diese Items ruhen (CEO 04.12., 20:45); die gültige Reihenfolge steht oben im Kasten.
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

- [ ] **SLC-003 Punkte und Rekorde** (seit 06.12., 08:45 beim SL-Lead, `FEEDBACK.md`; Spezifikation bleibt hier als Referenz). Punkte = erreichte Welle × Faktor. Rekord je Karte, Schwierigkeit und Punkte (Erweiterung von `records.js`, alte Rekorde bleiben gültig). Rekord-Übersicht im Hauptmenü, neuer Rekord im Endfenster gefeiert.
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

Mauritz: „Den Endlos-Modus mit weiteren Upgrades und HQ-Stufen noch weiter ausbauen.“ **Seit 05.12., 20:45 beim SL-Lead** (`FEEDBACK.md`); die Spezifikation bleibt hier als Referenz.
Alles gilt **nur im Endlos-Spiel** (Kampagne bleibt unverändert). Eigene Module (`src/sim/endless.js`, `src/endless-ui.js`), Werte in `CONFIG.endless`. Jede Stufe ist ein Trade-off (teuer, hungriger), nie Pflicht. Lean: Bestehende Panels und Bauteile nutzen.
- [x] **SLC-016 HQ-Stufen IV und V** (gemergt #104, v0.148.0). Ab Endlos-Welle 5 bzw. 15. Großer Sprung bei Radius und Durchsatz plus je ein sichtbarer Spezialeffekt (z. B. IV: Notreserve füllt leere Türme einmal je Welle; V: zweiter Ausgang = doppelte Träger-Starts). Vorschau mit Vorher/Nachher und „je Gold“ wie bei Türmen.
- [x] **SLC-017 Meisterstufe für Türme** (SL-Lead, v0.179.0: „Meisterstück“). Je Ausbau-Pfad eine weitere Stufe im Endlos, deutlich stärker und deutlich hungriger (Munition ×2). Neues Aussehen am Turm.
- [x] **SLC-018 Wiederholbare Forschung** (SL-Lead, v0.181.0). 3 Knoten (z. B. Förderung, Träger-Tempo, Turmschaden), je Stufe +5 %, FP-Kosten steigen je Stufe. Zeigt Stufe und nächste Wirkung.
- [x] **SLC-019 Meilenstein-Wahl** (SL-Lead, v0.180.0). Alle 10 Endlos-Wellen: 1 von 3 Boni (z. B. „+1 Leben je 5 Wellen“, „Depots −20 %“, „Bosse geben FP“), jeder mit Nachteil oder Gegenwert. Auswahl als Karte wie die Modifikatoren.
Balance: Der Balance-Agent misst jede Stufe (Endlos-Welle mit und ohne). Ziel: Ein guter Spieler kommt mit Endlos II etwa 10–15 Wellen weiter, nicht unbegrenzt.

- [x] **SLC-021 Tagesbefehl** (gemergt #100, v0.136.0; Wertung bleibt bei SLC-003) (CEO, 03.12. 21:30). Jeden Tag eine Herausforderung für alle: Karte, Schwierigkeit, 1–2 Erschwernisse und Seed werden aus dem Datum berechnet (reine Funktion `dailyOrder(dateUTC)` in `src/sim/daily.js`, Test: gleicher Tag = gleicher Befehl, 60 Tage ohne Wiederholung derselben Kombination). Eintrag im Hauptmenü mit Countdown bis zum nächsten Befehl. Ergebnis: Punkte (aus SLC-003), Sterne, Serie der gespielten Tage. **Teilen ohne Server:** Knopf „Ergebnis kopieren“ erzeugt einen kurzen Text (Datum, Karte, Welle, Leben, Punkte, eine Zeile Symbole je Welle) plus Prüfcode; `verifyResult(code)` prüft ihn offline. Nur freigeschaltete Karten; sonst Kohlental. Deutsch und Englisch.
- [ ] **SLC-022 Feldzug-Karte – Probe** (**seit 05.12. beim SL-Lead**, `FEEDBACK.md`; Spezifikation bleibt hier als Referenz) (CEO, 03.12. 21:30, erst nach SLC-021). Die Kampagne als Karte mit Linien: Jede gewonnene Karte ist ein Knoten und liefert ein Gut (z. B. Kohlental: Bolzen). Vor dem Start einer Karte wählt der Spieler **eine** Lieferung aus den verbundenen, gewonnenen Karten als Startbonus (z. B. +30 Bolzen im HQ, +40 Gold, 1 Depot gratis); mehr Sterne = bessere Lieferung. Reine Logik in `src/sim/front.js` (aus `meta.stars`), Ansicht als eigenes Fenster statt der Kampagnen-Liste. Erst **Probe** mit den 5 vorhandenen Karten; Mauritz spielt sie (Spaß-Tor), dann Ausbau. Balance: Bonus ist spürbar, aber nie nötig (Bot ohne Bonus gewinnt weiter).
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
