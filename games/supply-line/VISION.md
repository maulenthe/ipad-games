# Supply Line – Vision

**Pitch:** Tower Defense, bei dem Türme nicht einfach schießen – sie brauchen **Munition aus deiner eigenen Wirtschaft**.
Holzfäller → Pfeilmacher → Bogenturm. Bricht die Versorgung zusammen, verstummt die Verteidigung.

**Vorbilder:** Bloons TD 6 (Turm-Upgrade-Pfade, Wellen-Rhythmus), Factorio/Mindustry light (Produktionsketten),
Mini Metro (Klarheit, Netzwerk-Denken), Kingdom Rush (Lesbarkeit).

## Kern-Loop

1. **Bauphase (vor jeder Welle, Zeit pausiert oder langsam):** Rohstoff-Gebäude auf passende Felder (Wald, Erz, Öl),
   Verarbeiter dazwischen, Türme entlang des Gegnerpfads. Alles muss im **Versorgungsnetz** eines Depots liegen.
2. **Welle:** Gegner laufen den Pfad entlang. Produktion läuft weiter, Güter fließen sichtbar durchs Netz,
   Türme verbrauchen Munition pro Schuss.
3. **Zwischen Wellen:** Gold für Kills → ausbauen, Engpässe beheben, Upgrades.
4. **Run-Ende:** Forschungspunkte → dauerhafter Tech-Baum.

## Design-Säulen

1. **Zwei Spiele in einem, ein Kopf:** Verteidigung *und* Logistik – aber jede Ebene bleibt einfach genug fürs iPad.
2. **Engpässe sind das Spiel.** Der Spieler soll sehen, wo es klemmt (leere Munitionsanzeige, Stau im Netz) und es lösen wollen.
3. **Sichtbarer Fluss.** Güter bewegen sich als kleine Punkte – man *sieht* seine Wirtschaft arbeiten.
4. **Tiefe durch Kombination**, nicht durch Masse: wenige Gebäude, die sich interessant verketten.

## Logistik-Modell (bewusst einfach)

- **Depot** mit Versorgungsradius. Gebäude im Radius gehören zum Netz und tauschen Güter automatisch (Durchsatz-limitiert).
- Mehrere Depots können sich verbinden (Radien überlappen). Später: **Straßen** als Upgrade für mehr Durchsatz.
- Kein Förderband-Gefummel, kein Drag-Bauen von Leitungen in v1.

## Ketten (Ziel 1.0)

| Rohstoff | Verarbeitung | Munition | Turm |
|---|---|---|---|
| Holz | Pfeilmacher | Pfeile | Bogenturm (schnell, schwach) |
| Erz → Eisen (Schmelze) | Gießerei | Kanonenkugeln | Kanone (Flächenschaden) |
| Öl | Raffinerie | Brandöl | Flammenwerfer (Schaden über Zeit) |
| Kristall | Labor | Energiezellen | Tesla (Kettenblitz, gegen Schilde) |

Jeder Turm: 2 Upgrade-Pfade à 3 Stufen (Bloons-Stil). Höhere Stufen verbrauchen mehr oder bessere Munition.

## Version 1.0 („fertig“)

4 Ketten, 4 Turmtypen mit Pfaden, 6 Gegnertypen (inkl. Schild, schnell, gepanzert, Boss), 3 Karten,
Tech-Baum (~20 Knoten), Endlos-Modus, Sound, saubere Balance (Karte in 20–30 Minuten).

## Nicht-Ziele

Keine Förderbänder, kein freies Straßenbauen in v1, keine Hunderte Gebäudetypen, kein Echtzeit-Mikromanagement.

## Look & Feel

Draufsicht auf Gitter, Grüntöne, Rohstoff-Felder klar erkennbar, Güter als farbige Punkte, die sich bewegen.
Munitionsbalken an jedem Turm – rot blinkend, wenn leer.
