# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### NK-001 Spielbarer Kern-Loop → v0.1.0
Ersetzt den Fundament-Platzhalter. Datenmodell für Regionen, Bauplätze, Gebäude, Gegner und Nächte **datengetrieben in `config.js`**.
- [ ] Karte mit Burg im Zentrum, Startregion mit 8 Bauplätzen, 6 angrenzende dunkle Regionen (noch nicht eroberbar).
- [ ] Tag: Haus, Bogenturm, Palisade baubar (Tap auf Bauplatz → Panel). Wellenvorschau mit Pfeilen an den Rändern.
- [ ] Nacht: Plünderer kommen über Pfade, greifen Gebäude auf dem Weg und dann die Burg an; Türme schießen automatisch.
- [ ] Eine Königsfähigkeit: **Feuerregen** (Abklingzeit, Tap auf Zielgebiet).
- [ ] Morgen: Einkommen. Sieg nach Nacht 5 (vorläufig), Niederlage wenn die Burg fällt; Endscreens mit „Neues Spiel“.
- [ ] Tests: Bauen/Kosten, Einkommen, Fähigkeit-Abklingzeit, Simulation „ohne Bauen verliert man bis Nacht 5, sinnvolle Strategie gewinnt“.

## Als Nächstes

### NK-002 Expansion
- [ ] Angrenzende Regionen erobern (Gold + Truppen aus Kaserne), neue Bauplätze und Rohstofffelder, neue Angriffsrichtungen.
- [ ] Kaserne + Truppen (verteidigen nachts automatisch an der nächsten Front).

### NK-003 Upgrade-Stufen und Pfade (VISION §4)

### NK-004 Kronrat-Baum (VISION §5)

### NK-005 Gegner-Roster + Bosse, 30 Nächte

### NK-006 Mana, Heiliger Hain, weitere Königsfähigkeiten

### NK-007 Bot-Balancing, Sound, Statistik-Endscreen

## Später

- NK-008 Zweite Karte, Schwierigkeitsgrade
- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

## Erledigt

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
