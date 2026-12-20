# Hub Tycoon – Spezifikation

## Richtung 2.0 (Gesellschafter, 2026-12-03) – gilt vor allen Abschnitten darunter

> Feedback von Mauritz: „Alles da, tolle Mechanismen, aber die Balance ist komplett off. Das Flugzeug fliegt viel zu langsam. Mehr Action, liebevoll, wie Mini Metro.
> Erst aktiv spielen, später mit mehr Geld tolle Sachen kaufen. Nicht ganz so kompliziert. Liebevoller, spielbarer, witziger.“
> Hub Tycoon wird voraussichtlich Spiel 2 des Studios im App Store.

**Zielbild: „Mini Metro mit Flugzeugen und Herz.“**

1. **Die ersten 60 Sekunden.** Der Spieler zieht eine Route. Ein Flugzeug hebt sofort ab. Passagiere steigen sichtbar ein und aus. Geld fliegt sichtbar in die Kasse.
2. **Tempo.** Eine kurze Strecke (Berlin–Paris) dauert bei 1× 5 bis 8 Sekunden. Ein Umlauf dauert unter 20 Sekunden. Ein Tag dauert etwa 1 Minute (bis 07.12. hieß er „Woche“). Es gibt eine Uhr für alle Modi.
3. **Aktives Spielen.** Der Kern: Routen ziehen, Flugzeuge einsetzen und verschieben, auf Warteschlangen reagieren. Ziel: alle 10 bis 20 Sekunden eine kleine Entscheidung.
4. **Positive erste 10 Minuten.** Gewinn in Woche 1. Zweites Flugzeug nach 2 bis 5 Minuten. Erster Ausbau nach etwa 10 Minuten. Keine Pleite-Warnung bei normalem Spiel.
   Untätigkeit verliert langsam. Überdehnung (viele Routen, wenige Flugzeuge) ist die Gefahr.
5. **Drei Verben am Anfang:** verbinden, Flugzeug einsetzen, ausbauen. Alle anderen Systeme kommen über **Meilensteine** (Passagiere), je mit einem Satz Erklärung:
   1.000 Ausbau · 2.500 Narrowbody · 7.500 Airline-Entwicklung · 12.000 Hubs · 20.000 Unternehmenswert. Ticketpreis, Leasing und Kredit gibt es ab dem ersten Tag (07.12.).
6. **Schlanke Panels.** Je Panel eine Hauptzahl und eine Hauptaktion. Details auf Antippen (`STANDARDS.md` §4a).
7. **Liebe und Witz.** Kleine Animationen (Start, Landung, Kondensstreifen, Figuren, Münzen). Kurze, witzige Texte (Städte, Flugzeugnamen, Meilensteine). Lesbarkeit geht vor Effekten. 60 FPS bleibt Pflicht.
8. **Tycoon-Tiefe bleibt, aber später.** Größere Flugzeuge, Terminals, Startbahn, Hubs, Preise, Leasing, Kredit und Konkurrenz sind Belohnungen für Fortschritt.

**Was dieser Abschnitt überschreibt:**

- „Ruhiger Start“ (Version 1.0, Punkt 2) und die langsame Uhr der Kapitel (30 s je Tag): gestrichen. Eine Uhr: 8 s je Tag.
- Wahl des Airline-Profils vor dem Start (Punkt 5): entfällt am Start. Profile bleiben im Code für alte Spielstände. Eine spätere Wahl steht im Backlog.
- Vergleichsfenster beim Streckenausbau (Punkt 5): entfällt. Die Eröffnung zeigt ihren Preis beim Ziehen.
- Dritter Stern über den Unternehmenswert (Punkt 3 und 7): entfällt. Sterne zählen Passagiere.
- Freischaltung im freien Spiel über Kapitel und Spielminuten (Punkt 4): ersetzt durch Meilensteine. Kapitel behalten ihre festen Werkzeuge.
- Wirtschaft (§4) und Flotte (§5): neue Werte in `src/config.js`. Fixkosten laufen täglich. Jede weitere Route kostet mehr. Städte haben einen begrenzten Vorrat an Reisenden.
- Partiedauer: Kapitel dauern 7 bis 20 Minuten. Das freie Spiel bleibt offen.

> Festgelegt mit dem Gesellschafter am 2026-11-29. Entwicklungstempo: normal (Fokus des Studios liegt zuerst auf Supply Line).

## Version 1.0

Arbeite die Punkte in dieser Reihenfolge ab. Die Richtung vom 29. November 2026 gilt für die erste v1.0.

1. [x] **Einstieg:** Hauptmenü, Kampagne, Freies Spiel, Weiterspielen, Anleitung und Einstellungen.
2. [x] **Ruhiger Start:** Bediene die erste Route mit ein bis zwei Turboprops. Im Freien Spiel deckt die Grundgebühr die ersten zwei Flugzeuge ab. Ab Woche 2 zeigt eine Ankündigung die nächste Stadt. Eine laufende Anschlussfrist hat in der Kopfleiste Vorrang. Die Frist ersetzt die Ankunftsmeldung derselben Stadt. Das erste Kapitel ergänzt nur Amsterdam. Passagiere kommen verteilt über den Tag.
3. [x] **Ziele und Routenbilanz:** Zeige das nächste Ziel, Sitzplätze und Nachfrage. Die Monatsbilanz zeigt Gewinn oder Verlust. Vor der ersten Bilanz zeigt die Route einen kurzen Hinweis und lässt Platz für die Flugzeugwahl. Der Unternehmenswert zählt für den dritten Stern und als Bestwert im Freien Spiel.
4. [x] **Kapitel schalten Systeme frei:** In Berlin–Paris lernst du Direktflüge und Turboprops. Im Europanetz kommen Umsteigen und größere Flugzeuge hinzu. In Alpenkreuz baust du Flughäfen zu Hubs aus. Nach der ersten Spielminute kannst du Preise ändern und einen Kredit aufnehmen.
5. [x] **Vier Entscheidungen:** Vergleiche Startkosten, Wochenkosten und Unternehmenswert bei Kauf oder Leasing. Vergleiche die Profile anhand derselben Route mit einem oder zwei Flugzeugen. Prüfe den Ruf nach vier Wochen und seine Wirkung auf die Nachfrage. Vor dem Hub-Ausbau siehst du Kapazität und Umsteige-Nachfrage. Vor dem Streckenausbau siehst du die Wirkung einer neuen Route oder eines zusätzlichen Flugzeugs. Kompakte Flugzeugkarten vergleichen Sitze, Änderung des Gewinns und Routenergebnis pro Woche.
6. [x] **Druck im Netz:** Figuren zeigen Wartende nach Ziel. Volle Terminals warnen vor Rufverlust. Fixkosten, Kredit und Pleite-Warnung sind spielbar. Die Pleite-Warnung erscheint innerhalb von zwölf Wochen und bis zum letzten Wochenabschluss der Kampagne. Bei negativer Kasse warnt sie sofort. Die Kasse zeigt die aktuelle Pleitewarnung. Die Finanzen öffnen dieselbe Prognose und nennen den größten erfassten Wochenverlust. In Alpenkreuz und im Freien Spiel kündigt Nordlicht Air die Strecke und den Ticketpreis zwei Tage vorher an. Ihre Wirkung und das Gegenmittel (Preis halten) stehen auf der Route (Regel in §4).
7. [x] **Story-Kampagne und Freies Spiel:** Berlin–Paris, Europanetz und Alpenkreuz führen vom Linienflug zum Drehkreuz. „Transatlantik“: drei Städte je Seite (London, Paris, Amsterdam · New York, Boston, Chicago). Nur der Widebody fliegt über den Ozean, das Kapitel hat 2 **Landerechte** (Routen über den Atlantik). Zubringer und Hubs an beiden Enden füllen die Langstrecke. Sterne zählen Atlantik-Passagiere (8.000 / 18.000 / 35.000). Die Freigabe des v1.0-Umfangs durch Mauritz steht aus. Freies Spiel bleibt.
8. [x] **Flughäfen und Flotte:** Drei Flugzeugtypen, drei Terminalstufen und die Flughafen-Ausbauten Gates, Startbahn, Lounge und Wartungshangar haben eigene Bilder mit Canvas-Ersatz. Die Ausbauwahl nennt den Wert vor und nach einem Kauf.
9. [x] **Referenzbalance Europa:** Prüfe 20–30 Minuten bei 1× und Sterne für beide Profile. Untätige Airlines verlieren. „Transatlantik“ (22 Minuten): Untätig 0 ★, ein Widebody 1 ★, beide Landerechte ohne Zubringer 2 ★, Zubringer und Hubs 3 ★ – in allen drei Profilen (`tests/transatlantic.test.js`).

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

### Wirtschaft in einem Satz je Zahl (Gesellschafter, 2026-12-07 – verbindlich, Werte in `src/config.js`)

Eine Rechnung gilt überall: **Fluggäste × Ticket − Flüge × Flugkosten − Fixkosten = Gewinn pro Tag.** Prognose, Routen-Fenster, Preis-Fenster und Bilanz zeigen dieselben Zeilen.

- **Nachfrage:** Jede Stadt schickt pro Tag eine feste Zahl Reisender los (klein 200, mittel 360, groß 600). Sie verteilen sich auf alle Ziele, die du anbietest. Große und nahe Ziele bekommen mehr. Die Reputation hebt oder senkt die Zahl (0,6× bis 1,4×).
- **Ticketpreis:** 40 € plus 16 € je 100 km, gerundet auf 5 €. Berlin–Paris: 180 €.
- **Preis-Hebel:** Du änderst den Preis je Route jederzeit, von −30 % bis +50 %. 10 % teurer bedeutet 10 % weniger Reisende.
- **Auslastung:** Fluggäste ÷ Sitze. Mehr Reisende als Sitze: Preis hoch oder Flugzeug dazu. Leere Sitze: Preis runter oder Flugzeug weg.
- **Umsatz je Flug:** Fluggäste an Bord × Ticket. Ein Umsteiger zahlt je Flug ein Ticket.
- **Flugkosten je Flug (Treibstoff und Crew):** Kilometer × 3 € (Turboprop), 7 € (Narrowbody) oder 12 € (Widebody), gerundet auf 10 €.
- **Fixkosten pro Tag:** je Flugzeug 5.000 / 12.000 / 25.000 €, bei Leasing dazu 4 % des Kaufpreises. Je Route 4.000 €; ab der vierten Route im freien Spiel 1.000 € mehr je weiterer Route. Verwaltung 6.000 €. Hub 15.000 €. Das Spiel bucht sie in sieben Teilen über den Tag. Im Hangar zahlt ein Flugzeug keine Wartung, nur die Leasingrate (20.12.).
- **Harte Kapitel (Gesellschafter 20.12.):** Berlin–Paris, Europanetz und Alpenkreuz teilen einen Regelsatz (`HARD` in `config.js`): Startgeld 80.000 / 150.000 / 200.000 €, Leasing 10 % des Kaufpreises pro Tag, Tickets auf 80 % des normalen Preises, Meilensteine zahlen 25 %. Die Nachfrage schwankt: Alle 7 Simulationstage trifft eine „Messe“ (+60 % Reisende) oder „Flaute“ (−45 %) eine bediente Stadt, 2 Tage vorher angekündigt, 5 Tage lang, immer im Wechsel und ohne Pause. Sternziele: 4.000 / 5.200 / 6.400, 34.000 / 42.000 / 50.000 und 27.000 / 36.000 / 45.000 Passagiere. Schranke `tests/hard-chapters.test.js`: „Lease 2 Flugzeuge und warte“ bleibt unter 72 % des ersten Ziels, der aktive Bot besteht 8 / 8 / 7 von 8 Partien und holt nie 3 Sterne. Transatlantik und Freies Spiel haben die offene Wirtschaft.
- **Kauf:** 150.000 / 400.000 / 1.000.000 €. Leasing kostet heute 10 % davon.
- **Kredit:** einmal 200.000 €, ab dem ersten Tag. 20 Tage lang 11.000 € pro Tag (10.000 € Tilgung, 1.000 € Zinsen).
- **Umsteigen:** Reisende nehmen den kürzesten Weg und steigen um, bis sie am Ziel sind. Sie buchen Wege mit bis zu 3 Umstiegen und höchstens 70 % Umweg. Je Umstieg reisen nur 30 % der Reisenden, an einem Hub 60 %.
- **Ausbau (je Stadt):** Terminal +100 Warteplätze je Stufe (100.000 € × Stufe). Startbahn: Abfertigung 25 % schneller je Stufe, also mehr Flüge pro Tag (100.000 € × Stufe). Stadtwerbung: +25 % Reisende aus dieser Stadt (50.000 €). Gates, Lounge und Wartungshangar gibt es nicht mehr (07.12.).
- **Hub (für das Netz):** 400.000 €. An einem Hub steigen doppelt so viele Reisende um, das Terminal hat +50 % Plätze.
- **Konkurrenz (Nordlicht Air, Alpenkreuz und Freies Spiel):** Ab Tag 22 kündigt sie deine stärkste Route 2 Tage vorher an und verkauft dort Tickets für 80 % des Normalpreises. Je 1 % dein Ticket teurer ist, bucht 1 % deiner Reisenden bei ihr (höchstens 40 % und höchstens die Sitze eines Narrowbody). Gegenmittel: Bist du 7 Tage nacheinander nicht teurer (mit mindestens einem Flugzeug auf der Route), gibt sie auf. Nach 28 Tagen sucht sie sich eine neue Route (08.12., Auftrag D1).
- **Wünsche (nur freies Spiel, HT-105):** Etwa alle 90 Sekunden will eine Gruppe (20–40 Reisende) von einer bedienten Stadt in eine andere, meist ohne direkte Route. Frist 3 Tage. Erfüllt: zum Ticket der doppelte Normalpreis der direkten Strecke als Lohn. Verpasst: kein Schaden. Höchstens 2 zur gleichen Zeit.
- **Prüfung:** `tests/economy.test.js` vergleicht Prognose und Ergebnis je Route (höchstens 10 % Abstand über eine Woche).

### Uhr und Flug (Gesellschafter, 2026-12-07 – verbindlich)

- **Kalender des Spielers:** Tag (etwa 1 Minute bei 1×) → Woche (7 Tage) → Monat (28 Tage). Die Kopfleiste zeigt „Tag 9 · 14 Uhr“. Alle Zahlen gelten **pro Tag**.
- **Flugzeit:** Entfernung ÷ Tempo des Typs (rund 320, 440 und 580 km/h mit Rollen und Steigflug). Berlin–Paris: 2,7 Stunden. London–New York: 9,5 Stunden.
- **Am Boden:** 40 bis 90 Minuten je Typ. Ein Turboprop schafft Berlin–Paris 7-mal am Tag.
- **Nachfrage:** Die Reisenden eines Tages kommen gleichmäßig über den Tag. Ein Turboprop trägt etwa den Tagesbedarf von Berlin–Paris.
- **Abflüge:** Gleiche Flugzeuge einer Route halten gleichen Abstand. Ein neues Flugzeug startet in der größten Lücke.
- **Im Code** heißt der Tag des Spielers noch „Woche“ (`CONFIG.time`, Kommentar dort). Texte laufen über `sim/format.js`.
- **Prüfung:** `tests/clock.test.js`.

## 5. Flotte

| Typ | Sitze | Reichweite | Tempo | Rolle |
|---|---|---|---|---|
| Turboprop | 50 | kurz | langsam | günstige Zubringer |
| Narrowbody | 150 | mittel | mittel | Arbeitspferd |
| Widebody | 300 | lang | schnell | nur auf starken Hub-Routen rentabel |

Flugzeuge können zwischen Routen verschoben werden (kurze Umrüstzeit).

## 6. Upgrade-Bäume

- **Flughafen-Ausbau** (pro Flughafen, Stand 07.12.): Terminal (Warteplätze), Startbahn (Takt), Stadtwerbung (Reisende), **Hub-Status** (erst ab Stufe X, ermöglicht Umsteige-Bonus).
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
