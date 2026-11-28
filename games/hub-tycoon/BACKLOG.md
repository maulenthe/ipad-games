# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Jedes Item hat Akzeptanzkriterien – erst wenn alle erfüllt sind, ist es erledigt.
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie).

## Jetzt

### HT-001 Spielbarer Kern-Loop (Ziel: v0.1.0)
Ersetzt den Fundament-Platzhalter (Marker) durch das echte Spiel. Kein Gitter mehr – freie Karte.
- [ ] Stilisierte Europakarte (einfache Küstenlinie, dunkel) mit 6 Startflughäfen (u. a. Berlin, London, Paris, Rom, Madrid, Stockholm); weitere erscheinen über die Zeit.
- [ ] Passagiere erscheinen an Flughäfen mit einem Ziel (Symbol in der Farbe/Form des Zielflughafens), sichtbar als Warteschlange.
- [ ] Route anlegen per Drag von Flughafen A zu B (claimed drag in `onDragStart`); Route als Bogen gezeichnet. Kostet Gold.
- [ ] Flugzeug kaufen und einer Route zuweisen; es pendelt automatisch, lädt passende Passagiere (nur Direktflüge in v0.1), Kapazität begrenzt.
- [ ] Ticketeinnahmen nach Distanz, Treibstoffkosten pro Flug, Unterhalt pro Woche.
- [ ] Terminal-Kapazität pro Flughafen: Überfüllung senkt die Zufriedenheit; Zufriedenheit 0 → Game Over mit Statistik und „Neues Spiel“.
- [ ] HUD: Geld, Woche, Zufriedenheit, beförderte Passagiere.
- [ ] Tests: Passagier-Spawn deterministisch, Laden/Entladen korrekt, Einnahmen/Kosten, Simulationstest „ohne Routen kommt Game Over, mit sinnvollem Netz überlebt man 4 Wochen“.

## Als Nächstes

### HT-002 Wöchentliche Wahl
- [ ] Jede Woche pausiert das Spiel und bietet 2 Belohnungen (Flugzeug, Terminal-Erweiterung, Gratis-Route …).

### HT-003 Umsteigen
- [ ] Passagiere ohne Direktverbindung reisen über Umsteigeflughäfen (Pfadsuche im Routennetz).
- [ ] Hub-Bonus für Umsteiger; Umsteiger belegen Terminal-Plätze.

### HT-004 Flugzeugtypen
- [ ] Turboprop / Narrowbody / Widebody mit Kapazität, Reichweite, Geschwindigkeit, Kosten (alles in `config.js`).

### HT-005 Flughafen-Ausbau
- [ ] Gates, Terminal, Startbahn als Ausbaustufen pro Flughafen mit klaren Effekten.

## Später

- HT-006 Szenario-Modus (Ziele, Zeitlimit) + erstes Szenario „Berlin wird Drehkreuz“
- HT-007 Nachfrage-Events (Messe, Ferienbeginn, Streik)
- HT-008 Statistik-Panel (Gewinn pro Route, Auslastung)
- HT-009 Ticketpreise pro Route einstellen (Auslastung vs. Marge)
- HT-010 Sound & Juice
- HT-011 Meta-Progression (Freischaltungen über Partien hinweg)
- HT-012 Balancing-Pass mit Simulationsläufen

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

## Erledigt

- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
