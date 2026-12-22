# Ricochet Grid – Vision (verbindlich)

Stand 22.12.2026 (v0.12). Quelle: Idee eines Freundes von Mauritz, 20 Antworten von Mauritz (20.12., 03:30). Diese Datei geht vor allen eigenen Ideen des Agenten. Offene Details entscheidet der RG-Lead im Sinn dieser Datei.

## Das Spiel in einem Satz

Du verteidigst einen leuchtenden Kern in der Mitte des Bildschirms mit bis zu sechs Licht-Einheiten, die auf festen Bahnen über das Gitter jagen und am Rand abprallen. **Du lenkst sie selbst:** vor der Welle legst du jede Bahn fest, in der Welle ziehst du jede Einheit auf eine neue Bahn und zündest den Kern-Puls. Zwischen den Wellen kaufst du Einheiten und Verstärkungen.

> **Leitlinie seit v0.12 (Mauritz, 22.12.):** einfach, klar, schön. Jedes Element auf dem Bildschirm muss ein neuer Spieler ohne Erklärung verstehen – und jetzt brauchen. Die Rechnung darf im Hintergrund laufen (wie bei Brotato), die Oberfläche bleibt schlicht. Keine Fachwörter, kein Satz über 10 Wörter, die Werkstatt hat höchstens 40 Wörter.

## Säulen

1. **Die Bahn ist die Waffe – und der Spieler lenkt sie.** In der Werkstatt legt Ziehen an einer Einheit ihre Bahn fest. In der Welle greift ein Finger die **nächste Einheit im Umkreis von 140 px** (man muss das Zeichen nicht treffen); die Zeit läuft mit 15 %, die neue Bahn ist als Linie sichtbar, Loslassen lenkt die Einheit und gibt ihr einen kurzen Schub. Kostet eine von drei Ladungen (sichtbar unter dem Kern, laden über Zeit und Treffer). **Kern-Puls:** Tipp auf den Kern, 20 s Pause.
2. **Ein Weg zu wachsen.** Der Shop (Einheiten und Verstärkungen, alles mit Licht) und ein Baum (Punkte aus gesammeltem Licht). Sonst nichts.
3. **Sparen lohnt sich.** Licht ist knapp; gespartes Licht bringt Zinsen. Das Spiel sagt es in einer Zeile.
4. **Schön und klar.** Neon-Linien auf dunklem Gitter (siehe `ART.md`). Wenig Text, große Zahlen.
5. **Hart, aber fair.** Der erste Sieg braucht mehrere Versuche. Niederlagen sind lesbar: Der Spieler weiß, wo der Kern getroffen wurde.

## Ablauf einer Partie

- 20 Wellen, zusammen 20 bis 25 Minuten. Welle 1 dauert höchstens 25 s, Welle 20 etwa 75 s. Welle 10: Boss. Welle 20: Endboss. Nach dem Sieg wahlweise **Endlos** weiter.
- **Erste Partie, Schritt für Schritt:** Werkstatt 1 nur zielen und starten; Shop ab Welle 2; Verstärkungen ab Welle 3; Baum ab Welle 4. Kern-Wahl und Gefahr nach dem ersten Sieg oder der dritten Partie; bis dahin zeigt der Titel nur „Spielen“. Die erste Partie wartet, bis der Spieler jede Geste einmal gemacht hat.
- Phasen: **Welle** → **Werkstatt** (ein Bildschirm) → „Welle starten“.
- Tempo 1× / 2×, Pause jederzeit, Autosave zwischen den Wellen und beim Verlassen.

## Werkstatt (ein Bildschirm)

- **Links** deine Einheiten (6 Plätze, Sterne darunter) und darunter die Zeichen deiner Verstärkungen. **Mitte** 4 Angebote. **Rechts** die nächste Welle (Gegner-Zeichen mit Anzahl), „Neu“ (neue Angebote, Preis steigt), „Baum“ (leuchtet gold bei einem freien Punkt) und groß „Welle starten“ – immer an derselben Stelle unten rechts.
- **Eine Karte zeigt nur:** Zeichen, Name, einen Satz Wirkung, Preis. Keine Marken, keine Tabellen.
- **Tipp auf eine Karte** zeigt darüber die Zahlen (vorher → nachher), wie man die Einheit lenkt, und „Kaufen“. Ein zweiter Tipp auf die Karte kauft auch.
- **Tipp auf eine eigene Einheit** zeigt ihre Zahl und „Verkaufen“ (die Hälfte zurück; die letzte Einheit bleibt).
- Über der Werkstatt steht in einer Zeile, was die letzte Welle brachte: „+21 Licht“, „+3 Licht Zinsen – spar, dann bekommst du mehr“, „+1 Baum-Punkt“.
- Alles passt bei 1180 × 660 (Safari mit Tab-Leiste), 1180 × 820 und 1366 × 1024 ganz auf den Bildschirm.

## Einheiten

- Höchstens **6 Plätze**. Kaufst du eine Einheit, die du schon hast, wird sie **stärker: ★ → ★★ → ★★★ → ★★★★** (etwa doppelt so stark je Stern). ★★ kostet eine Einheit, ★★★ zwei, ★★★★ vier. ★★★★ bringt die Spezialwirkung.
- **8 Typen, jeder klar verschieden, jeder lenkbar:**

| Typ | Bahn | Wirkung | Lenken (ziehen) |
|---|---|---|---|
| Läufer | Abpraller | rammt | Richtung |
| Schütze | langsamer Abpraller | schießt auf den nächsten Gegner | Richtung |
| Spurleger | Abpraller | Lichtwand, die brennt | Richtung |
| Orbiter | Kreis um den Kern | rammt | nach außen/innen = Kreis, seitlich = Drehrichtung |
| Pulsar | weiter Kreis | Schockwellen | wie Orbiter |
| Pendler | Linie durch den Kern | rammt sehr schnell | dreht die Linie |
| Weber | Acht um den Kern | Faden zum Kern schneidet | dreht die Acht |
| Anker | steht fast still | Feld bremst Gegner | versetzt ihn |

- Gestrichen in v0.12 (zu ähnlich): Splitter, Lanze, Jäger, Sammler. Alte Spielstände bekommen den nächsten Typ.

## Verstärkungen (12)

Je eine einfache Wirkung ohne Haken, kein Platz nötig: Wucht, Federn, Prallwelle (Abpraller) · Glut (Lichtwände) · Schwung (Kreise) · Hohlspitze, Schnellfeuer (Schüsse) · Panzer, Schild, Dornen, Letztes Licht (Kern, Letztes Licht ab Welle 8) · Magnet (Licht).

## Baum

- Drei Äste × vier Knoten, von oben nach unten: **Kraft** (+10 % Schaden, +15 % Feuerrate, Lichtwände +30 % Brand, +15 % Schaden), **Tempo** (+10 % Tempo, Sammelt Licht 50 % weiter, Lenken lädt 50 % schneller, Kern-Puls lädt 30 % schneller), **Kern** (Kern hält 15 mehr aus, +2 Licht nach jeder Welle, Zinsen bis 10 statt 5, Kern blockt 1 Treffer je Welle).
- **Punkte:** Gesammeltes Licht ist zugleich Erfahrung (dünne Linie unter dem Licht-Zähler). Jede volle Linie gibt am Wellen-Ende einen Punkt. Ein Punkt = ein Knoten. Etwa 6–7 Punkte je Partie: Man wählt.

## Wirtschaft (im Hintergrund)

- **Eine Währung: Licht.** Gegner lassen Licht fallen, Einheiten sammeln es auf ihrer Bahn. Am Ende der Welle zieht der Kern den Rest zur Hälfte ein.
- **Zinsen:** +1 Licht je 10 gespartes Licht, höchstens 5 je Welle (Baum: 10).
- Preise steigen leise mit der Welle. Neue Angebote kosten 2, dann jedes Mal 1 mehr (je Welle zurückgesetzt).
- Gestrichen in v0.12: Level-up-Karten, Schlagworte und Sets, Wette, Kredit, Aktie, Hehler, Sperren, Spiegelwände, Innenring, Leitstand, Seltenheit, Archiv mit Kern-Splittern.

## Gegner

- Ziel v0.9: **10 Typen** und **2 Bosse**. Jeder Typ fragt eine andere Antwort ab:
  Läufer (schnell, schwach), Brocken (langsam, zäh), Schwarm (viele winzige), Teiler (zerfällt in zwei), Springer (springt über Spuren), Schildträger (Schild nach vorn, von hinten verwundbar – gut für Abpraller), Löscher (löscht Lichtspuren in seinem Umkreis), Störer (bremst Einheiten in der Nähe), Dieb (stiehlt liegendes Licht und flieht), Elite (groß, lässt viel Licht fallen).
- Boss Welle 10: „Rammbock“ – läuft in geraden Stößen von Rand zu Rand, ruft Schwärme. Boss Welle 20: „Gegen-Kern“ – eigener Kern mit eigenen Orbitern, schrumpft die Spielfläche in Stufen.
- Die Vorschau in der Werkstatt zeigt die Gegner-Typen der nächsten Welle als Icons mit Richtung (welcher Rand).

## Kerne und Gefahr

- **6 Kerne** (wie Charaktere): ein Vorteil, ein Nachteil. Zwei sind frei, vier öffnen sich durch Erfolge: *Prisma* (ausgewogen), *Magnet* (doppelte Sammel-Weite, −15 % Schaden), *Pendel* (zwei Pendler, +60 % Tempo, der Rest schwächer), *Bankhaus* (doppelte Zinsen, 4 Plätze), *Spiegel* (Abpraller +30 %, keine Kreise), *Glutkern* (Kern schießt, halbe Stärke).
- **Gefahr 0–5:** Ein Sieg öffnet die nächste Stufe; jede Stufe bringt eine Regel (mehr Elite, teurer, schneller, zäher, zweiter Boss).
- **Schranken als Bot-Tests:** Der passive Bot fällt bis Welle 5. Der Zufalls-Bot gewinnt nie. Der gute Bot mit Händen gewinnt etwa die Hälfte auf Gefahr 0, höchstens die Hälfte auf Gefahr 3, (fast) nie auf Gefahr 5.

## Bedienung und Format

- iPad quer (1180 × 660 in Safari mit Tab-Leiste, 1180 × 820, 1366 × 1024) und iPhone quer, Touch. Tap-Ziele ≥ 44 px.
- Geführte erste Partie: je ein kurzer Satz und ein Ring, der die Geste zeigt – Zielen, Welle starten, Lenken, Kern-Puls, Shop, Baum.
- Deutsch. Erzeugte Klänge erlaubt (mit Stumm-Schalter). Keine Namen oder Figuren aus fremden Werken.

## Technik (zusätzlich zu `CLAUDE.md`)

- Deterministische Sim in `src/sim/` mit festem Zeitschritt (60 Hz), Zufall nur über `engine/rng.js`. Alles über `applyAction`. Render interpoliert zwischen Sim-Schritten.
- Viele Objekte: feste Pools (keine Allokation je Frame), Raum-Gitter für Treffer, Spuren als Ring-Puffer.
- Grafik nur live gezeichnet (Canvas 2D). Kein `shadowBlur` und kein `ctx.filter` in der Schleife; Glühen über vorgerenderte Sprites und `globalCompositeOperation = 'lighter'` (siehe `ART.md`).
- Ziel 60 FPS auf dem iPad bei 250 Gegnern, 6 Einheiten und vollen Spuren. Messung mit Playwright im Bericht.
- Engine (Loop, Input, Save, RNG) als Kopie aus `games/nightfall-keep/src/engine/` beginnen und anpassen.

## Versionen

- v0.1 Kern-Schleife spielbar (Kern, 3 Einheiten, 3 Gegner, Wellen, Shop einfach).
- v0.3 alle Bahn-Arten, Verschmelzen, 20 Wellen, Boss 10.
- v0.5 Baum, Wirtschaft komplett, Aufstellung und Banden, 8 Einheiten, 25 Module.
- v0.7 12 Einheiten, 40 Module, 10 Gegner, Endboss, Kerne, Archiv, Gefahrstufen.
- **v0.9** Politur: Optik und Spielgefühl nach `ART.md`, geführte erste Partie, Balance-Schranken grün, 60 FPS, keine bekannten Fehler.
- **v0.12** Aufräumen: eine Werkstatt, ein Fortschritts-System (Shop + Baum), 8 Einheiten, alle lenkbar, 12 Verstärkungen.
