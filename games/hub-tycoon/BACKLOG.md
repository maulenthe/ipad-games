# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### HT-001 Spielbarer Kern-Loop → v0.1.0
Ersetzt den Fundament-Platzhalter. Kein Gitter mehr – freie Karte. Städte, Flugzeugtypen und Kosten **datengetrieben in `config.js`**.
- [ ] Stilisierte Europakarte mit 6 Startstädten, alle 3 Wochen eine neue Stadt.
- [ ] Passagier-Spawn mit Ziel (Symbol der Zielstadt), sichtbare Warteschlangen, Terminal-Kapazität.
- [ ] Route per Drag anlegen (claimed drag in `onDragStart`), Route als Bogen, Eröffnungskosten.
- [ ] Narrowbody kaufen und Route zuweisen; pendelt automatisch, lädt Direktpassagiere.
- [ ] Einnahmen nach Distanz, Treibstoff pro Flug, Wartung pro Woche; Reputation sinkt bei Überfüllung; Game Over bei Reputation 0 oder Bankrott.
- [ ] HUD: Kasse, Datum, Reputation, Passagiere.
- [ ] Tests: deterministischer Spawn, Laden/Entladen, Bilanz, Simulation „ohne Routen Game Over, sinnvolles Netz überlebt 8 Wochen“.

## Als Nächstes

### HT-002 Ticketpreise + Routen-Panel + Monatsbilanz

### HT-003 Umsteigen + Hub-Status (Pfadsuche im Netz, Hub-Bonus)

### HT-004 Flotte: Turboprop / Narrowbody / Widebody, Flugzeuge verschieben

### HT-005 Flughafen-Ausbau (Terminal, Gates, Startbahn, Lounge)

### HT-006 Airline-Entwicklungsbaum (VISION §6)

### HT-007 Kredite, 5-Jahres-Ziel, Unternehmenswert, Endscreen

### HT-008 Ereignisse, Bot-Balancing, Sound

## Später

- HT-009 Alle 24 Städte, Endlos-Modus, Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

## Erledigt

- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
