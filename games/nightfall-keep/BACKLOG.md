# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### NK-003 Upgrade-Stufen und Pfade (VISION §4) → v0.4.0
- [ ] Jedes Gebäude hat 3 Stufen. Ab Stufe 2 wählst du einen von zwei Pfaden (Tabelle VISION §4).
- [ ] Upgrades sind am Modell sichtbar (Größe, Farbe, Details).
- [ ] Magierturm als neues Gebäude (Feuer: Brand / Frost: Verlangsamung).
- [ ] Bot-Balancing: Upgrades sind gegenüber „mehr Gebäude“ eine echte Alternative.

## Als Nächstes

### NK-011 Geführtes Tutorial (ART.md, STANDARDS §7)
- [ ] Erste Partie mit 5–10 Schritten: Spotlight auf das Ziel, Text ≤ 2 Sätze, weiter erst nach der verlangten Aktion.
- [ ] Schritte als Daten in `config.js`. Fortschritt im Meta-Speicher. Überspringbar, im Menü neu startbar.
- [ ] Kontext-Tipps beim ersten Auftreten neuer Mechaniken (einmalig, abschaltbar).

### NK-004 Kronrat-Baum (VISION §5)

### NK-005 Gegner-Roster + Bosse, 30 Nächte

### NK-006 Mana, Heiliger Hain, weitere Königsfähigkeiten

### NK-012 Audio-Modul (STANDARDS §6, ART.md)
- [ ] `src/audio.js` mit WebAudio-Synthese: Effekte (Bauen, Pfeile, Glocke) und Musik (Tag/Nacht).
- [ ] Standardmäßig aus. Schalter für Effekte und Musik getrennt, Lautstärke, dauerhaft im Meta-Speicher.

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

- NK-002 Expansion: 2 Ringe Regionen, Straßennetz mit Front, Eroberung (Gold + Truppen + Beute), Kaserne + Truppen, Rohstofffelder (Mine, Holzfäller, Steinmetz), Sieg nach Nacht 8, Bot-Tests (Expansion lohnt sich) – v0.3.0

- NK-010 Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Pastell-Stil laut ART.md, weicher Tag/Nacht-Übergang, Bau-Animation, Fehlerbildschirm, Backup-Speicherstand, Fuzz-/Determinismus-/Langlauf-Test, `GLOSSAR.md` – v0.2.0

- NK-001 Spielbarer Kern-Loop: Burg, Bauplätze + Straßenplätze, Haus/Bogenturm/Palisade, Wellenvorschau, Plünderer, Feuerregen, Morgen mit Einkommen/Ruinen, Sieg nach Nacht 5, Bot-Balancing-Tests – v0.1.0

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
