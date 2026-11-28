# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Sprint-Ziel (2 Tage, ~16 Sessions):** v0.9 Release-Kandidat laut VISION.md Abschnitt 13.

## Jetzt

### SL-002 Wellenrhythmus → v0.2.0
- [ ] Bauphase/Welle nach VISION §3, Button „Welle starten / früher rufen (+N Gold)“ mit Bonusformel aus config.
- [ ] Wellenvorschau (Icons der Gegnertypen der nächsten Welle). 40-Wellen-Gerüst in config (erst Läufer + Schwarm).
- [ ] Gegner „Schwarm“.
- Hinweis aus SL-001: Bauphase hat bereits Countdown (75 s vor Welle 1, 30 s danach) und Knopf „Welle starten“ (`startWave`). Produktion läuft in der Bauphase weiter → früher rufen = Gold gegen weniger Munitionsvorrat (echter Trade-off).

## Als Nächstes (Sprint-Reihenfolge)

### SL-003 Lesbarkeit der Logistik → v0.3.0
- [ ] Infopanel bei Tap auf Gebäude: Status („Wartet auf Holz“), Ein-/Ausgang pro Minute, Lagerstand.
- [ ] Netz-Overlay: Radien + Depot-Auslastung grün/gelb/rot. Warn-Icons bei Türmen < 20 % Munition.
- [ ] Turm-Priorität „hoch“ und Zielmodus (Erster/Letzter/Stärkster/Nächster).

### SL-004 Technologiebaum v1 + Labor → v0.4.0
- [ ] Labor wandelt Güter in FP. Tech-Baum-Panel mit 3 Ästen (erst die Knoten, die bisher Inhalte haben: Depot II/III, Lagerhaus, Munitionseffizienz, Kette B).

### SL-005 Kette B + Dampfmörser + Panzerkäfer → v0.5.0
- [ ] Mine, Zeche, Schmelze (2 Eingänge!), Gießerei, Dampfmörser mit Flächenschaden, Gegner Panzerkäfer mit Rüstung.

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
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt

- SL-001 Spielbarer Kern-Loop: Karte Kohlental, Depot-Netz mit Durchsatz, Kette A, Armbrust mit Munition, Wellen 1–10, Sieg/Niederlage, Abriss 70 % – v0.1.0
- SL-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
