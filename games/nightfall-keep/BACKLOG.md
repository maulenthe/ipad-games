# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### Übergabenotiz (2026-11-29)

**Stand:** v0.5.1 ergänzt Konturen und Lichtkreise für die Nacht. Am Tag zeigen Rohstoffsymbole, welche Regionen du erobern kannst.

**Nächster Schritt:** NK-015 Freies Bauen mit Spielstand-Migration.

**Stand v0.6.0:** Der Kronrat hat drei Äste. Käufe und Mana bleiben im Spielstand. Alte Spielstände behalten ihre überlebten Nächte als Kronpunkte.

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

### NK-015 Freies Bauen mit Spielstand-Migration

- Platziere, versetze und entferne Gebäude frei im eigenen Gebiet.
- Führe alte Bauplätze und laufende Spielstände in das neue Layout über.
- Plane danach kurze Nacht, Morgenbilanz, kürzere Kampagne und Sternwertung gemäß VISION.md.


## Als Nächstes

### NK-016 Kurze Nacht und Bilanz am Morgen
- Ziele auf 30–60 Sekunden pro Nacht. Zeige Treffer und Schaden an Mauern.
- Nenne am Morgen Verluste und die Angriffsrichtung mit dem meisten Schaden.

### NK-017 Expansion und Strategien
- Zeige Ertrag, Kosten und neue Angriffsrichtungen vor jeder Eroberung.
- Prüfe Festung, Schützen und Magie mit Bots. Zeige Upgrades am Gebäude.

### NK-018 Kürzere Kampagne und Sterne
- Verteile die Bosse für Partien von 20–30 Minuten. Zeige Sterne im Endscreen.

### NK-019 Bilderbuch-Grafik und Schlussprüfung
- Prüfe Karte und Nacht in beiden iPad-Formaten. Miss die Bildrate und prüfe die Balance.

### NK-007 Bot-Balancing, Statistik-Endscreen, Langlauf und Performance
- [ ] Bot-Balancing über die kürzere v1.0-Kampagne (passiv verliert früh, solide gewinnt Normal).
- [ ] Langlauf-Test über eine volle Partie (< 10 s) und Performance-Messung im Endgame (Sim ≤ 4 ms, Render ≤ 8 ms).

## Später

- Zurückgestellt bis nach der ersten v1.0: NK-006 Mana, Heiliger Hain, weitere Königsfähigkeiten

- NK-008 Zweite Karte
- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Reichweitenkreis schon im Bau-Panel als Vorschau zeigen, bevor man den Turm kauft.
- Gegner-Info beim Antippen in der Nacht (LP, Ziel).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.

## Erledigt

- NK-014 Hauptmenü und Schwierigkeit – v0.8.0

- NK-005 Gegner und Bosse für 30 Nächte – v0.7.0

- NK-004 Kronrat-Baum – v0.6.0

- NK-013 Mehr Licht für die erste Nacht – v0.5.1

- NK-011 Die erste Nacht – v0.5.0

- NK-003 Upgrade-Stufen und Pfade, sichtbare Ausbaustufen, Magierturm, Hof und Bot-Balancing – v0.4.0

- NK-002 Expansion: 2 Ringe Regionen, Straßennetz mit Front, Eroberung (Gold + Truppen + Beute), Kaserne + Truppen, Rohstofffelder (Mine, Holzfäller, Steinmetz), Sieg nach Nacht 8, Bot-Tests (Expansion lohnt sich) – v0.3.0

- NK-010 Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Pastell-Stil laut ART.md, weicher Tag/Nacht-Übergang, Bau-Animation, Fehlerbildschirm, Backup-Speicherstand, Fuzz-/Determinismus-/Langlauf-Test, `GLOSSAR.md` – v0.2.0

- NK-001 Spielbarer Kern-Loop: Burg, Bauplätze + Straßenplätze, Haus/Bogenturm/Palisade, Wellenvorschau, Plünderer, Feuerregen, Morgen mit Einkommen/Ruinen, Sieg nach Nacht 5, Bot-Balancing-Tests – v0.1.0

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
