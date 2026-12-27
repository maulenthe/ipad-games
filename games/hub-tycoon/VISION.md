# Hub Tycoon – Spezifikation

> Stand v0.89 (27.12.2026, Release-Check: `RELEASE.md`). Neu geschrieben am 25.12.2026 (v0.83) nach der Vorgabe von Mauritz: Netz, Wirtschaft und Flughafenbau zusammen, aber **nacheinander freigeschaltet**. Die alte Wirtschafts-Simulation (Preise, Leasing, Ruf, Finanzen, Freies Spiel) steht in der Git-Historie vor v0.83.

## 1. Kern
**Mini Metro mit Flugzeugen.** Es brennt an drei Orten, du hast zwei Flugzeuge. Du ziehst Routen, setzt Flugzeuge um und hältst die Flughäfen frei.

## 2. Regeln
- **Reisende:** Jedes Zeichen an einem Flughafen ist ein Reisender. Die Form nennt sein Ziel, die Farbe die Route, die er nimmt. Ein hohles Zeichen heißt: Es gibt keinen Weg. Die Wartenden stehen in Fünfer-Gruppen im Kreis um den Flughafen; geschlossener Kreis = volle Halle. Reisende steigen selbst um. Eine Route ohne Flugzeug zählt nicht.
- **Überlaufen:** Die Wartehalle hat 10 Plätze. Steht einer mehr da, läuft ein roter Ring (22 s bis voll). Wird es leerer, läuft er doppelt so schnell zurück. Ein voller Ring verliert das Level. Pleite gibt es nicht.
- **Flugzeuge:** Propeller (6 Plätze), Jet (8, genau doppelt so schnell), Jumbo (16, langes Einsteigen). Wer in der Luft umgesetzt wird, landet zuerst.
- **Wochenende:** alle 45 s hält die Uhr an, eine von zwei Belohnungen. Jede Karte nennt ihre Wirkung jetzt. Ein neues Flugzeug (Belohnung oder Kauf) fliegt sofort auf die Route, der die meisten Plätze fehlen. Vor jedem Zug zeigt eine Vorschau am Finger Wartende, Flugkosten und Anflug. Fehlen höchstens 10 % des Ziels, gibt es keine Wahl mehr.
- **Sterne:** 3, wenn kein Ring über 30 % kam; 2 unter 60 %; sonst 1. Die Sterne stehen im Kopf und verblassen an der Schwelle; der rote Ring trägt dort zwei Marken. Geld zählt nicht.
- **Preise:** Jeder Kauf macht jedes Flugzeug um einen festen Betrag teurer (Propeller 18, Jet 32, Jumbo 43 Tsd. €), jeder Ausbau den nächsten um 11.

## 3. Level (`CONFIG.levels`)
| Level | Neu | Stand |
|---|---|---|
| Einführung | geführter Flug: 60 Reisende, 4 Städte, nicht verlierbar, überspringbar | fertig |
| 1 Erste Linien | Route ziehen, Flugzeug umsetzen | fertig |
| 2 Messezeit | Andrang mit Ankündigung (orange Fahne) | fertig |
| 3 Jetzt zählt die Kasse | Kasse, Gewinn je Route, Flugzeuge kaufen | fertig |
| 4 Sommer am Mittelmeer | weite Wege, Jumbo im Laden | fertig |
| 5 Dein Drehkreuz | Flughafen antippen und ausbauen: Terminal (+6 Plätze, zweimal), zweite Bahn (halbe Bodenzeit), nur dort | fertig |
| 6 Quer durch Europa | alles zusammen, mit Jumbo und größeren Reisewellen | fertig |

Geld: Das Spiel wählt den Ticketpreis nach Entfernung. Jeder Flug kostet. Man sieht nur Kasse und Gewinn je Route in dieser Woche, beides in ganzen Tausend Euro: Jede Landung bucht denselben Betrag in die Kasse und auf ihre Route. Ohne Geld kann man nur nichts kaufen.

**Hilfe:** Die Einführung zeigt jeden Schritt mit einem Finger am Ding selbst und hakt nach 8 Sekunden nach. Neues (Fahne, Kasse, Kauf, Jumbo, Ausbau) wird einmal erklärt, wenn es zum ersten Mal zählt. „So spielst du“ steht auf dem Titel und im Menü.

**Karriere:** „Dein Flughafen“ ist ein Bild, das mit jedem geschafften Level wächst (Halle, Turm, zweite Bahn, Terminal, Flugsteig, Lichter).

## 4. Bedienung
Von Flughafen zu Flughafen ziehen = Route. Flugzeug auf eine andere Route ziehen = umsetzen, auch mit zwei Tipps. Auf den Hangar unten ziehen = parken. Route antippen = schließen. Ein Finger; ein aufgelegter Handballen stört nicht. Die Karte steht fest, kein Schieben, kein Zoom. In der Pause darf man alles tun.

## 5. Balance-Ziele (`tests/balance.test.js`, `tests/build.test.js`)
In Level 5 und 6 holt derselbe Bot mit Ausbau deutlich mehr Sterne als ohne. Wer nach der ersten Route wartet, verliert jedes Level, Level 1 in unter 3 Minuten. Der aktive Bot schafft jedes Level, nie ohne rote Ringe. Alle 20 Sekunden gibt es etwas zu tun. Eine Partie dauert 3 bis 5 Minuten.

## 6. Nicht-Ziele
Preise einstellen, Leasing, Ruf, Kredite, Bilanzen, Konkurrenz.
