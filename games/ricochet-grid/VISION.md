# Ricochet Grid – Vision (verbindlich)

Stand 25.12.2026 (v0.16). Vorgabe von Mauritz nach v0.15: „Ich dachte mehr an Brotato.“ Diese Datei ersetzt alle früheren Fassungen. Offene Details entscheidet der RG-Lead in ihrem Sinn.

## Das Spiel in einem Satz

**Du bist der Kern:** Du läufst mit einem Finger durch die Gegnermassen und sammelst Licht, deine Einheiten kämpfen von selbst um dich herum, und nach jeder Welle kaufst du Einheiten und Gegenstände.

## Säulen

1. **Bewegen ist das Spiel.** Finger irgendwo aufsetzen und ziehen, der Kern läuft sofort. Loslassen heißt stehen. Mehr Bedienung gibt es in der Welle nicht (Mauritz: „Nein, das reicht“).
2. **Wo du stehst, entscheidet, wo sie wirken.** Alle Einheiten hängen am Kern oder kehren zu ihm zurück. Eigen an diesem Spiel: Abpraller prallen am Rand ab und schneiden dicht an dir vorbei.
3. **Man erkennt jeden Typ in einer halben Sekunde.** Eigene Farbe, Silhouette und Spur, im Feld und auf der Karte gleich.
4. **Man weiß, warum man kauft.** Einheiten zeigen sich bei der Arbeit, Gegenstände nennen ihren Wert, die Werte-Liste zeigt vorher → nachher.
5. **Hart, aber fair.** Jede Gefahr kündigt sich an. Der erste Sieg braucht mehrere Versuche.

Kein Dauer-Fortschritt über Partien außer den vorhandenen Kernen und Gefahr-Stufen, bis eine einzelne Partie Spaß macht.

## Ablauf

- **20 Wellen, 20 bis 60 Sekunden**, sichtbarer Countdown, zusammen etwa 12 Minuten im Feld, mit Shop etwa 15. Welle 10 und 20: Boss.
- „Spielen“ führt direkt ins Feld. Die Welle endet mit der Zeit; fällt der Boss, endet sie sofort. Restliche Gegner zerfallen, liegendes Licht wird eingesammelt.
- Jede Welle beginnt mit vollem Leben. Danach Shop, dann „Welle n“.
- Pause jederzeit, Autosave vor jeder Welle.
- Erste Partie: drei Sätze (ziehen, Licht sammeln, Karte antippen). Die erste Welle wartet auf den Finger.

## Kern

- 100 Leben, 300 px/s. Eine Berührung oder Kugel kostet Leben, danach 0,7 s unverwundbar; der Treffer wirft die Gegner in der Nähe zurück.
- Licht im Sammelradius fliegt zum Kern. Liegen gelassenes Licht verlischt nach 9 Sekunden (die letzten 2,5 blinkt es).
- Der Stick erscheint unter dem Finger. Ein zweiter Finger ändert nichts. Läuft der Kern unter den Finger, zeigt ihn ein Ring.

## Einheiten (höchstens 6, gleiche werden ★★ bis ★★★★)

| Typ | Farbe | Bahn | Wirkung | ★★★★ |
|---|---|---|---|---|
| Läufer | Cyan | prallt ab, zielt am Rand zum Kern | rammt | nach Abprall doppelt hart |
| Orbiter | Grün | enger Kreis um den Kern | rammt, stößt weg | Zwilling gegenüber |
| Schütze | Blau | läuft neben dir | schießt auf den nächsten Gegner | durchdringt zwei |
| Pendler | Limette | stößt zum nächsten Gegner und zurück | rammt | Bahn brennt |
| Spurleger | Violett | prallt ab | Spur brennt 3 s | Spur bleibt länger |
| Pulsar | Orchidee | weiter Kreis um den Kern | Schockwellen | bremsen |
| Weber | Weiß | Acht um den Kern | Faden zum Kern schneidet | zweiter Faden |
| Anker | Petrol | folgt dir langsam | Kreis bremst Gegner | Kreis brennt |

## Shop

- Vier Karten, immer mindestens eine Einheit und ein Gegenstand, alle verschieden. Bei vollen Plätzen nur Sterne für eigene Einheiten.
- **Ein Tipp wählt**, der Knopf auf der Karte kauft. „Neu“ mischt (2 Licht, dann je 1 mehr). Eigene Einheit antippen: verkaufen (halber Preis).
- **Sechs Werte:** Leben, Schaden, Einheiten-Tempo (fliegen und feuern), Lauftempo, Sammelradius, Rüstung (zieht ihre Zahl von jedem Treffer ab).
- **12 Gegenstände** mit ein oder zwei klaren Werten. Wer mehr gibt, nimmt auch etwas („+30 % Schaden, −15 Leben“).
- Höchstens 40 Wörter. Alles passt bei 1180 × 660, 1180 × 820, 1366 × 1024 und iPhone quer.
- Licht ist die einzige Währung. Gespartes Licht bringt still Zinsen (1 je 10, höchstens 5).

## Gegner

Orange bis Rot. Sie kommen vom Rand und aus dem Feld, immer 0,85 s vorher angekündigt und nie dicht am Kern.

| Gegner | Verhalten | Antwort |
|---|---|---|
| Jäger, Schwarm, Brocken, Teiler | laufen dir nach (schnell/viele/zäh/zerfällt) | Bögen laufen |
| Stürmer | bleibt stehen, zeigt seine Bahn, stößt zu, ruht | zur Seite |
| Werfer | hält Abstand, wirft langsame Kugeln | quer laufen |
| Elite (Rosa) | läuft langsam, wirft Kugeln im Kreis | durch die Lücke |
| Rammbock (Welle 10) | rammt quer durchs Feld, ruft Schwärme | Bahn lesen |
| Gegen-Kern (Welle 20) | Spirale aus Kugeln, rückt den Rahmen nach innen | mitlaufen |

## Kerne und Gefahr

Sechs Kerne (Prisma, Magnet frei; Pendel, Bankhaus, Spiegel, Glutkern über Erfolge) und Gefahr 0–5 wie bisher.

## Schranken als Bot-Tests

Stehen bleiben fällt in Welle 2–4. Ausweichen ohne Kauf fällt bis Welle 9. Der gute Bot gewinnt 8–14 von 32, auf Gefahr 5 (fast) nie.

## Technik

Deterministische Sim mit 60 Hz in `src/sim/`, Zufall nur über `engine/rng.js`, alles über `applyAction` (`move` = Zug des Fingers). Feste Pools, keine Allokation je Frame, 60 FPS am iPad. Glühen über Sprites und `lighter`, kein `shadowBlur` in der Schleife. Während der Spieler läuft, bleibt das Bild nie stehen.
