# Railhold – Vision (verbindlich)

> **Seit v0.2 (Gesellschafter, 26.12.):** Türme setzt der Spieler selbst, Gold kommt mit denselben Zügen zurück. Das ersetzt die alten Regeln 5 und 7.

Stand 25.12.2026. Radikaler Neubau der Idee von Supply Line als eigenes Spiel (Gesellschafter: „forken, die alte Version unbelastet lassen, bei der neuen deutlich stärker umbauen“). Seine Wahl: **Mini Metro trifft Tower Defense**, gemalte Bilder, lange Partien, Name Railhold.
Sein Urteil über Supply Line, das hier nicht wieder passieren darf: zu kompliziert für Neue, nicht schön genug, zu wenig Spannung, zu viel auf dem Schirm.

## In einem Satz
Du setzt Türme ins Tal und ziehst Bahnlinien; dieselben Züge bringen Munition hinaus und Gold zurück; ein Turm ohne Nachschub schweigt.

## Regeln (mehr gibt es nicht)
1. **Vier Dinge auf der Karte:** Depots (Form = Ware), Türme (wollen eine Ware), Ertragsorte (Mühle, Sägewerk, Mine), der Weg des Feindes zum Tor.
2. **Drei Waren, höchstens:** Kreis = Bolzen (schnell, einzeln), Quadrat = Granaten (Fläche), Dreieck = Strom (Strahl, Kette). Die Karte beginnt mit einer Ware; die nächste kommt nach etwa 10 Minuten.
3. **Linien ziehen:** vom Depot über Türme ziehen, die Linie rastet gerade und 45° ein. Eine Linie kann mehrere Türme verbinden. Linien sind knapp (Start: 3).
4. **Züge fahren von selbst** hin und her und füllen Türme. Mehr Züge = mehr Nachschub. Lange Linien sind langsam.
5. **Du setzt die Türme.** Aus der Leiste auf die Karte, frei platziert. Hügel = mehr Reichweite. Nah am Weg = mehr Treffer, aber der Feind schlägt zu. Wald, Wasser und der Weg sind gesperrt. Die Karte zeigt es, kein Text.
6. **Ein Zug teilt sich.** Jeder Halt einer Linie bekommt den gleichen Anteil am Zug: Türme Munition, Ertragsorte Platz für Gold. Jeder Halt mehr macht reicher und die Türme hungriger. Beim Ziehen stehen beide Zahlen über dem Finger, vorher → nachher.
7. **Gold kauft alles:** Turm, Linie, Zug, Wagen, zwei Ausbau-Stufen. Fünf Dinge in der Leiste, keine Fenster. Das Tor zahlt einen kleinen Sold je Angriff.
8. **Der Feind plündert.** Ertragsorte und Türme nah am Weg brennen; der nächste Zug richtet sie wieder auf.
9. **Nach jedem fünften Angriff 1 aus 2,** und das Tal ändert sich sichtbar: Goldader, Weg fluten, Wald roden, zweites Depot.

## Spannung
- Vorrat je Turm ist als Füllung im Turm sichtbar. Man sieht 20 Sekunden vorher, welcher Turm leer läuft.
- Der Druck wandert: Jede Angriffswelle kommt über einen anderen Teil der Karte. Das Netz von eben passt nicht mehr.
- Linien lassen sich jederzeit kostenlos neu ziehen, auch in der Welle (Zeit läuft dann mit 30 %).

## Partie
- Heute: eine Karte, 20 Angriffe, etwa 18 Minuten. Ziel: 45 bis 60 Minuten in Akten (Dorf, Tal, Belagerung). Autosave, jederzeit pausierbar, Tempo 1×/2×.
- Verloren, wenn das Tor fällt. Sieg nach dem letzten Angriff, danach endlos.
- Schranken als Bot-Test: nur Wirtschaft fällt im ersten Drittel; nur Türme fällt in der zweiten Hälfte; der gute Bot mischt und gewinnt 12–20 von 32.

## Oberfläche
- Im Bild: Zeit bis zum nächsten Angriff, Tor-Leben, Gold und die Leiste mit Preisen. Sonst nichts. Höchstens 12 Wörter während des Spiels.
- Geführter Anfang durch Tun: Turm auf den Hügel, Linie ziehen, Turm feuert, Mühle anbinden, vom Gold den zweiten Turm kaufen.
- iPad quer, muss bei 1180 × 660 (Safari mit Tab-Leiste) ganz passen. Deutsch zuerst, Texte an einer Stelle gesammelt.

## Technik
- Neues, kleines Spiel, kein Klon des alten Codes. Aus `games/supply-line/src/` nur übernehmen, was passt (Engine, RNG, Speichern, Teile der Wegführung). Ziel: unter 4.000 Zeilen bis v0.5.
- Regeln aus `CLAUDE.md`. `games/supply-line/` bleibt unverändert.

## Versionen
- **v0.1** Kern spielbar: eine Karte, eine Ware, Linien ziehen, Züge, Türme, Angriffe, Belohnung 1 aus 2, 15 Minuten.
- **v0.2** Dein Tal: Türme setzen, Gold mit denselben Zügen, Gelände, besondere Wahl.
- **v0.3** dritte Ware, drei Akte, 45 Minuten, Balance.
- **v0.5** gemalte Optik komplett, geführter Anfang, zweite Karte.
