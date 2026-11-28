# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Sprint-Ziel (2 Tage, ~16 Sessions):** v0.9 Release-Kandidat laut VISION.md Abschnitt 13.

## Jetzt

### SL-005 Kette B + Dampfmörser + Panzerkäfer → v0.5.0
- [ ] Mine, Zeche, Schmelze (2 Eingänge!), Gießerei, Dampfmörser mit Flächenschaden, Gegner Panzerkäfer mit Rüstung.
- Hinweis: Tech-Knoten `chainB` existiert schon (`soon: 'v0.5'` in config entfernen). Die neuen Gebäude erst nach Forschung in der Bauleiste freigeben. Labor-Rezept auf mehrere Güter erweitern (Eisen/Granaten = mehr FP, VISION §8). `victoryWave` danach anheben (Idee im Backlog).

## Als Nächstes (Sprint-Reihenfolge)

### SL-006 Upgrade-Pfade Armbrust + Mörser → v0.6.0
- [ ] Je 2 Pfade à 3 Stufen nach VISION §6 inkl. Bloons-Regel, Stufe 3 erfordert Tech-Knoten „Feuerkraft“.

### SL-007 Kette C + Flammenwerfer + Flieger/Schildträger → v0.7.0

### SL-008 Kette D + Tesla-Spule + Heiler + Upgrade-Pfade Flamme/Tesla → v0.8.0

### SL-009 Bosse, vollständige 40 Wellen, Signalturm → v0.8.x

### SL-010 Bot-Balancing → v0.8.x
- [ ] Skriptbarer Bot-Spieler in `tests/` (passiv / solide), Simulation aller 40 Wellen headless. Balancing-Werte anpassen, bis: passiv verliert vor Welle 12, solide gewinnt Normal knapp.

### SL-011 Tutorial + Sound + Statistik-Endscreen → v0.9.0 (Release-Kandidat)

## Später

- SL-012 Karte 2 „Messingküste“ + Kartenauswahl
- SL-013 Schwierigkeitsgrade, Endlos-Modus nach Sieg
- SL-014 Reparaturwerkstatt, weitere Support-Gebäude
- SL-015 Karte 3, v1.0-Politur

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- **Platzierungs-Vorschau:** Beim Bauen eines Turms vor dem Antippen Reichweitenkreis zeigen (Ziehen + Loslassen = bauen), damit Fehl-Taps seltener werden.
- **Lieferroute sichtbar machen:** Beim Antippen eines Turms kurz die Route seiner letzten Lieferung hervorheben.
- **Sieg-Welle mitwachsen lassen:** `waves.victoryWave` mit jedem neuen Turm anheben (Mörser → 25, Flamme/Tesla → 40).
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt

- SL-004 Technologiebaum v1 + Labor: Labor (Bolzen → FP), Baum mit 3 Ästen (Doppelschicht, Depot II/III, Lagerhaus, Munitionseffizienz, Notreserve; Kette B angekündigt), Depot-/HQ-Ausbau – v0.4.0
- SL-003 Lesbarkeit der Logistik: Netz-Ansicht mit Depot-Auslastung, Raten pro Minute, Zielmodi, Nachschub-Priorität, Munitionswarnung – v0.3.0
- SL-002 Wellenrhythmus: Früher rufen mit Bonus, Wellenvorschau, 40-Wellen-Gerüst, Schwarm; Sieg vorläufig nach Welle 15 (`victoryWave`) – v0.2.0
- SL-001 Spielbarer Kern-Loop: Karte Kohlental, Depot-Netz mit Durchsatz, Kette A, Armbrust mit Munition, Wellen 1–10, Sieg/Niederlage, Abriss 70 % – v0.1.0
- SL-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
