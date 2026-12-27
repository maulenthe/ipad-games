# Ricochet Grid – Vision (verbindlich)

Stand 27.12.2026 (v0.18, testreif für TestFlight, nach Gegenprobe 1). Vorgabe von Mauritz nach v0.15: „Ich dachte mehr an Brotato.“ Diese Datei ersetzt alle früheren Fassungen. Offene Details entscheidet der RG-Lead in ihrem Sinn. Der Stand der Testreife steht in `RELEASE.md`.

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
- Pause jederzeit, Autosave vor jeder Welle. Geht die App in den Hintergrund, pausiert die Welle und der Ton schweigt.
- **Menü** (Pause-Zeichen oben rechts, in Welle und Shop): Weiter, So spielst du, Ton, Einführung, Neu starten, Zum Titel, Version. Neustart und Einführung fragen nach.
- **So spielst du** (Titel und Menü): fünf Karten mit bewegtem Bild (Ziel, Steuerung, Licht und Shop, Gefahren, drei Tipps) und ein Nachschlagen mit jeder Einheit, jedem Gegenstand, Gegner, Wert und Zeichen. Alle Zahlen kommen aus `config.js`.

## Einführung (nur die allererste Partie; im Menü neu startbar, jederzeit überspringbar)

Die Schritte sind Daten in `CONFIG.guide.steps`, die Sätze stehen in `texts.js`, die Logik in `guide.js`. Immer ein Satz, am Ding selbst:
1. Ziel („Du bist der Kern: Überlebe 20 Wellen“, Ring am Kern). Der Satz bleibt, bis der Spieler „Los“ tippt oder das Feld berührt.
2. Steuerung: Ein Finger schiebt ein Stück und bleibt liegen, ein blasser Kern läuft weiter; zurück zur Mitte: Er steht. Die Welle wartet auf den ersten Zug. Danach: „Lass los oder schieb zurück: Der Kern bleibt stehen.“
3. Wirkung, jeweils im Moment: Gegner bekommen Ringe („Orange ist Gefahr“), beim ersten Treffer der Läufer („kämpft von selbst“), dann das Licht. In den letzten 6 Sekunden leuchtet die Uhr.
4. Kaufen: Ein Finger tippt auf eine bezahlbare Karte, dann auf „Kaufen“, dann auf „Welle 2 starten“. Vor dem ersten Kauf startet die Welle nicht.
5. Gefahr: In Welle 2 bekommen die Kreuze einen Ring, danach leuchtet das Leben („Bei 0 ist die Partie vorbei“).
- Nach 8 Sekunden ohne die verlangte Handlung zeigt sich der Schritt noch einmal deutlicher.
- Die Partie verzeiht: Welle 1 ist nicht verlierbar, dauert 30 statt 20 Sekunden, ihr Licht verlischt nicht und sie bringt mindestens 15 Licht. Bis Welle 5 kosten Treffer 30 % weniger.
- **Einmal gesagt, wenn es passiert** (`CONFIG.tips`, eine Zeile zur Zeit): jede neue Gegner-Art, volles Leben je Welle, Schutz nach einem Treffer (weißer Ring), weißes Aufblitzen, Zinsen, die Zahl an den Einheiten, zweiter Stern, steigende Preise, Preis von „Neue Karten“. Nach dem Schließen mitten in einer Welle: „Welle n beginnt neu.“

## Kern

- Der Kern bleibt unter der Kopfleiste (`CONFIG.core.top`, feine Linie): Leben, Uhr und Licht sind immer frei und nie blass. Gegner und Einheiten dürfen in das Band.
- 100 Leben (Prisma 115), 300 px/s. Eine Berührung oder Kugel kostet Leben, danach 0,7 s geschützt (blasser Kern, ein Ring läuft ab); der Treffer wirft die Gegner in der Nähe zurück.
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
- **Ein Tipp wählt**, der Knopf auf der Karte kauft. Eine gewählte Einheit zeigt ihren Platz auf dem Brett, ein Gegenstand seine Werte vorher → nachher. Zu teuer: Der Knopf nennt, wie viel Licht fehlt. „Neue Karten“ mischt (2 Licht, dann je 1 mehr). Eigene Einheit antippen: Was sie ist, was sie kann, verkaufen (halber Preis).
- **Was ein Kauf gebracht hat:** An jedem Platz steht der Schaden der Einheit aus der letzten Welle (Zahl und Balken, die stärkste voll). Die Zahl zählt die Sim (`unit.dealt`).
- **Nächste Welle:** Ein Tipp auf die Zeichen nennt jeden Gegner mit Namen, Wirkung und Rat.
- **Sechs Werte:** Leben, Schaden, Einheiten-Tempo (fliegen und feuern), Lauftempo, Sammelradius, Rüstung (zieht ihre Zahl von jedem Treffer ab). Jeder Wert hat eine Untergrenze (`CONFIG.values`); die Liste zeigt genau die Zahl, mit der die Simulation rechnet.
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

Sechs Kerne (Prisma, Magnet frei; Pendel, Bankhaus, Spiegel, Glutkern über Erfolge) und Gefahr 0–5. Prisma ist der Kern für Neulinge: +15 Leben, kein Nachteil. Mit dem guten Bot gewinnt jeder Kern ein Fünftel bis ein Drittel seiner Partien, Prisma am oberen Rand (Messung in `RELEASE.md`).

## Schranken als Bot-Tests

Stehen bleiben fällt in Welle 2–4. Ausweichen ohne Kauf fällt bis Welle 9. Der gute Bot gewinnt 8–14 von 32, auf Gefahr 5 (fast) nie. Kein Kern ist hoffnungslos oder ein Selbstläufer (1–11 von 16).

## Technik

Deterministische Sim mit 60 Hz in `src/sim/`, Zufall nur über `engine/rng.js`, alles über `applyAction` (`move` = Zug des Fingers). Alle Spieltexte stehen in `src/texts.js` (Zahlen aus `config.js`), kein Wort in `config.js` oder `ui.js`. Ein Spielstand wird beim Laden geprüft; ist er defekt, lädt das Backup, sonst beginnt eine neue Partie. Feste Pools, keine Allokation je Frame, 60 FPS am iPad. Glühen über Sprites und `lighter`, kein `shadowBlur` in der Schleife. Während der Spieler läuft, bleibt das Bild nie stehen.
