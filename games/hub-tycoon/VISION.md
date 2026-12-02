# Hub Tycoon – Spezifikation

> Festgelegt mit dem Gesellschafter am 2026-11-29. Entwicklungstempo: normal (Fokus des Studios liegt zuerst auf Supply Line).

## Version 1.0

Arbeite die Punkte in dieser Reihenfolge ab. Die Richtung vom 29. November 2026 gilt für die erste v1.0.

1. [x] **Einstieg:** Hauptmenü, Kampagne, Freies Spiel, Weiterspielen, Anleitung und Einstellungen.
2. [x] **Ruhiger Start:** Bediene die erste Route mit ein bis zwei Turboprops. Im Freien Spiel deckt die Grundgebühr die ersten zwei Flugzeuge ab. Ab Woche 2 zeigt eine Ankündigung die nächste Stadt. Eine laufende Anschlussfrist hat in der Kopfleiste Vorrang. Die Frist ersetzt die Ankunftsmeldung derselben Stadt. Das erste Kapitel ergänzt nur Amsterdam. Passagiere kommen verteilt über den Tag.
3. [x] **Ziele und Routenbilanz:** Zeige das nächste Ziel, Sitzplätze und Nachfrage. Die Monatsbilanz zeigt Gewinn oder Verlust. Vor der ersten Bilanz zeigt die Route einen kurzen Hinweis und lässt Platz für die Flugzeugwahl. Der Unternehmenswert zählt für den dritten Stern und als Bestwert im Freien Spiel.
4. [x] **Kapitel schalten Systeme frei:** In Berlin–Paris lernst du Direktflüge und Turboprops. Im Europanetz kommen Umsteigen und größere Flugzeuge hinzu. In Alpenkreuz baust du Flughäfen zu Hubs aus. Nach der ersten Spielminute kannst du Preise ändern und einen Kredit aufnehmen.
5. [x] **Vier Entscheidungen:** Vergleiche Startkosten, Wochenkosten und Unternehmenswert bei Kauf oder Leasing. Vergleiche die Profile anhand derselben Route mit einem oder zwei Flugzeugen. Prüfe den Ruf nach vier Wochen und seine Wirkung auf die Nachfrage. Vor dem Hub-Ausbau siehst du Kapazität und Umsteige-Nachfrage. Vor dem Streckenausbau siehst du die Wirkung einer neuen Route oder eines zusätzlichen Flugzeugs. Kompakte Flugzeugkarten vergleichen Sitze, Änderung des Gewinns und Routenergebnis pro Woche.
6. [x] **Druck im Netz:** Figuren zeigen Wartende nach Ziel. Volle Terminals warnen vor Rufverlust. Fixkosten, Kredit und Pleite-Warnung sind spielbar. Die Pleite-Warnung erscheint innerhalb von zwölf Wochen und bis zum letzten Wochenabschluss der Kampagne. Bei negativer Kasse warnt sie sofort. Der Hinweis erscheint auf der freien Kartenseite neben dem offenen Panel. In den Finanzen nennt sie den größten erfassten Wochenverlust. In Alpenkreuz und im Freien Spiel kündigt Nordlicht Air die Strecke und den Ticketpreis zwei Wochen vorher an. Nach dem Start siehst du die Auswirkung auf Direktbuchungen.
7. [x] **Story-Kampagne und Freies Spiel:** Berlin–Paris, Europanetz und Alpenkreuz führen vom Linienflug zum Drehkreuz. „Transatlantik“ verbindet London mit New York. Die Freigabe des v1.0-Umfangs durch Mauritz steht aus. Freies Spiel bleibt.
8. [x] **Flughäfen und Flotte:** Drei Flugzeugtypen, drei Terminalstufen und die Flughafen-Ausbauten Gates, Startbahn, Lounge und Wartungshangar haben eigene Bilder mit Canvas-Ersatz. Die Ausbauwahl nennt den Wert vor und nach einem Kauf.
9. [x] **Referenzbalance Europa:** Prüfe 20–30 Minuten bei 1× und Sterne für beide Profile. Untätige Airlines verlieren. „Transatlantik“ besteht denselben 20–30-Minuten-Test mit Kauf und Leasing.

## 1. Pitch

**Baue aus einer europäischen Regional-Airline ein weltweites Netz.** Ziehe Routen mit dem Finger, kaufe Flugzeuge, setze Preise, baue Flughäfen aus –
und halte das Netz am Laufen, während die Nachfrage wächst. Mini-Metro-Eleganz mit echter Tycoon-Wirtschaft.

**Vorbilder:** Mini Metro (Linien ziehen, wachsender Druck, Ästhetik), Airport/Airline Tycoon (Flotte, Ausbau, Preise),
Transport Tycoon (Netz-Denken).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | Kurze Szenarien sowie freies Spiel, jederzeit pausierbar mit Autosave |
| Wirtschaftstiefe | **Mittelweg:** Netzdesign im Kern + Flotte, Ausbau, Ticketpreise. Eine Konkurrenz-Airline in Alpenkreuz und im Freien Spiel |
| Karte | **Europa** (~24 Städte, freigeschaltet über die Zeit) |
| Progression | **Upgrade-Bäume im Spiel** (Flughafen-Ausbau + Airline-Entwicklungsbaum) |
| Grafik | **Minimalistisch-flach**, Mini-Metro-Stil |

## 3. Kern-Loop

1. **Passagiere** erscheinen an Flughäfen mit einem Ziel (Symbol in Farbe/Form der Zielstadt). Nachfrage hängt von Stadtgröße und Distanz ab.
2. **Routen** per Drag zwischen zwei Flughäfen ziehen (Bogenlinie). Kosten: Eröffnungsgebühr + Slotgebühr pro Woche.
3. **Flugzeuge** kaufen oder leasen und Routen zuweisen; sie pendeln automatisch, nehmen Direkt- und (ab v0.3) Umsteigepassagiere mit.
4. **Ticketpreis pro Route** (Regler: günstig / normal / premium): beeinflusst Nachfrage, Zufriedenheit und Marge.
5. **Druck:** Wachsende Nachfrage, neue Städte. Überfüllte Terminals senken die **Reputation**; Reputation 0 oder Bankrott = Game Over.
6. **Ziel:** Erreiche Szenarioziele und verdiene Sterne. Im freien Spiel misst der Unternehmenswert den Erfolg.

## 4. Wirtschaft

- **Einnahmen:** Ticketpreis × Distanz-Faktor × Preisstufe. Umsteiger an einem **Hub** bringen Hub-Bonus.
- **Kosten:** Treibstoff pro Flug (abhängig von Typ und Distanz), Wartung/Leasing pro Woche, Slotgebühren, Kreditzinsen.
- **Kredit:** Bis zu einer Grenze aufnehmbar, Zinsen wöchentlich → Wachstum vs. Risiko.
- **Monatsbilanz** (Panel): Gewinn pro Route, Auslastung, schwächste Route markiert.

## 5. Flotte

| Typ | Sitze | Reichweite | Tempo | Rolle |
|---|---|---|---|---|
| Turboprop | 50 | kurz | langsam | günstige Zubringer |
| Narrowbody | 150 | mittel | mittel | Arbeitspferd |
| Widebody | 300 | lang | schnell | nur auf starken Hub-Routen rentabel |

Flugzeuge können zwischen Routen verschoben werden (kurze Umrüstzeit).

## 6. Upgrade-Bäume

- **Flughafen-Ausbau** (pro Flughafen): Terminal (Warteplätze), Gates (gleichzeitige Abfertigung), Startbahn (Takt), Lounge (Reputation), **Hub-Status** (erst ab Stufe X, ermöglicht Umsteige-Bonus).
- **Airline-Entwicklung** (global, Punkte durch Meilensteine: beförderte Passagiere, Jahresgewinn): Äste **Betrieb** (Treibstoffeffizienz, schnellere Abfertigung),
  **Marketing** (mehr Nachfrage, Premium-Akzeptanz), **Flotte** (Widebody freischalten, günstigeres Leasing).

## 7. Karte und Städte

Stilisierte Europakarte (Küstenlinien als einfache Polygone). Ziel für v1.0: Beginne im freien Spiel mit Berlin, London und Paris. Der erste weitere Flughafen öffnet nach 35 Tagen.
Weitere Städte kommen schrittweise hinzu (Wien, Amsterdam, Warschau, Lissabon, Athen, Istanbul, Dublin, Prag, Kopenhagen, Zürich, Barcelona, München …).
Stadtgröße (S/M/L) bestimmt Nachfrage und maximale Ausbaustufe.

## 8. Bedienung (iPad)

Drag von Flughafen zu Flughafen = Route. Tap auf Route = Panel (Flugzeuge, Preis, Bilanz, schließen). Tap auf Flughafen = Ausbau-Panel.
Flotten-Leiste unten (Flugzeuge kaufen, per Tap einer Route zuweisen). Oben: Kasse, Datum, Reputation, Passagiere.

## 9. Look & Feel

Helles Kartenpapier, dezente Küstenlinien, Flughäfen als weiße Kreise (Größe = Stadtgröße), Routen als farbige Bögen,
Flugzeuge als kleine Dreiecke, Passagiere als Ziel-Symbole am Flughafen. Kein Audio (Entscheidung des Gesellschafters, 2026-11-29).

## 10. Weitere Inhalte

Der Umfang der ersten Version steht oben. Weitere Städte, Ereignisse und zusätzliche Knoten im Airline-Baum folgen danach.

## 11. Nicht-Ziele

Weitere Konkurrenz-Airlines, realistische Flugsimulation, Personalmanagement, echte Kartengrafik, Multiplayer.
