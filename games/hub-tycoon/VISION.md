# Hub Tycoon – Spezifikation

> Festgelegt mit dem Gesellschafter am 2026-11-29. Entwicklungstempo: normal (Fokus des Studios liegt zuerst auf Supply Line).

## Version 1.0

Diese Ziele stammen aus dem Probespiel des Gesellschafters vom 29. November 2026. Sie geben den Stand für die erste v1.0 vor.

- [x] **Hauptmenü:** Szenarien, Freies Spiel, Weiterspielen, Anleitung, Einstellungen. → Freies Spiel, Berlin–Paris und die Menüwege stehen. Mehr Szenarien folgen.
- [x] **Langsamer Early Game:** Klein starten (2–3 Städte, 1 Flugzeug, wenige Passagiere). Die Karte öffnet sich langsam. Tempo im Start deutlich ruhiger.
- [x] **Ziele als Wegweiser:** Kleine Aufträge führen durch den Start (z. B. „Verbinde Berlin–Paris“, „Kaufe das 2. Flugzeug“).
- [x] **Klare Gewinnanzeige:** Im Routenpanel stehen Gewinn oder Verlust, Umsatz und Kosten des letzten Monats. → HT-015.
- [ ] **Weichen für das Late Game im Early Game:** Hub-Wahl, Airline-Profil (z. B. Billig/Premium), Flotten-Strategie (klein vs. groß, Kauf vs. Leasing), Expansion vs. Dichte. Jede Wahl braucht einen echten Trade-off. → HT-016 ergänzt Billig- und Premium-Profile mit Auswirkungen auf Preis, Nachfrage und Reputation.
- [x] **Druck:** Überfüllte Terminals (wie Mini Metro) und Finanzen (Kredite, Fixkosten, Pleite-Gefahr). Keine weiteren Druckquellen für v1.0. → HT-016 ergänzt Kredit, Flottenkosten und Pleite-Prognose.
- [ ] **Struktur: Szenarien + Freies Spiel.** Kurze Szenarien mit Zielen und 1–3 Sternen. Dazu Highscore (Unternehmenswert), Jahresbilanz und Meilensteine. → HT-019 ergänzt Europanetz und den Bot-Referenzlauf. HT-020 ergänzt Alpenkreuz, schaltet drei Szenarien nacheinander frei und zeigt Sternziele, Restzeit und Ergebnis.
- [x] **Grafik:** Gelände, Meer und Küsten sind neu gestaltet. Terminal, Gates, Startbahn und Lounge sind auf der Karte sichtbar. → HT-018.
- [ ] **Priorität:** Erst Early Game, Tempo und Balance. Danach Grafik.

## 1. Pitch

**Baue eine Airline über Europa.** Ziehe Routen mit dem Finger, kaufe Flugzeuge, setze Preise, baue Flughäfen aus –
und halte das Netz am Laufen, während die Nachfrage wächst. Mini-Metro-Eleganz mit echter Tycoon-Wirtschaft.

**Vorbilder:** Mini Metro (Linien ziehen, wachsender Druck, Ästhetik), Airport/Airline Tycoon (Flotte, Ausbau, Preise),
Transport Tycoon (Netz-Denken).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | Kurze Szenarien sowie freies Spiel, jederzeit pausierbar mit Autosave |
| Wirtschaftstiefe | **Mittelweg:** Netzdesign im Kern + Flotte, Ausbau, Ticketpreise. **Keine Konkurrenz-Airlines** |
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

Konkurrenz-Airlines, realistische Flugsimulation, Personalmanagement, echte Kartengrafik, Multiplayer.
