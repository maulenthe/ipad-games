# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### Übergabenotiz (2026-11-29)

**Stand:** v0.5.0 (Upgrade-Pfade, Hof, Magierturm, geführtes Tutorial). Audio ist gestrichen.

**Nächster Schritt:** NK-013 Lesbarkeit (CEO-Review 2026-11-29: Lesbarkeit vor neuen Systemen), danach NK-004 Kronrat.

**Architektur (kurz):**
1. `src/config.js` enthält alle Zahlen: Karte (`map.ringRegions`), Gebäude, Truppen, Eroberung, Wellen (`nights.waves`), Grenzen (`limits`).
2. `src/sim/` ist die reine Logik. `map.js` baut Regionen, Plätze und Straßen (Polylinien). `actions.js` ist der einzige Eingang für Spieleraktionen.
   `combat.js` ist die Nacht, `troops.js` die Truppen, `day.js` der Morgen, `waves.js` die Wellenplanung, `rules.js` die abgeleiteten Werte (Kosten, LP).
3. `src/render.js` zeichnet nur. Die statische Ebene (Boden, Straßen, Nebel) liegt in einem Offscreen-Canvas. `src/theme.js` enthält alle Farben.
4. `tests/helpers.js` enthält die Bots (`passiveBot`, `greedyBot`, `turtleBot`, `solidBot`). Die Balancing-Tests laufen über 20 Seeds.

**Stolperfallen:**
1. Slot-IDs 0–13 (Kronland) und Straßen-IDs 0–5 sind stabil. Ändere die Reihenfolge in `buildMap()` nicht, sonst brechen Spielstände.
2. Speichere keine `-0` in den Zustand: `deepEqual` nach JSON-Roundtrip schlägt sonst fehl (`nz()` in `map.js`).
3. Nach einer Eroberung werden `state.paths` neu gebaut und die Welle neu geplant. Gegner speichern nur `pathId` und `d`.
4. Ändert sich der Zustand: `SAVE_VERSION` in `state.js` erhöhen und eine Migration in `migrate.js` mit Test schreiben.
5. Balancing: Prüfe jede Zahlenänderung mit den Bot-Tests. Die Ziele sind: passiv verliert in Nacht 2, „nur einigeln“ gewinnt deutlich seltener als „solide mit Expansion“ (≥ 85 %).
6. Smoke-Test lokal: Playwright liegt evtl. außerhalb des Repos. Ein Symlink `node_modules/playwright` im Repo-Root hilft (nicht committen).

### NK-013 Regionen, Gebäude und Nachtlicht deutlicher zeigen (ART.md)
- [ ] Nacht: Gegner, Truppen und Gebäude sind bei Zoom 1 auf 1180×820 klar vom Boden getrennt (Kontrast, Umriss oder Lichtkreis). Gegner sind mindestens so groß wie ein Bauplatz-Symbol.
- [ ] Nacht: Jedes Gebäude im Kronland hat einen sichtbaren Lichtkreis. Die Burg ist der hellste Punkt der Karte.
- [ ] Tag: Eroberbare Regionen zeigen Umriss, Name und Belohnungs-Symbol (Gold, Stein, Holz) im Nebel.
- [ ] Gebäude größer und mit Details (Dach, Fenster, Pfad-/Stufenmarke). Ruhiges Leben: Bäume, Wege, Glühwürmchen nachts.
- [ ] Alle neuen Farben in `src/theme.js`. Statische Ebene bleibt im Offscreen-Canvas (60 FPS).

## Als Nächstes

### NK-004 Kronrat-Baum (VISION §5)
- [ ] Jede überlebte Nacht gibt 1 Kronpunkt, ein Boss gibt 3. Werte in `config.js`.
- [ ] Drei Äste: Wirtschaft (Steuern, Handelsrouten), Militär (Stufe-3-Upgrades, neue Truppen), Magie (Königsfähigkeiten, Mana-Regeneration).
- [ ] Ein voller Ast ist bis Nacht 30 möglich, alle drei Äste nicht. Test prüft die Punkte-Summe gegen die Kosten.
- [ ] Panel „Kronrat“ am Morgen: Knoten mit Kosten, Wirkung in einem Satz, gesperrte Knoten grau. Tap-Ziele ≥ 44 px.
- [ ] Bot-Test: Ein Bot mit Kronrat gewinnt häufiger als derselbe Bot ohne Kronrat.
- [ ] `SAVE_VERSION` erhöhen, Migration mit Test.

### NK-005 Gegner-Roster + Bosse, 30 Nächte

### NK-006 Mana, Heiliger Hain, weitere Königsfähigkeiten

### NK-007 Bot-Balancing, Statistik-Endscreen, Langlauf und Performance
- [ ] Bot-Balancing über 30 Nächte (passiv verliert früh, solide gewinnt Normal).
- [ ] Langlauf-Test über eine volle Partie (< 10 s) und Performance-Messung im Endgame (Sim ≤ 4 ms, Render ≤ 8 ms).

## Später

- NK-008 Zweite Karte, Schwierigkeitsgrade
- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Reichweitenkreis schon im Bau-Panel als Vorschau zeigen, bevor man den Turm kauft.
- Gegner-Info beim Antippen in der Nacht (LP, Ziel).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.

## Erledigt

- NK-011 Die erste Nacht – v0.5.0

- NK-003 Upgrade-Stufen und Pfade, sichtbare Ausbaustufen, Magierturm, Hof und Bot-Balancing – v0.4.0

- NK-002 Expansion: 2 Ringe Regionen, Straßennetz mit Front, Eroberung (Gold + Truppen + Beute), Kaserne + Truppen, Rohstofffelder (Mine, Holzfäller, Steinmetz), Sieg nach Nacht 8, Bot-Tests (Expansion lohnt sich) – v0.3.0

- NK-010 Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Pastell-Stil laut ART.md, weicher Tag/Nacht-Übergang, Bau-Animation, Fehlerbildschirm, Backup-Speicherstand, Fuzz-/Determinismus-/Langlauf-Test, `GLOSSAR.md` – v0.2.0

- NK-001 Spielbarer Kern-Loop: Burg, Bauplätze + Straßenplätze, Haus/Bogenturm/Palisade, Wellenvorschau, Plünderer, Feuerregen, Morgen mit Einkommen/Ruinen, Sieg nach Nacht 5, Bot-Balancing-Tests – v0.1.0

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
