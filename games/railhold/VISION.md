# Railhold – Vision (verbindlich)

Stand 25.12.2026. Radikaler Neubau der Idee von Supply Line als eigenes Spiel (Gesellschafter: „forken, die alte Version unbelastet lassen, bei der neuen deutlich stärker umbauen“). Seine Wahl: **Mini Metro trifft Tower Defense**, gemalte Bilder, lange Partien, Name Railhold.
Sein Urteil über Supply Line, das hier nicht wieder passieren darf: zu kompliziert für Neue, nicht schön genug, zu wenig Spannung, zu viel auf dem Schirm.

## In einem Satz
Du ziehst mit dem Finger Bahnlinien von Depots zu deinen Türmen; Züge bringen Munition; ein Turm ohne Nachschub schweigt.

## Regeln (mehr gibt es nicht)
1. **Drei Dinge auf der Karte:** Depots (Form = Ware), Türme (wollen eine Ware), der Weg des Feindes zum Tor.
2. **Drei Waren, höchstens:** Kreis = Bolzen (schnell, einzeln), Quadrat = Granaten (Fläche), Dreieck = Strom (Strahl, Kette). Die Karte beginnt mit einer Ware; die nächste kommt nach etwa 10 Minuten.
3. **Linien ziehen:** vom Depot über Türme ziehen, die Linie rastet gerade und 45° ein. Eine Linie kann mehrere Türme verbinden. Linien sind knapp (Start: 3).
4. **Züge fahren von selbst** hin und her und füllen Türme. Mehr Züge = mehr Nachschub. Lange Linien sind langsam.
5. **Türme erscheinen** wie die Stationen in Mini Metro: Das Spiel stellt neue Turm-Plätze auf die Karte, meist unbequem. Du verbindest sie oder lässt sie schweigen.
6. **Der Feind greift auch die Bahn an:** Ab der Mitte der Partie beschädigen Plünderer eine Linie. Der Abschnitt steht, bis ein Zug ihn repariert oder du umleitest.
7. **Alle 2 Minuten hält das Spiel an:** Wähle 1 aus 2: neue Linie, neuer Zug, Wagen, Brücke, Turm-Ausbau. Das ist die ganze Wirtschaft. Kein Gold, keine Fabriken, keine Fenster.

## Spannung
- Vorrat je Turm ist als Füllung im Turm sichtbar. Man sieht 20 Sekunden vorher, welcher Turm leer läuft.
- Der Druck wandert: Jede Angriffswelle kommt über einen anderen Teil der Karte. Das Netz von eben passt nicht mehr.
- Linien lassen sich jederzeit kostenlos neu ziehen, auch in der Welle (Zeit läuft dann mit 30 %).

## Partie
- Eine Karte, 45 bis 60 Minuten, in Akten: Dorf, Tal, Belagerung. Autosave, jederzeit pausierbar, Tempo 1×/2×.
- Verloren, wenn das Tor fällt. Sieg nach dem letzten Angriff, danach endlos.
- Schranken als Bot-Test: eine Linie ziehen und warten fällt in unter 8 Minuten; ein Bot, der jeden Turm verbindet, aber nie umbaut, fällt vor dem letzten Akt; der gute Bot gewinnt knapp.

## Oberfläche
- Im Bild: Zeit bis zum nächsten Angriff, Tor-Leben, freie Linien und Züge. Sonst nichts. Höchstens 12 Wörter während des Spiels.
- Geführter Anfang durch Tun: erste Linie ziehen, Turm feuert, zweiter Turm, Linie verlängern.
- iPad quer, muss bei 1180 × 660 (Safari mit Tab-Leiste) ganz passen. Deutsch zuerst, Texte an einer Stelle gesammelt.

## Technik
- Neues, kleines Spiel, kein Klon des alten Codes. Aus `games/supply-line/src/` nur übernehmen, was passt (Engine, RNG, Speichern, Teile der Wegführung). Ziel: unter 4.000 Zeilen bis v0.5.
- Regeln aus `CLAUDE.md`. `games/supply-line/` bleibt unverändert.

## Versionen
- **v0.1** Kern spielbar: eine Karte, eine Ware, Linien ziehen, Züge, Türme, Angriffe, Belohnung 1 aus 2, 15 Minuten.
- **v0.3** drei Waren, Plünderer, Umleiten, drei Akte, 45 Minuten, Balance.
- **v0.5** gemalte Optik komplett, geführter Anfang, zweite Karte.
