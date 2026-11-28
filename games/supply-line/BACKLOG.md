# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Jedes Item hat Akzeptanzkriterien – erst wenn alle erfüllt sind, ist es erledigt.
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie).

## Jetzt

### SL-001 Spielbarer Kern-Loop (Ziel: v0.1.0)
Ersetzt den Fundament-Platzhalter (Marker) durch das echte Spiel.
- [ ] Karte auf Gitter mit festem, sichtbarem Gegnerpfad (Start → Ziel), Waldfeldern und einem vorgegebenen Start-Depot.
- [ ] Bau-Leiste unten: **Holzfäller** (nur auf Wald, produziert Holz), **Pfeilmacher** (Holz → Pfeile), **Bogenturm** (verbraucht 1 Pfeil pro Schuss), **Depot** (Versorgungsradius).
- [ ] Bauen nur im Versorgungsradius eines Depots; Radius wird beim Platzieren angezeigt. Bauen kostet Gold.
- [ ] Güter fließen im Netz automatisch zu Verbrauchern (einfache Verteil-Logik mit Durchsatzlimit), sichtbar als kleine bewegte Punkte.
- [ ] Turm zeigt Munitionsbalken; ohne Munition schießt er nicht (deutliches Signal).
- [ ] 10 Wellen eines Gegnertyps mit steigender Stärke; Button „Welle starten“; Gold pro Kill.
- [ ] Leben: Gegner im Ziel kosten Leben; 0 Leben → Niederlage, Welle 10 überstanden → Sieg (jeweils mit „Neues Spiel“).
- [ ] HUD: Gold, Leben, Welle x/10, Lagerbestand Holz/Pfeile.
- [ ] Tests: Produktion/Verbrauch, kein Schuss ohne Munition, Bauen außerhalb des Radius scheitert, Simulationstest „Türme ohne Versorgung verlieren, versorgte Türme halten Welle 3“.

## Als Nächstes

### SL-002 Engpass-Sichtbarkeit
- [ ] Tap auf ein Gebäude zeigt Ein-/Ausgang pro Minute und ob es wartet („Wartet auf Holz“).
- [ ] Warn-Icon über Türmen mit < 20 % Munition.

### SL-003 Zweite Kette: Erz → Eisen → Kanonenkugeln → Kanone
- [ ] Erzfelder, Schmelze, Gießerei, Kanonenturm mit Flächenschaden.
- [ ] Gepanzerter Gegnertyp, gegen den Pfeile schwach sind.

### SL-004 Turm-Upgrade-Pfade (Bloons-Stil)
- [ ] Bogen- und Kanonenturm mit je 2 Pfaden à 3 Stufen; nur ein Pfad über Stufe 2.

### SL-005 Meta-Progression v1 (Forschung)
- [ ] Forschungspunkte am Run-Ende, Tech-Baum mit 6–8 Knoten (z. B. +Depot-Radius, schnellere Holzfäller), dauerhaft über `saver.saveMeta`.

## Später

- SL-006 Straßen zwischen Depots (mehr Durchsatz, sichtbarer Transport)
- SL-007 Öl-Kette + Flammenwerfer
- SL-008 Schild-Gegner + Kristall-Kette + Tesla
- SL-009 Zweite und dritte Karte
- SL-010 Endlos-Modus mit Bestenliste (lokal)
- SL-011 Sound & Juice
- SL-012 Balancing-Pass mit Simulationsläufen

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

## Erledigt

- SL-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
